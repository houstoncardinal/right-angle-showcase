/**
 * Server functions for locations: one public read for the website's maps,
 * and the admin actions behind /admin › Locations. Storage code is imported
 * inside each handler so none of it reaches the browser.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { OFFICE_KINDS, STATE_CODES } from "./model";

const repo = () => import("./repo.server");

const text = (max: number) => z.string().trim().max(max).default("");
const actor = z.string().trim().max(80).default("Admin");
const id = z.string().trim().max(80);
const point = z.tuple([z.number().min(-50).max(1010), z.number().min(-50).max(650)]);
const stateCode = z.string().refine((code) => STATE_CODES.includes(code), "Pick a state.");

const office = z.object({
  id: id.default(""),
  kind: z.enum(OFFICE_KINDS),
  label: text(80),
  city: text(80),
  state: z.string().max(2),
  street: text(160),
  postalCode: text(10),
  areaId: id.default(""),
  phone: text(30),
  email: text(160),
  pin: point,
  lngLat: z
    .tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)])
    .nullable()
    .default(null),
  labelSide: z.enum(["right", "left", "below", "above"]),
  published: z.boolean(),
  note: text(1000),
});

const area = z.object({
  id: id.default(""),
  name: text(80),
  short: text(24),
  states: z.array(stateCode).max(60),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  labelAt: point.nullable(),
  phone: text(30),
  email: text(160),
  published: z.boolean(),
  note: text(1000),
});

/** Runs a save, announces it, and turns a validation problem into { message, fields } the drawer can show. */
async function run<T>(work: () => Promise<T>) {
  const { LocationError } = await repo();
  try {
    const set = await work();
    // Clear cached pages and tell open pages (maps, contact, footer) to reload.
    await (await import("../site-updates.server")).announceSiteChange("locations");
    return { ok: true as const, set };
  } catch (error) {
    if (error instanceof LocationError)
      return { ok: false as const, message: error.message, fields: error.fields };
    console.error("[locations]", error);
    return {
      ok: false as const,
      message: "Couldn’t save to the database. Check your connection and try again.",
      fields: {} as Record<string, string>,
    };
  }
}

/* ---------------------------------------------------------------- Public -- */

export const getPublicLocations = createServerFn({ method: "GET" }).handler(async () =>
  (await repo()).readPublic(),
);

/* ----------------------------------------------------------------- Admin -- */

export const getAdminLocations = createServerFn({ method: "GET" }).handler(async () =>
  (await repo()).readAdmin(),
);

export const saveLocationOffice = createServerFn({ method: "POST" })
  .validator(z.object({ office, previousId: id.nullable(), actor }))
  .handler(async ({ data }) =>
    run(async () => (await repo()).saveOffice(data.office, data.previousId, data.actor)),
  );

export const deleteLocationOffice = createServerFn({ method: "POST" })
  .validator(z.object({ id, actor }))
  .handler(async ({ data }) => run(async () => (await repo()).deleteOffice(data.id, data.actor)));

export const saveServiceArea = createServerFn({ method: "POST" })
  .validator(z.object({ area, previousId: id.nullable(), actor }))
  .handler(async ({ data }) =>
    run(async () => (await repo()).saveArea(data.area, data.previousId, data.actor)),
  );

export const deleteServiceArea = createServerFn({ method: "POST" })
  .validator(z.object({ id, actor }))
  .handler(async ({ data }) => run(async () => (await repo()).deleteArea(data.id, data.actor)));

export const reorderLocations = createServerFn({ method: "POST" })
  .validator(z.object({ kind: z.enum(["offices", "areas"]), ids: z.array(id).max(200), actor }))
  .handler(async ({ data }) =>
    run(async () => (await repo()).reorder(data.kind, data.ids, data.actor)),
  );

export const setLocationPublished = createServerFn({ method: "POST" })
  .validator(z.object({ kind: z.enum(["offices", "areas"]), id, published: z.boolean(), actor }))
  .handler(async ({ data }) =>
    run(async () => (await repo()).setPublished(data.kind, data.id, data.published, data.actor)),
  );
