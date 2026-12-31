/**
 * Server functions for image swaps: one public read for every page, and the
 * admin actions behind /admin › Images. Storage code is imported inside each
 * handler so none of it reaches the browser.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const repo = () => import("./repo.server");

const actor = z.string().trim().max(80).default("Admin");
const path = z.string().trim().min(1).max(300);
const via = z.enum(["admin", "review"]).default("admin");

async function run<T>(work: () => Promise<T>) {
  const { ImageError } = await repo();
  try {
    const set = await work();
    // Clear cached pages and tell open pages to swap the image now.
    await (await import("../site-updates.server")).announceSiteChange("images");
    return { ok: true as const, set };
  } catch (error) {
    if (error instanceof ImageError) return { ok: false as const, message: error.message };
    console.error("[images]", error);
    return {
      ok: false as const,
      message: "Couldn’t save to the database. Check your connection and try again.",
    };
  }
}

export const getPublicImages = createServerFn({ method: "GET" }).handler(async () =>
  (await repo()).readPublic(),
);

export const getAdminImages = createServerFn({ method: "GET" }).handler(async () =>
  (await repo()).readAdmin(),
);

export const replaceSiteImage = createServerFn({ method: "POST" })
  .validator(
    z.object({
      src: path,
      replacement: path.nullable(),
      mode: z.enum(["auto", "manual", "upload"]),
      alt: z.string().trim().max(240).default(""),
      reason: z.string().trim().max(500).default(""),
      via,
      actor,
    }),
  )
  .handler(async ({ data: { actor: by, ...input } }) =>
    run(async () => (await repo()).replace(input, by)),
  );

export const restoreSiteImage = createServerFn({ method: "POST" })
  .validator(z.object({ src: path, via, actor }))
  .handler(async ({ data }) =>
    run(async () => (await repo()).restore(data.src, data.actor, data.via)),
  );

export const setImageDescription = createServerFn({ method: "POST" })
  .validator(z.object({ src: path, alt: z.string().trim().max(240), actor }))
  .handler(async ({ data }) =>
    run(async () => (await repo()).setDescription(data.src, data.alt, data.actor)),
  );

export const deleteImageUpload = createServerFn({ method: "POST" })
  .validator(
    z.object({ src: z.string().regex(/^\/media\/blog\/[a-z0-9]{6,40}\.(jpg|png|webp)$/), actor }),
  )
  .handler(async ({ data }) => run(async () => (await repo()).deleteUpload(data.src, data.actor)));

const use = z.object({
  page: z.string().max(300),
  title: z.string().max(200),
  section: z.string().max(120),
  position: z.number().int().min(0).max(1000),
  top: z.boolean(),
});

export const saveImageUsage = createServerFn({ method: "POST" })
  .validator(
    z.object({
      scannedAt: z.string().max(40),
      scannedBy: z.string().max(80),
      pages: z.number().int().min(0).max(5000),
      uses: z.record(path, z.array(use).max(1000)),
      failed: z.array(z.string().max(300)).max(5000),
    }),
  )
  .handler(async ({ data }) => (await repo()).saveUsage(data));
