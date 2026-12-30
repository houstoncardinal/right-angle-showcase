/**
 * Supabase storage for the site's records (server only).
 *
 * Implements the same small key/value interface as the rest of the storage
 * layer (see ./store), mapping each kind of record to its own table (schema:
 * docs/supabase/schema.sql) and files to the private "private-files" bucket.
 * Every table has Row Level Security on with no public policies, so this
 * module, using the secret service-role key, is the only way in.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import type { KV } from "./store";

/** Record collections: key prefix → table. Longest prefixes first. */
const COLLECTIONS = [
  { prefix: "blog/media-index/", table: "blog_media" },
  { prefix: "review/feedback/", table: "review_edits" },
  { prefix: "analytics/days/", table: "analytics_days" },
  { prefix: "applications/", table: "job_applications" },
  { prefix: "submissions/", table: "form_submissions" },
  { prefix: "blog/posts/", table: "blog_posts" },
  { prefix: "tickets/", table: "support_tickets" },
  { prefix: "limits/", table: "rate_limits" },
  { prefix: "jobs/", table: "jobs" },
] as const;
/** Keys under these prefixes are files (bucket + stored_files). */
const FILE_PREFIXES = ["review/shots/", "blog/media/", "resumes/", "support/files/"] as const;
const BUCKET = "private-files";
export const SUPABASE_TABLES = [
  "app_state",
  "stored_files",
  ...COLLECTIONS.map((collection) => collection.table),
] as const;

type Target =
  | { kind: "row"; table: string; id: string }
  | { kind: "state"; key: string }
  | { kind: "file"; key: string };

function target(key: string): Target {
  if (FILE_PREFIXES.some((prefix) => key.startsWith(prefix))) return { kind: "file", key };
  const collection = COLLECTIONS.find((item) => key.startsWith(item.prefix));
  if (collection)
    return { kind: "row", table: collection.table, id: key.slice(collection.prefix.length) };
  return { kind: "state", key };
}

const version = () => crypto.randomUUID();
const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`);

/* ------------------------------------------------------------- Config -- */

/**
 * Reads the Supabase settings under any of the names hosts use: our own
 * (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY), Lovable's (VITE_SUPABASE_*) and
 * Netlify's Supabase extension (SUPABASE_DATABASE_URL, SUPABASE_ANON_KEY).
 */
/**
 * Public values baked in at build time, written out statically so Vite inlines
 * them (a dynamic import.meta.env[name] lookup isn't). They keep public pages
 * reading from Supabase even when the host only exposes variables to builds.
 * Only browser-safe VITE_ values: the secret key is never inlined.
 */
const BUILT: Record<string, string | undefined> = {
  VITE_SUPABASE_URL: import.meta.env?.VITE_SUPABASE_URL,
  VITE_SUPABASE_PROJECT_ID: import.meta.env?.VITE_SUPABASE_PROJECT_ID,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY as
    string | undefined,
};

const firstEnv = (...names: string[]) => {
  const vite = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
  for (const name of names) {
    const value = (process.env[name] || vite[name] || BUILT[name] || "").trim();
    if (value) return { name, value };
  }
  return { name: "", value: "" };
};

const httpsOrigin = (raw: string) => {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : "";
  } catch {
    return "";
  }
};

export function supabaseEnv() {
  const urlVar = firstEnv(
    "SUPABASE_URL",
    "VITE_SUPABASE_URL",
    "SUPABASE_DATABASE_URL",
    "VITE_SUPABASE_DATABASE_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
  );
  const projectId = firstEnv("VITE_SUPABASE_PROJECT_ID", "SUPABASE_PROJECT_ID").value;
  const url = httpsOrigin(urlVar.value) || (projectId ? `https://${projectId}.supabase.co` : "");
  const secret = firstEnv("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");
  const publishable = firstEnv(
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_ANON_KEY",
    "VITE_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
  return {
    url,
    secretKey: secret.value,
    publishableKey: publishable.value,
    /** Which variable names were found (never the values), for the admin status panel. */
    found: [urlVar.name, secret.name, publishable.name].filter(Boolean),
  };
}

export function supabaseConfig() {
  const { url, secretKey } = supabaseEnv();
  return { url, key: secretKey, configured: Boolean(url), ready: Boolean(url && secretKey) };
}

let clientPromise: Promise<SupabaseClient> | undefined;

export function supabaseAdmin(): Promise<SupabaseClient> {
  clientPromise ??= (async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const { url, key } = supabaseConfig();
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { "x-client-info": "ras-website-server" } },
    });
  })();
  return clientPromise;
}

/** Whether the schema is in place (every table answers, the bucket exists). */
export async function checkSupabaseSchema(): Promise<{ ok: boolean; missing: string[] }> {
  const db = await supabaseAdmin();
  const results = await Promise.all(
    SUPABASE_TABLES.map(async (table) => {
      const { error } = await db.from(table).select("*", { count: "exact", head: true });
      if (!error) return null;
      // Only a table that really isn't there counts as missing schema. Anything
      // else (timeout, network, 5xx) is a connection problem: throw, so storage
      // retries instead of switching to a different store.
      if (
        error.code === "PGRST205" ||
        error.code === "42P01" ||
        /does not exist|could not find the table/i.test(error.message ?? "")
      )
        return table;
      throw new Error(`[supabase] ${table}: ${error.message || "unreachable"}`);
    }),
  );
  const missing = results.filter(
    (table): table is (typeof SUPABASE_TABLES)[number] => !!table,
  ) as string[];
  const bucket = await db.storage.getBucket(BUCKET);
  if (bucket.error) {
    const created = await db.storage.createBucket(BUCKET, { public: false });
    if (created.error) missing.push(`storage bucket "${BUCKET}"`);
  }
  return { ok: missing.length === 0, missing };
}

/* ----------------------------------------------------------------- KV -- */

function fail(error: { message: string } | null, what: string) {
  if (error) throw new Error(`[supabase] ${what}: ${error.message}`);
}

export async function supabaseKV(): Promise<KV> {
  const db = await supabaseAdmin();

  const readRow = async (t: Target) => {
    if (t.kind === "row") {
      const { data, error } = await db
        .from(t.table)
        .select("data, version")
        .eq("id", t.id)
        .maybeSingle();
      fail(error, `read ${t.table}/${t.id}`);
      return data ? { value: data.data as unknown, version: data.version as string } : null;
    }
    const { data, error } = await db
      .from("app_state")
      .select("value, version")
      .eq("key", (t as { key: string }).key)
      .maybeSingle();
    fail(error, `read ${(t as { key: string }).key}`);
    return data ? { value: data.value as unknown, version: data.version as string } : null;
  };

  const writeRow = async (t: Target, value: unknown) => {
    if (t.kind === "row") {
      const { error } = await db
        .from(t.table)
        .upsert({ id: t.id, data: value, version: version() }, { onConflict: "id" });
      fail(error, `write ${t.table}/${t.id}`);
    } else {
      const key = (t as { key: string }).key;
      const { error } = await db
        .from("app_state")
        .upsert({ key, value, version: version() }, { onConflict: "key" });
      fail(error, `write ${key}`);
    }
  };

  /** Every id under a table, paged past PostgREST's row cap. */
  const allIds = async (table: string, column: "id" | "key", startsWith: string) => {
    const out: string[] = [];
    for (let from = 0; ; from += 1000) {
      let query = db
        .from(table)
        .select(column)
        .order(column)
        .range(from, from + 999);
      if (startsWith) query = query.like(column, `${escapeLike(startsWith)}%`);
      const { data, error } = await query;
      fail(error, `list ${table}`);
      const rows = (data ?? []) as unknown as Record<string, string>[];
      out.push(...rows.map((row) => row[column]!));
      if (rows.length < 1000) break;
    }
    return out;
  };

  /** Many records in one query per table (chunked to keep URLs short). */
  const getMany = async <T>(keys: string[]) => {
    const out = new Map<string, T>();
    const groups = new Map<string, { column: "id" | "key"; ids: Map<string, string> }>();
    for (const key of keys) {
      const t = target(key);
      if (t.kind === "file") continue;
      const table = t.kind === "row" ? t.table : "app_state";
      const group = groups.get(table) ?? {
        column: t.kind === "row" ? "id" : "key",
        ids: new Map(),
      };
      group.ids.set(t.kind === "row" ? t.id : t.key, key);
      groups.set(table, group);
    }
    await Promise.all(
      [...groups].flatMap(([table, group]) => {
        const ids = [...group.ids.keys()];
        const chunks: string[][] = [];
        for (let i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
        return chunks.map(async (chunk) => {
          const valueColumn = table === "app_state" ? "value" : "data";
          const { data, error } = await db
            .from(table)
            .select(`${group.column}, ${valueColumn}`)
            .in(group.column, chunk);
          fail(error, `read many ${table}`);
          for (const row of (data ?? []) as unknown as Record<string, unknown>[]) {
            const key = group.ids.get(String(row[group.column]));
            if (key && row[valueColumn] !== null && row[valueColumn] !== undefined)
              out.set(key, row[valueColumn] as T);
          }
        });
      }),
    );
    return out;
  };

  return {
    mode: "supabase",
    getMany,
    get: async <T>(key: string) => {
      const t = target(key);
      if (t.kind === "file") return null;
      return ((await readRow(t))?.value as T | undefined) ?? null;
    },
    set: async (key, value) => {
      const t = target(key);
      if (t.kind === "file") throw new Error("Use setFile for files");
      await writeRow(t, value);
    },
    remove: async (key) => {
      const t = target(key);
      if (t.kind === "row") {
        const { error } = await db.from(t.table).delete().eq("id", t.id);
        fail(error, `delete ${key}`);
      } else if (t.kind === "state") {
        const { error } = await db.from("app_state").delete().eq("key", key);
        fail(error, `delete ${key}`);
      } else {
        await db.storage.from(BUCKET).remove([key]);
        const { error } = await db.from("stored_files").delete().eq("key", key);
        fail(error, `delete ${key}`);
      }
    },
    keys: async (prefix) => {
      const found: string[] = [];
      for (const collection of COLLECTIONS) {
        if (collection.prefix.startsWith(prefix)) {
          found.push(
            ...(await allIds(collection.table, "id", "")).map((id) => collection.prefix + id),
          );
        } else if (prefix.startsWith(collection.prefix)) {
          const rest = prefix.slice(collection.prefix.length);
          found.push(
            ...(await allIds(collection.table, "id", rest)).map((id) => collection.prefix + id),
          );
        }
      }
      if (FILE_PREFIXES.some((p) => p.startsWith(prefix) || prefix.startsWith(p)))
        found.push(...(await allIds("stored_files", "key", prefix)));
      if (!COLLECTIONS.some((collection) => prefix.startsWith(collection.prefix)))
        found.push(
          ...(await allIds("app_state", "key", prefix)).filter(
            (key) => target(key).kind === "state",
          ),
        );
      return [...new Set(found)];
    },
    update: async <T>(key: string, change: (current: T | null) => T) => {
      const t = target(key);
      if (t.kind === "file") throw new Error("Files can't be updated in place");
      const table = t.kind === "row" ? t.table : "app_state";
      const idColumn = t.kind === "row" ? "id" : "key";
      const idValue = t.kind === "row" ? t.id : t.key;
      const valueColumn = t.kind === "row" ? "data" : "value";
      for (let attempt = 0; attempt < 6; attempt++) {
        const found = await readRow(t);
        const next = change((found?.value as T | undefined) ?? null);
        if (found) {
          // Only lands if nobody changed the record since we read it.
          const { data, error } = await db
            .from(table)
            .update({ [valueColumn]: next, version: version() })
            .eq(idColumn, idValue)
            .eq("version", found.version)
            .select(idColumn);
          fail(error, `update ${key}`);
          if (data?.length) return next;
        } else {
          const { error } = await db
            .from(table)
            .insert({ [idColumn]: idValue, [valueColumn]: next, version: version() });
          if (!error) return next;
          if (error.code !== "23505") fail(error, `insert ${key}`); // 23505: someone else created it first
        }
        await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1)));
      }
      // Still contended: last write wins rather than losing the change.
      const found = await readRow(t);
      const next = change((found?.value as T | undefined) ?? null);
      await writeRow(t, next);
      return next;
    },
    getFile: async (key) => {
      const [{ data: blob, error }, { data: row }] = await Promise.all([
        db.storage.from(BUCKET).download(key),
        db.from("stored_files").select("meta").eq("key", key).maybeSingle(),
      ]);
      if (error || !blob) return null;
      return {
        data: await blob.arrayBuffer(),
        meta: ((row?.meta as Record<string, string> | undefined) ?? {}) as Record<string, string>,
      };
    },
    setFile: async (key, data, meta) => {
      const { error } = await db.storage.from(BUCKET).upload(key, data, {
        upsert: true,
        contentType: meta["type"] || "application/octet-stream",
      });
      fail(error, `upload ${key}`);
      const { error: rowError } = await db
        .from("stored_files")
        .upsert(
          { key, meta, size: data.byteLength, content_type: meta["type"] ?? null },
          { onConflict: "key" },
        );
      fail(rowError, `record ${key}`);
    },
  } satisfies KV;
}
