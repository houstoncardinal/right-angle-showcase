/**
 * Server functions for the bid pipeline (/admin › Gov contracts › Pipeline).
 * Shared by the whole team, stored with the rest of the portal's data
 * (./store — Supabase app_state, no schema change):
 *   bids/<SAM.gov notice id>   TrackedBid
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SiteScope } from "./live-updates";

import {
  BID_STAGE_IDS,
  CHECK_IDS,
  MAX_HISTORY,
  stageOf,
  type BidStage,
  type CheckId,
  type TrackedBid,
} from "@/data/pipeline";
import { all, kv } from "./store";

/** Clears cached pages and tells open pages to reload (see lib/live-updates.ts). */
const announce = async (...scopes: SiteScope[]) =>
  (await import("./site-updates.server")).announceSiteChange(...scopes);

const noticeId = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
const text = (max: number) => z.string().trim().max(max);
const nullableText = (max: number) => text(max).nullable();
const isoDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();

const notice = z.object({
  title: text(400).min(1),
  solicitation: nullableText(120),
  agency: text(200),
  office: text(400),
  type: text(120),
  setAside: nullableText(200),
  setAsideCode: nullableText(40),
  due: isoDay,
  dueAt: nullableText(40),
  naics: nullableText(12),
  city: nullableText(120),
  state: nullableText(4),
  url: z
    .string()
    .url()
    .max(500)
    .refine((url) => /^https:\/\/(www\.)?sam\.gov\//.test(url), "Must be a SAM.gov link"),
  contact: z
    .object({
      name: nullableText(160),
      email: nullableText(200),
      phone: nullableText(60),
    })
    .nullable(),
});

const checklist = z.partialRecord(z.enum(CHECK_IDS), z.boolean());

const key = (id: string) => `bids/${id}`;
const historyEntry = (text: string) => ({ at: new Date().toISOString(), text });
const withHistory = (bid: TrackedBid, entry: { at: string; text: string }) =>
  [entry, ...bid.history].slice(0, MAX_HISTORY);

/** Every tracked bid, newest activity first. */
export const getPipeline = createServerFn({ method: "GET" }).handler(async () => {
  const bids = await all<TrackedBid>("bids/");
  return { bids: bids.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
});

/** Starts tracking a notice (or returns it if the team already is). */
export const trackBid = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: noticeId,
      notice,
      fit: z.number().int().min(0).max(100).nullable(),
      checklist,
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const now = new Date().toISOString();
    const saved = await store.update<TrackedBid>(key(data.id), (current) => {
      if (current) return current;
      return {
        id: data.id,
        notice: data.notice,
        stage: "watching",
        value: null,
        odds: null,
        owner: "",
        notes: "",
        outcome: "",
        checklist: data.checklist,
        fit: data.fit,
        createdAt: now,
        updatedAt: now,
        stageChangedAt: now,
        history: [{ at: now, text: "Added to the pipeline" }],
      };
    });
    await announce("pipeline");
    return saved;
  });

/** Saves changes to a tracked bid. Stage moves are kept in its history. */
export const updateBid = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: noticeId,
      stage: z.enum(BID_STAGE_IDS).optional(),
      value: z.number().min(0).max(100_000_000_000).nullable().optional(),
      odds: z.number().int().min(0).max(100).nullable().optional(),
      owner: text(80).optional(),
      notes: text(8000).optional(),
      outcome: text(1000).optional(),
      checklist: checklist.optional(),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const { id, ...patch } = data;
    const existing = await store.get<TrackedBid>(key(id));
    if (!existing) throw new Error("That bid isn't in the pipeline anymore.");
    const saved = await store.update<TrackedBid>(key(id), (current) => {
      const bid = current ?? existing;
      const now = new Date().toISOString();
      let history = bid.history;
      const stage: BidStage = patch.stage ?? bid.stage;
      if (stage !== bid.stage)
        history = withHistory(
          bid,
          historyEntry(`${stageOf(bid.stage).label} → ${stageOf(stage).label}`),
        );
      if (patch.owner !== undefined && patch.owner !== bid.owner && patch.owner)
        history = [historyEntry(`Lead: ${patch.owner}`), ...history].slice(0, MAX_HISTORY);
      const next: TrackedBid = {
        ...bid,
        ...(patch.value !== undefined ? { value: patch.value } : {}),
        ...(patch.odds !== undefined ? { odds: patch.odds } : {}),
        ...(patch.owner !== undefined ? { owner: patch.owner } : {}),
        ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
        ...(patch.outcome !== undefined ? { outcome: patch.outcome } : {}),
        ...(patch.checklist
          ? { checklist: { ...bid.checklist, ...patch.checklist } as Record<CheckId, boolean> }
          : {}),
        stage,
        stageChangedAt: stage !== bid.stage ? now : bid.stageChangedAt,
        updatedAt: now,
        history,
      };
      return next;
    });
    await announce("pipeline");
    return saved;
  });

/** Stops tracking a bid. */
export const removeBid = createServerFn({ method: "POST" })
  .validator(z.object({ id: noticeId }))
  .handler(async ({ data }) => {
    const store = await kv();
    await store.remove(key(data.id));
    await announce("pipeline");
    return { id: data.id };
  });
