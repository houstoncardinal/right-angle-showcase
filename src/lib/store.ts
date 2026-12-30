/**
 * Server-side storage for /admin, the forms, careers, blog and site review.
 *
 * In order of preference:
 *  1. Supabase (./supabase-store), once SUPABASE_URL and the secret
 *     SUPABASE_SERVICE_ROLE_KEY are set and docs/supabase/schema.sql has been
 *     applied. Tables have Row Level Security with no public access. When
 *     Supabase is configured it is the only store (see kv()).
 *  2. A Netlify Blobs store ("ras-admin"), emulated by the Netlify Vite
 *     plugin during `npm run dev` and provided by Netlify in production.
 *  3. Process memory, where neither is available; the dashboard says so.
 *
 * Only call these from server-function handlers: the storage SDKs are
 * imported dynamically so nothing server-side reaches the browser bundle.
 */
import type { StorageMode } from "@/data/admin";
import { supabaseConfig } from "./supabase-store";

export type KV = {
  mode: StorageMode;
  get: <T>(key: string) => Promise<T | null>;
  set: (key: string, value: unknown) => Promise<void>;
  remove: (key: string) => Promise<void>;
  keys: (prefix: string) => Promise<string[]>;
  /** Several records in one round trip where the store supports it. */
  getMany?: <T>(keys: string[]) => Promise<Map<string, T>>;
  /**
   * Read-modify-write that's safe when two people save at the same moment:
   * the write only lands if nobody changed the record since it was read,
   * otherwise it re-reads and tries again.
   */
  update: <T>(key: string, change: (current: T | null) => T) => Promise<T>;
  /** Files (e.g. resumes), with a small metadata record. */
  getFile: (key: string) => Promise<{ data: ArrayBuffer; meta: Record<string, string> } | null>;
  setFile: (key: string, data: ArrayBuffer, meta: Record<string, string>) => Promise<void>;
};

const memory = new Map<string, string>();
const memoryFiles = new Map<string, { data: ArrayBuffer; meta: Record<string, string> }>();
const memoryKV: KV = {
  mode: "memory",
  get: async <T>(key: string) => {
    const raw = memory.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  },
  set: async (key, value) => void memory.set(key, JSON.stringify(value)),
  remove: async (key) => {
    memory.delete(key);
    memoryFiles.delete(key);
  },
  keys: async (prefix) => [...memory.keys()].filter((key) => key.startsWith(prefix)),
  update: async <T>(key: string, change: (current: T | null) => T) => {
    const raw = memory.get(key);
    const next = change(raw ? (JSON.parse(raw) as T) : null);
    memory.set(key, JSON.stringify(next));
    return next;
  },
  getFile: async (key) => memoryFiles.get(key) ?? null,
  setFile: async (key, data, meta) => void memoryFiles.set(key, { data, meta }),
};

let kvPromise: Promise<KV> | undefined;

export type DatabaseStatus =
  | { state: "connected" }
  | { state: "not-configured" }
  | { state: "needs-secret-key" }
  | { state: "needs-schema"; missing: string[] }
  | { state: "error"; message: string };

let databaseStatus: DatabaseStatus = { state: "not-configured" };

/** Where Supabase stands, for the admin dashboard. */
export async function storageStatus() {
  const store = await kv();
  return { mode: store.mode, database: databaseStatus };
}

/** Forget the chosen store so the next call picks again (after setup). */
export function resetStorage() {
  kvPromise = undefined;
}

async function trySupabase(): Promise<KV | null> {
  const config = supabaseConfig();
  if (!config.configured) {
    databaseStatus = { state: "not-configured" };
    return null;
  }
  if (!config.ready) {
    databaseStatus = { state: "needs-secret-key" };
    return null;
  }
  try {
    const { checkSupabaseSchema, supabaseKV } = await import("./supabase-store");
    const schema = await checkSupabaseSchema();
    if (!schema.ok) {
      databaseStatus = { state: "needs-schema", missing: schema.missing };
      return null;
    }
    databaseStatus = { state: "connected" };
    return await supabaseKV();
  } catch (error) {
    databaseStatus = {
      state: "error",
      message: error instanceof Error ? error.message : "Couldn't reach Supabase",
    };
    console.warn("[storage] Supabase unavailable.", error);
    return null;
  }
}

/** The Netlify Blobs store, or null where Blobs isn't available. */
export async function blobsKV(): Promise<KV | null> {
  try {
    const { getStore } = await import("@netlify/blobs");
    const store = getStore({ name: "ras-admin", consistency: "strong" });
    await store.get("settings"); // probe: falls back cleanly when Blobs is missing
    return {
      mode: "netlify-blobs",
      get: async <T>(key: string) => ((await store.get(key, { type: "json" })) as T) ?? null,
      set: async (key, value) => void (await store.setJSON(key, value)),
      remove: async (key) => void (await store.delete(key)),
      keys: async (prefix) => (await store.list({ prefix })).blobs.map((blob) => blob.key),
      update: async <T>(key: string, change: (current: T | null) => T) => {
        for (let attempt = 0; attempt < 6; attempt++) {
          const found = await store.getWithMetadata(key, { type: "json" });
          const next = change((found?.data as T | undefined) ?? null);
          const result = found?.etag
            ? await store.setJSON(key, next, { onlyIfMatch: found.etag })
            : await store.setJSON(key, next, { onlyIfNew: true });
          if (result.modified) return next;
          await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1)));
        }
        // Still contended: last write wins rather than losing the change.
        const found = await store.get(key, { type: "json" });
        const next = change((found as T | null) ?? null);
        await store.setJSON(key, next);
        return next;
      },
      getFile: async (key) => {
        const found = await store.getWithMetadata(key, { type: "arrayBuffer" });
        return found
          ? { data: found.data, meta: (found.metadata ?? {}) as Record<string, string> }
          : null;
      },
      setFile: async (key, data, meta) => void (await store.set(key, data, { metadata: meta })),
    } satisfies KV;
  } catch (error) {
    console.warn("[storage] Netlify Blobs unavailable.", error);
    return null;
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The store every admin save and site read goes through.
 *
 * Once Supabase is configured (URL + secret key), it is the only store: a
 * connection blip is retried, and if the database still can't be reached the
 * call fails with a clear message. It never quietly writes to Netlify Blobs
 * or memory instead, where a save would look done but never reach the
 * database. Blobs/memory are only used where Supabase isn't set up at all
 * (or its tables haven't been created yet).
 */
export function kv(): Promise<KV> {
  kvPromise ??= (async () => {
    let supabase = await trySupabase();
    for (let attempt = 1; !supabase && databaseStatus.state === "error" && attempt < 3; attempt++) {
      await wait(250 * attempt);
      supabase = await trySupabase();
    }
    if (supabase) return supabase;
    if (databaseStatus.state === "error") {
      kvPromise = undefined; // try again on the next call
      const { visibleError } = await import("./form-security");
      throw visibleError(
        "Couldn’t reach the database just now, so nothing was saved. Please try again in a moment.",
      );
    }
    // Supabase is set up but its tables aren't there yet: check again in a
    // minute so it switches over without a redeploy.
    if (databaseStatus.state === "needs-schema") setTimeout(resetStorage, 60_000);
    const blobs = await blobsKV();
    if (blobs) return blobs;
    console.warn("[storage] Using in-memory storage.");
    // Don't get stuck in memory: try again shortly (e.g. the local Blobs
    // emulator was restarting when the server reloaded).
    setTimeout(resetStorage, 10_000);
    return memoryKV;
  })();
  return kvPromise;
}

/** Every record under a key prefix, e.g. all("jobs/"). */
export async function all<T>(prefix: string): Promise<T[]> {
  const store = await kv();
  const keys = await store.keys(prefix);
  const found = await getMany<T>(keys);
  return keys.map((key) => found.get(key)).filter((item): item is T => item != null);
}

/** Several records at once: one database query when Supabase is connected. */
export async function getMany<T>(keys: string[]): Promise<Map<string, T>> {
  const store = await kv();
  if (store.getMany) return store.getMany<T>(keys);
  const values = await Promise.all(keys.map((key) => store.get<T>(key)));
  const out = new Map<string, T>();
  keys.forEach((key, index) => {
    const value = values[index];
    if (value !== null && value !== undefined) out.set(key, value as T);
  });
  return out;
}

/** Next number of a counter (tickets, submissions, applications). */
export async function nextNumber(counter: string, start = 1000) {
  const store = await kv();
  return store.update<number>(counter, (current) => (current ?? start) + 1);
}

export async function sha(value: string) {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(value).digest("hex").slice(0, 24);
}
