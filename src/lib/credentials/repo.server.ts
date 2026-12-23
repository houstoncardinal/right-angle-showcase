/**
 * Credentials storage (server only; import dynamically from server-function
 * handlers so nothing here reaches the browser).
 *
 * - Public reads use the publishable (anon) key, so they go through exactly
 *   the same Row Level Security a visitor's browser would: the site can only
 *   ever show what the database policy says is live.
 * - Admin reads and writes use the secret service-role key, never sent to
 *   the browser. Each write carries the editor's name (x-ras-actor header)
 *   for the history log written by the database triggers.
 * - If the database can't be reached, public reads fall back to the last
 *   good copy (kept in memory and in Netlify Blobs), never to built-in data.
 * - Local development only: until docs/supabase/credentials.sql has been run,
 *   an in-memory copy of the seed stands in so the screens can be worked on.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  type AdminCredential,
  type CredentialInput,
  type CredentialSet,
  type PublicCredential,
  fromAdminRow,
  fromRow,
  isLive,
  toRow,
  todayPacific,
} from "./model";
import { visibleError } from "../form-security";
import { supabaseConfig, supabaseEnv } from "../supabase-store";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type AuditEntry = {
  id: number;
  credentialId: string | null;
  table: string;
  action: string;
  actor: string;
  at: string;
  before: { [key: string]: Json } | null;
  after: { [key: string]: Json } | null;
};

export type Patch = {
  isPublished?: boolean;
  isFeatured?: boolean;
  trashed?: boolean;
  addPlacement?: string;
  removePlacement?: string;
};

const PUBLIC_SELECT =
  "id,slug,category,name,short_label,issuer,state,number,classifications,description,issue_date,expiration_date,icon,logo_url,logo_alt,verify_url,is_featured,show_number,show_expiration,hide_when_expired,sort_order,updated_at,credential_placements(placement_key,sort_order)";
const ADMIN_SELECT = `${PUBLIC_SELECT},is_published,deleted_at,created_at,credential_private(verification_status,source,last_verified_at,internal_notes,document_path)`;

export const LOGO_BUCKET = "credential-logos";
export const DOCUMENT_BUCKET = "credential-documents";

/* --------------------------------------------------------------- Clients -- */

function publicConfig() {
  const { url, publishableKey } = supabaseEnv();
  return { url, key: publishableKey };
}

let publicClientPromise: Promise<SupabaseClient> | undefined;

/** Reads as a visitor: publishable key, Row Level Security applies. */
function publicClient() {
  publicClientPromise ??= (async () => {
    const { url, key } = publicConfig();
    if (!url || !key) throw new Error("Supabase publishable key is not configured");
    const { createClient } = await import("@supabase/supabase-js");
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { "x-client-info": "ras-website-public" } },
    });
  })();
  return publicClientPromise;
}

const cleanActor = (actor: string) =>
  actor
    .normalize("NFKD")
    .replace(/[^\x20-\x7e]/g, "")
    .trim()
    .slice(0, 80) || "Admin";

/** The service-role client, labelled with who is making the change. */
async function adminClient(actor = "Admin") {
  const { url, key, ready } = supabaseConfig();
  if (!ready) throw new Error("Supabase service-role key is not configured");
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-client-info": "ras-website-admin", "x-ras-actor": cleanActor(actor) } },
  });
}

/** True when the error means the credentials tables haven't been created yet. */
const missingTables = (error: { code?: string; message?: string } | null) =>
  Boolean(
    error &&
    (error.code === "PGRST205" ||
      error.code === "42P01" ||
      /does not exist|could not find the table/i.test(error.message ?? "")),
  );

const fail = (error: { message?: string } | null, what: string): never => {
  console.error(`[credentials] ${what} failed`, error);
  throw visibleError(`Couldn’t ${what}. ${error?.message ?? "Please try again."}`);
};

/* ------------------------------------------------- Development preview -- */

const DEV = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);

type Memory = { items: AdminCredential[]; log: AuditEntry[] };
let memory: Memory | undefined;
let previewMode = false;

async function preview(): Promise<Memory> {
  if (memory) return memory;
  const { seedAsAdmin } = await import("./seed");
  memory = { log: [], items: seedAsAdmin() };
  return memory;
}

/** Whether to use the in-memory preview (development, tables not created yet). */
async function inPreview(
  check: () => Promise<{ error: { code?: string; message?: string } | null }>,
) {
  if (!DEV) return false;
  if (previewMode) return true;
  const { url, key } = publicConfig();
  if (!url || !key) return (previewMode = true);
  const { error } = await check();
  if (missingTables(error)) {
    console.warn(
      "[credentials] Tables not found: using the in-memory preview. Run docs/supabase/credentials.sql in Supabase.",
    );
    previewMode = true;
  }
  return previewMode;
}

function logPreview(
  item: AdminCredential | undefined,
  action: string,
  actor: string,
  before: unknown,
) {
  if (!memory) return;
  memory.log.unshift({
    id: memory.log.length + 1,
    credentialId: item?.id ?? null,
    table: "credentials",
    action,
    actor: cleanActor(actor),
    at: new Date().toISOString(),
    before: (JSON.parse(JSON.stringify(before ?? null)) as { [key: string]: Json } | null) ?? null,
    after: (JSON.parse(JSON.stringify(item ?? null)) as { [key: string]: Json } | null) ?? null,
  });
}

const toPublic = (item: AdminCredential): PublicCredential => {
  const {
    isPublished: _published,
    deletedAt: _deleted,
    createdAt: _created,
    private: _private,
    ...rest
  } = item;
  return rest;
};

/* ---------------------------------------------------------- Public reads -- */

let lastGood: CredentialSet | undefined;
let lastGoodJson = "";
let blobsPromise: Promise<import("../store").KV | null> | undefined;
const LAST_GOOD_KEY = "credentials/last-good";

async function blobs() {
  blobsPromise ??= import("../store").then((store) => store.blobsKV());
  return blobsPromise;
}

async function remember(set: CredentialSet) {
  const json = JSON.stringify(set.items);
  lastGood = set;
  if (json === lastGoodJson) return;
  lastGoodJson = json;
  try {
    await (await blobs())?.set(LAST_GOOD_KEY, set);
  } catch {
    /* best effort */
  }
}

async function recall(): Promise<CredentialSet | undefined> {
  if (lastGood) return lastGood;
  try {
    return (await (await blobs())?.get<CredentialSet>(LAST_GOOD_KEY)) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Every credential a visitor can see right now, exactly as the database policy allows. */
export async function readPublic(): Promise<CredentialSet> {
  const loadedAt = new Date().toISOString();
  try {
    const client = await publicClient().catch(() => null);
    if (
      await inPreview(async () =>
        client ? await client.from("credentials").select("id").limit(1) : { error: null },
      )
    ) {
      const store = await preview();
      const today = todayPacific();
      return {
        status: "ok",
        loadedAt,
        items: store.items.filter((item) => isLive(item, today)).map(toPublic),
      };
    }
    let items: PublicCredential[];
    if (client) {
      const { data, error } = await client
        .from("credentials")
        .select(PUBLIC_SELECT)
        .order("sort_order")
        .order("name");
      if (error) throw error;
      items = (data ?? []).map(fromRow);
    } else {
      // No publishable key on this host: read with the server key and apply
      // the same visibility rules the database policy does.
      const admin = await readAdmin();
      if (admin.mode !== "supabase") throw new Error("Supabase is not configured");
      const today = todayPacific();
      items = admin.items.filter((item) => isLive(item, today)).map(toPublic);
    }
    const set: CredentialSet = { status: "ok", loadedAt, items };
    void remember(set);
    return set;
  } catch (error) {
    console.error("[credentials] public read failed", error);
    const previous = await recall();
    return previous
      ? { ...previous, status: "stale" }
      : { status: "unavailable", items: [], loadedAt };
  }
}

/** One credential as a visitor would see it (null when hidden from the public). */
async function readOnePublic(id: string): Promise<PublicCredential | null> {
  if (previewMode) {
    const item = (await preview()).items.find((entry) => entry.id === id);
    return item && isLive(item) ? toPublic(item) : null;
  }
  const client = await publicClient();
  const { data, error } = await client
    .from("credentials")
    .select(PUBLIC_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? fromRow(data) : null;
}

export type LiveCheck = {
  id: string;
  /** What the record's settings say a visitor should see. */
  expected: boolean;
  /** What a visitor actually sees, read back through the public policy. */
  onSite: boolean;
  /** onSite matches expected, and (when shown) the visitor sees the latest edit. */
  ok: boolean;
  error?: string;
};

/** Reads each record back the way a visitor would, after a save. */
export async function checkLive(items: AdminCredential[]) {
  const checkedAt = new Date().toISOString();
  const results: LiveCheck[] = await Promise.all(
    items.map(async (item) => {
      const expected = isLive(item);
      try {
        const seen = await readOnePublic(item.id);
        const fresh = !seen || !expected || seen.updatedAt === item.updatedAt;
        return {
          id: item.id,
          expected,
          onSite: Boolean(seen),
          ok: expected === Boolean(seen) && fresh,
        };
      } catch (error) {
        return {
          id: item.id,
          expected,
          onSite: false,
          ok: false,
          error: error instanceof Error ? error.message : "Couldn’t reach the database",
        };
      }
    }),
  );
  return { checkedAt, results };
}

/* ----------------------------------------------------------- Admin reads -- */

export async function readAdmin() {
  const client = await adminClient().catch(() => null);
  if (
    await inPreview(async () =>
      client ? await client.from("credentials").select("id").limit(1) : { error: null },
    )
  ) {
    return { mode: "preview" as const, items: structuredClone((await preview()).items) };
  }
  if (!client) throw visibleError("Supabase isn’t configured on the server.");
  const { data, error } = await client
    .from("credentials")
    .select(ADMIN_SELECT)
    .order("sort_order")
    .order("name");
  if (missingTables(error)) return { mode: "setup" as const, items: [] as AdminCredential[] };
  if (error) fail(error, "load credentials");
  return { mode: "supabase" as const, items: (data ?? []).map(fromAdminRow) };
}

async function readAdminOne(client: SupabaseClient, id: string) {
  const { data, error } = await client
    .from("credentials")
    .select(ADMIN_SELECT)
    .eq("id", id)
    .single();
  if (error) fail(error, "load the credential");
  return fromAdminRow(data as Record<string, unknown>);
}

/* ---------------------------------------------------------------- Writes -- */

const privateRow = (id: string, input: CredentialInput) => ({
  credential_id: id,
  verification_status: input.private.verificationStatus,
  source: input.private.source.trim(),
  last_verified_at: input.private.lastVerifiedAt || null,
  internal_notes: input.private.internalNotes.trim(),
  document_path: input.private.documentPath.trim(),
});

/** Creates (no id) or updates a credential, its private details and its placements. */
export async function saveOne(
  id: string | undefined,
  input: CredentialInput,
  actor: string,
  expectedUpdatedAt?: string,
): Promise<AdminCredential> {
  if (previewMode) {
    const store = await preview();
    const now = new Date().toISOString();
    const existing = id ? store.items.find((item) => item.id === id) : undefined;
    if (id && !existing) throw visibleError("That credential no longer exists.");
    if (existing && expectedUpdatedAt && existing.updatedAt !== expectedUpdatedAt)
      throw visibleError("Someone else changed this credential. Reload to see their changes.");
    if (store.items.some((item) => item.slug === input.slug && item.id !== id))
      throw visibleError("Another credential already uses this slug.");
    const next: AdminCredential = {
      ...input,
      id: existing?.id ?? `preview-${crypto.randomUUID()}`,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: existing?.deletedAt ?? null,
      placements: input.placements.map((key) => ({
        key,
        sortOrder: existing?.placements.find((p) => p.key === key)?.sortOrder ?? input.sortOrder,
      })),
    };
    store.items = existing
      ? store.items.map((item) => (item.id === existing.id ? next : item))
      : [...store.items, next];
    logPreview(next, existing ? "edited" : "created", actor, existing ?? null);
    return structuredClone(next);
  }

  const client = await adminClient(actor);
  const row = toRow(input);
  let saved: Record<string, unknown>;
  if (id) {
    let query = client.from("credentials").update(row).eq("id", id);
    if (expectedUpdatedAt) query = query.eq("updated_at", expectedUpdatedAt);
    const { data, error } = await query.select("id").maybeSingle();
    if (error?.code === "23505") throw visibleError("Another credential already uses this slug.");
    if (error) fail(error, "save the credential");
    if (!data)
      throw visibleError("Someone else changed this credential. Reload to see their changes.");
    saved = data;
  } else {
    const { data, error } = await client.from("credentials").insert(row).select("id").single();
    if (error?.code === "23505") throw visibleError("Another credential already uses this slug.");
    if (error) fail(error, "add the credential");
    saved = data as Record<string, unknown>;
  }
  const savedId = String(saved["id"]);

  const { error: privateError } = await client
    .from("credential_private")
    .upsert(privateRow(savedId, input), { onConflict: "credential_id" });
  if (privateError) fail(privateError, "save the private details");

  await syncPlacements(client, savedId, input.placements, input.sortOrder);
  return readAdminOne(client, savedId);
}

async function syncPlacements(
  client: SupabaseClient,
  id: string,
  keys: string[],
  sortOrder: number,
) {
  const { data: current, error } = await client
    .from("credential_placements")
    .select("placement_key")
    .eq("credential_id", id);
  if (error) fail(error, "load placements");
  const have = new Set((current ?? []).map((row) => String(row["placement_key"])));
  const want = new Set(keys);
  const removed = [...have].filter((key) => !want.has(key));
  const added = [...want].filter((key) => !have.has(key));
  if (removed.length) {
    const { error: removeError } = await client
      .from("credential_placements")
      .delete()
      .eq("credential_id", id)
      .in("placement_key", removed);
    if (removeError) fail(removeError, "update placements");
  }
  if (added.length) {
    const { error: addError } = await client
      .from("credential_placements")
      .insert(
        added.map((key) => ({ credential_id: id, placement_key: key, sort_order: sortOrder })),
      );
    if (addError) fail(addError, "update placements");
  }
}

/** Bulk changes: publish, feature, trash/restore, add or remove a placement. */
export async function patchMany(ids: string[], patch: Patch, actor: string) {
  if (!ids.length) return [];
  if (previewMode) {
    const store = await preview();
    const now = new Date().toISOString();
    store.items = store.items.map((item) => {
      if (!ids.includes(item.id)) return item;
      const before = structuredClone(item);
      const next: AdminCredential = { ...item, updatedAt: now };
      if (patch.isPublished !== undefined) next.isPublished = patch.isPublished;
      if (patch.isFeatured !== undefined) next.isFeatured = patch.isFeatured;
      if (patch.trashed !== undefined) next.deletedAt = patch.trashed ? now : null;
      if (patch.addPlacement && !next.placements.some((p) => p.key === patch.addPlacement))
        next.placements = [
          ...next.placements,
          { key: patch.addPlacement, sortOrder: item.sortOrder },
        ];
      if (patch.removePlacement)
        next.placements = next.placements.filter((p) => p.key !== patch.removePlacement);
      logPreview(next, describePatch(patch), actor, before);
      return next;
    });
    return structuredClone(store.items.filter((item) => ids.includes(item.id)));
  }

  const client = await adminClient(actor);
  const columns: Record<string, unknown> = {};
  if (patch.isPublished !== undefined) columns["is_published"] = patch.isPublished;
  if (patch.isFeatured !== undefined) columns["is_featured"] = patch.isFeatured;
  if (patch.trashed !== undefined)
    columns["deleted_at"] = patch.trashed ? new Date().toISOString() : null;
  if (Object.keys(columns).length) {
    const { error } = await client.from("credentials").update(columns).in("id", ids);
    if (error) fail(error, "update the credentials");
  }
  if (patch.addPlacement) {
    const { data: rows, error } = await client
      .from("credentials")
      .select("id,sort_order")
      .in("id", ids);
    if (error) fail(error, "update placements");
    const { error: addError } = await client.from("credential_placements").upsert(
      (rows ?? []).map((row) => ({
        credential_id: row["id"],
        placement_key: patch.addPlacement,
        sort_order: row["sort_order"],
      })),
      { onConflict: "credential_id,placement_key", ignoreDuplicates: true },
    );
    if (addError) fail(addError, "update placements");
  }
  if (patch.removePlacement) {
    const { error } = await client
      .from("credential_placements")
      .delete()
      .in("credential_id", ids)
      .eq("placement_key", patch.removePlacement);
    if (error) fail(error, "update placements");
  }
  const { data, error } = await client.from("credentials").select(ADMIN_SELECT).in("id", ids);
  if (error) fail(error, "reload the credentials");
  return (data ?? []).map(fromAdminRow);
}

const describePatch = (patch: Patch) =>
  patch.trashed === true
    ? "moved to trash"
    : patch.trashed === false
      ? "restored from trash"
      : patch.isPublished === true
        ? "published"
        : patch.isPublished === false
          ? "unpublished"
          : patch.addPlacement
            ? `placement added: ${patch.addPlacement}`
            : patch.removePlacement
              ? `placement removed: ${patch.removePlacement}`
              : "edited";

/**
 * New order: the ids in display order. With a placement key, only that
 * placement's order changes; otherwise the overall order (sort_order).
 */
export async function reorder(ids: string[], placement: string | undefined, actor: string) {
  const order = ids.map((id, index) => ({ id, sortOrder: (index + 1) * 10 }));
  if (previewMode) {
    const store = await preview();
    store.items = store.items.map((item) => {
      const position = order.find((entry) => entry.id === item.id);
      if (!position) return item;
      return placement
        ? {
            ...item,
            placements: item.placements.map((p) =>
              p.key === placement ? { ...p, sortOrder: position.sortOrder } : p,
            ),
          }
        : { ...item, sortOrder: position.sortOrder };
    });
    logPreview(
      undefined,
      placement ? `placement reordered: ${placement}` : "reordered",
      actor,
      null,
    );
    return;
  }
  const client = await adminClient(actor);
  const results = await Promise.all(
    order.map(({ id, sortOrder }) =>
      placement
        ? client
            .from("credential_placements")
            .update({ sort_order: sortOrder })
            .eq("credential_id", id)
            .eq("placement_key", placement)
        : client.from("credentials").update({ sort_order: sortOrder }).eq("id", id),
    ),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) fail(failed.error, "save the new order");
}

/** Permanently deletes credentials that are already in the Trash. */
export async function deleteForever(ids: string[], actor: string) {
  if (previewMode) {
    const store = await preview();
    for (const item of store.items.filter((entry) => ids.includes(entry.id) && entry.deletedAt))
      logPreview(undefined, "deleted forever", actor, item);
    store.items = store.items.filter((item) => !(ids.includes(item.id) && item.deletedAt));
    return;
  }
  const client = await adminClient(actor);
  const { data: docs } = await client
    .from("credential_private")
    .select("document_path")
    .in("credential_id", ids);
  const { error } = await client
    .from("credentials")
    .delete()
    .in("id", ids)
    .not("deleted_at", "is", null);
  if (error) fail(error, "delete the credentials");
  const paths = (docs ?? []).map((row) => String(row["document_path"] ?? "")).filter(Boolean);
  if (paths.length) await client.storage.from(DOCUMENT_BUCKET).remove(paths);
}

/* --------------------------------------------------------------- History -- */

export async function history(id: string): Promise<AuditEntry[]> {
  if (previewMode) return (await preview()).log.filter((entry) => entry.credentialId === id);
  const client = await adminClient();
  const { data, error } = await client
    .from("credential_audit_log")
    .select("id,credential_id,table_name,action,actor,changed_at,before,after")
    .eq("credential_id", id)
    .order("changed_at", { ascending: false })
    .limit(100);
  if (error) fail(error, "load the history");
  return (data ?? []).map((row) => ({
    id: Number(row["id"]),
    credentialId: (row["credential_id"] as string | null) ?? null,
    table: String(row["table_name"]),
    action: String(row["action"]),
    actor: String(row["actor"] ?? ""),
    at: String(row["changed_at"]),
    before: (row["before"] as { [key: string]: Json } | null) ?? null,
    after: (row["after"] as { [key: string]: Json } | null) ?? null,
  }));
}

/** A history entry's credentials-table snapshot, as the fields to restore. */
export async function historySnapshot(entryId: number, side: "before" | "after") {
  if (previewMode) {
    const entry = (await preview()).log.find((item) => item.id === entryId);
    const snapshot = entry?.[side] as unknown as AdminCredential | null | undefined;
    if (!snapshot) throw visibleError("That version can’t be restored.");
    return { id: snapshot.id, row: snapshot };
  }
  const client = await adminClient();
  const { data, error } = await client
    .from("credential_audit_log")
    .select("table_name,before,after")
    .eq("id", entryId)
    .single();
  if (error) fail(error, "load that version");
  const snapshot = (data?.[side] ?? null) as Record<string, unknown> | null;
  if (!snapshot || data?.["table_name"] !== "credentials")
    throw visibleError("That version can’t be restored.");
  return { id: String(snapshot["id"]), row: fromAdminRow(snapshot) };
}

/* ----------------------------------------------------------------- Files -- */

export async function uploadFile(
  bucket: typeof LOGO_BUCKET | typeof DOCUMENT_BUCKET,
  path: string,
  data: ArrayBuffer,
  contentType: string,
) {
  if (previewMode)
    throw visibleError("Uploads work once the credentials tables exist in Supabase.");
  const client = await adminClient();
  const { error } = await client.storage
    .from(bucket)
    .upload(path, data, { contentType, upsert: false, cacheControl: "31536000" });
  if (error) fail(error, "upload the file");
  if (bucket === LOGO_BUCKET) return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  return path;
}

export async function signedDocumentUrl(path: string) {
  const client = await adminClient();
  const { data, error } = await client.storage.from(DOCUMENT_BUCKET).createSignedUrl(path, 300);
  if (error) fail(error, "open the file");
  return data?.signedUrl ?? "";
}
