/**
 * Server functions for credentials: one public read for the website, and the
 * admin actions behind /admin › Credentials. Storage code is imported inside
 * each handler so none of it (or the service-role key) reaches the browser.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { CATEGORIES, type AdminCredential, type CredentialInput } from "./model";
import { visibleError } from "../form-security";

const repo = () => import("./repo.server");
/** Clears cached pages and tells open pages to reload credentials. */
const announce = async () =>
  (await import("../site-updates.server")).announceSiteChange("credentials");

/* ---------------------------------------------------------------- Public -- */

/** Every credential a visitor may see, read through the public database policy. */
export const getPublicCredentials = createServerFn({ method: "GET" }).handler(async () =>
  (await repo()).readPublic(),
);

/* ----------------------------------------------------------------- Admin -- */

const text = (max: number) => z.string().trim().max(max).default("");
const date = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/)
  .nullable()
  .default(null)
  .transform((value) => value || null);
const actor = z.string().max(80).default("Admin");
const id = z.string().min(1).max(80);

const input = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes in the slug.")
    .max(80),
  category: z.enum(CATEGORIES),
  name: z.string().trim().min(1, "Add a name.").max(200),
  shortLabel: text(80),
  issuer: text(200),
  state: text(60),
  number: text(80),
  classifications: z.array(z.string().trim().max(160)).max(30).default([]),
  description: text(1000),
  issueDate: date,
  expirationDate: date,
  icon: text(40),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .regex(/^((https:\/\/|\/)\S*)?$/, "The logo must be an uploaded image or a site path.")
    .default(""),
  logoAlt: text(200),
  verifyUrl: z
    .string()
    .trim()
    .max(500)
    .regex(/^(https:\/\/\S+)?$/, "The verify link must start with https://.")
    .default(""),
  isFeatured: z.boolean().default(false),
  showNumber: z.boolean().default(true),
  showExpiration: z.boolean().default(false),
  hideWhenExpired: z.boolean().default(true),
  isPublished: z.boolean().default(true),
  sortOrder: z.number().int().min(-1_000_000).max(1_000_000).default(0),
  placements: z
    .array(
      z
        .string()
        .regex(/^[a-z0-9_]+$/)
        .max(40),
    )
    .max(40)
    .default([]),
  private: z.object({
    verificationStatus: z.enum(["verified", "needs_confirmation"]),
    source: text(300),
    lastVerifiedAt: z.string().max(40).nullable().default(null),
    internalNotes: text(4000),
    documentPath: text(300),
  }),
});

const checkDates = (value: z.infer<typeof input>) =>
  !value.issueDate || !value.expirationDate || value.expirationDate >= value.issueDate;

export const getCredentialsAdmin = createServerFn({ method: "GET" }).handler(async () =>
  (await repo()).readAdmin(),
);

export const saveCredential = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: id.optional(),
      expectedUpdatedAt: z.string().max(40).optional(),
      actor,
      input: input.refine(checkDates, "The expiration date is before the issue date."),
    }),
  )
  .handler(async ({ data }) => {
    const store = await repo();
    const item = await store.saveOne(
      data.id,
      data.input as CredentialInput,
      data.actor,
      data.expectedUpdatedAt,
    );
    await announce();
    return { item, live: await store.checkLive([item]) };
  });

export const patchCredentials = createServerFn({ method: "POST" })
  .validator(
    z.object({
      ids: z.array(id).min(1).max(200),
      actor,
      patch: z.object({
        isPublished: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        trashed: z.boolean().optional(),
        addPlacement: z
          .string()
          .regex(/^[a-z0-9_]+$/)
          .max(40)
          .optional(),
        removePlacement: z
          .string()
          .regex(/^[a-z0-9_]+$/)
          .max(40)
          .optional(),
      }),
    }),
  )
  .handler(async ({ data }) => {
    const store = await repo();
    const items = await store.patchMany(data.ids, data.patch as never, data.actor);
    await announce();
    return { items, live: await store.checkLive(items) };
  });

export const reorderCredentials = createServerFn({ method: "POST" })
  .validator(
    z.object({
      ids: z.array(id).min(1).max(500),
      placement: z
        .string()
        .regex(/^[a-z0-9_]+$/)
        .max(40)
        .optional(),
      actor,
    }),
  )
  .handler(async ({ data }) => {
    const store = await repo();
    await store.reorder(data.ids, data.placement, data.actor);
    await announce();
    const { items } = await store.readAdmin();
    const moved = items.filter((item) => data.ids.includes(item.id));
    return { live: await store.checkLive(moved.slice(0, 40)) };
  });

export const deleteCredentialsForever = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(id).min(1).max(200), actor }))
  .handler(async ({ data }) => {
    await (await repo()).deleteForever(data.ids, data.actor);
    await announce();
    return { ok: true };
  });

export const getCredentialHistory = createServerFn({ method: "GET" })
  .validator(z.object({ id }))
  .handler(async ({ data }) => (await repo()).history(data.id));

/** Puts a credential's public fields back as they were in a history entry. */
export const restoreCredentialVersion = createServerFn({ method: "POST" })
  .validator(
    z.object({ entryId: z.number().int().positive(), side: z.enum(["before", "after"]), actor }),
  )
  .handler(async ({ data }) => {
    const store = await repo();
    const { id: credentialId, row } = await store.historySnapshot(data.entryId, data.side);
    const { items } = await store.readAdmin();
    const current = items.find((item) => item.id === credentialId);
    if (!current) throw visibleError("That credential no longer exists.");
    const {
      id: _id,
      createdAt: _c,
      updatedAt: _u,
      deletedAt: _d,
      placements,
      ...fields
    } = {
      ...current,
      ...pickPublicFields(row),
    };
    const item = await store.saveOne(
      current.id,
      { ...fields, private: current.private, placements: placements.map((p) => p.key) },
      data.actor,
    );
    await announce();
    return { item, live: await store.checkLive([item]) };
  });

/** The credentials-table fields a history snapshot can restore. */
function pickPublicFields(row: AdminCredential) {
  return {
    slug: row.slug,
    category: row.category,
    name: row.name,
    shortLabel: row.shortLabel,
    issuer: row.issuer,
    state: row.state,
    number: row.number,
    classifications: row.classifications,
    description: row.description,
    issueDate: row.issueDate,
    expirationDate: row.expirationDate,
    icon: row.icon,
    logoUrl: row.logoUrl,
    logoAlt: row.logoAlt,
    verifyUrl: row.verifyUrl,
    isFeatured: row.isFeatured,
    showNumber: row.showNumber,
    showExpiration: row.showExpiration,
    hideWhenExpired: row.hideWhenExpired,
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
  };
}

/** Re-reads records the way a visitor would ("Live on website" / Retry). */
export const checkCredentialsLive = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(id).min(1).max(200) }))
  .handler(async ({ data }) => {
    const store = await repo();
    const { items } = await store.readAdmin();
    return store.checkLive(items.filter((item) => data.ids.includes(item.id)));
  });

/* ----------------------------------------------------------------- Files -- */

const LOGO_MAX = 2 * 1024 * 1024;
const DOCUMENT_MAX = 10 * 1024 * 1024;

/**
 * Logos (PNG, JPG, WebP; 2 MB) go to the public bucket; certificate files
 * (PDF, PNG, JPG; 10 MB) go to the private bucket. Every file is scanned
 * first (real type from its bytes, no hidden scripts or executables).
 */
export const uploadCredentialFile = createServerFn({ method: "POST" })
  .validator((value: unknown) => {
    if (!(value instanceof FormData)) throw new Error("Expected form data");
    return value;
  })
  .handler(async ({ data: form }) => {
    const kind = form.get("kind") === "document" ? "document" : "logo";
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw visibleError("Choose a file to upload.");
    const max = kind === "logo" ? LOGO_MAX : DOCUMENT_MAX;
    if (file.size > max)
      throw visibleError(`That file is too large (limit ${max / 1024 / 1024} MB).`);
    const bytes = await file.arrayBuffer();
    const { scanUpload } = await import("../upload-security");
    const scan = await scanUpload(
      { name: file.name, size: file.size, data: bytes },
      { min: 100, max },
    );
    if (!scan.ok) throw visibleError(scan.reason);
    const allowed = kind === "logo" ? ["jpg", "png", "webp"] : ["pdf", "jpg", "png"];
    if (!allowed.includes(scan.type))
      throw visibleError(
        kind === "logo"
          ? "Logos must be PNG, JPG or WebP images."
          : "Certificates must be PDF, PNG or JPG files.",
      );
    const store = await repo();
    const ext = scan.type === "jpg" ? "jpg" : scan.type;
    const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
    const bucket = kind === "logo" ? store.LOGO_BUCKET : store.DOCUMENT_BUCKET;
    const stored = await store.uploadFile(bucket, path, bytes, scan.mime);
    return { kind, value: stored, name: scan.name };
  });

export const getCredentialDocumentLink = createServerFn({ method: "POST" })
  .validator(
    z.object({ path: z.string().regex(/^[0-9]{4}-[0-9]{2}\/[a-f0-9-]{36}\.(pdf|jpg|png)$/) }),
  )
  .handler(async ({ data }) => ({ url: await (await repo()).signedDocumentUrl(data.path) }));
