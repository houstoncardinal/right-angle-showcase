/**
 * The sales pipeline for website leads: New → Contacted → Quoted → Won or
 * Lost, with the job's value, so the Command center can show what the website
 * actually earns. Leads are the Contact form submissions plus leads the team
 * logs by hand (calls, Jobber requests, emails). Shared by the server
 * (src/lib/admin-api.ts) and the admin UI, so both apply a change the same way.
 */
import { pacificDate, type ContactFields, type Submission, type SubmissionStatus } from "./admin";

export const LEAD_STAGES = [
  { id: "new", label: "New", hint: "Not contacted yet" },
  { id: "contacted", label: "Contacted", hint: "In touch about the job" },
  { id: "quoted", label: "Quoted", hint: "Quote sent, waiting on a decision" },
  { id: "won", label: "Won", hint: "Job booked" },
  { id: "lost", label: "Lost", hint: "Didn’t go ahead" },
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number]["id"];
export const LEAD_STAGE_IDS = LEAD_STAGES.map((stage) => stage.id) as [LeadStage, ...LeadStage[]];
/** Stages still in play, in order. */
export const OPEN_LEAD_STAGES: LeadStage[] = ["new", "contacted", "quoted"];
/** The path to a booked job (Lost sits outside it). */
export const WIN_PATH: LeadStage[] = ["new", "contacted", "quoted", "won"];
export const leadStageLabel = (id: LeadStage) =>
  LEAD_STAGES.find((stage) => stage.id === id)!.label;

/** How a lead reached RAS. Everything but "other" came through the website. */
export const LEAD_CHANNELS = [
  { id: "form", label: "Contact form", long: "Website contact form", website: true },
  { id: "call", label: "Phone call", long: "Called from the website", website: true },
  { id: "jobber", label: "Jobber request", long: "Request Service (Jobber)", website: true },
  { id: "email", label: "Email", long: "Emailed from the website", website: true },
  {
    id: "other",
    label: "Not the website",
    long: "Referral, repeat customer or other",
    website: false,
  },
] as const;
export type LeadChannel = (typeof LEAD_CHANNELS)[number]["id"];
export const LEAD_CHANNEL_IDS = LEAD_CHANNELS.map((channel) => channel.id) as [
  LeadChannel,
  ...LeadChannel[],
];
/** Channels a hand-logged lead can have (the contact form logs its own). */
export const MANUAL_CHANNELS = LEAD_CHANNELS.filter((channel) => channel.id !== "form");
export const channelInfo = (id: LeadChannel) => LEAD_CHANNELS.find((channel) => channel.id === id)!;

export const LOST_REASONS = [
  "Price",
  "Timing",
  "Chose another contractor",
  "Outside our service area",
  "Not work we do",
  "No response",
  "Other",
] as const;

/** When a lead moved into a stage. */
export type StageChange = { stage: LeadStage; at: string };

/** Largest job value accepted ($10 billion), to catch typos like extra zeros. */
export const MAX_LEAD_VALUE = 10_000_000_000;

/* ------------------------------------------------------------ Reading -- */

type LeadLike = Pick<
  Submission,
  "stage" | "status" | "createdAt" | "stageLog" | "form" | "channel"
>;

/** Where a lead stands. Records from before the pipeline map from their old status. */
export function leadStage(item: Pick<Submission, "stage" | "status">): LeadStage {
  if (item.stage) return item.stage;
  return item.status === "in_progress" ? "contacted" : item.status === "closed" ? "lost" : "new";
}

/** The inbox status kept in step with the stage (older screens and exports read it). */
export const statusForStage = (stage: LeadStage): SubmissionStatus =>
  stage === "new" ? "new" : stage === "won" || stage === "lost" ? "closed" : "in_progress";

export const channelOf = (item: Pick<Submission, "form" | "channel">): LeadChannel =>
  item.channel ?? (item.form === "manual" ? "other" : "form");

export const isWebsiteLead = (item: Pick<Submission, "form" | "channel">) =>
  channelInfo(channelOf(item)).website;

/** The lead's stage history, oldest first, always starting with its arrival. */
export function stageHistory(item: LeadLike): StageChange[] {
  if (item.stageLog?.length) return item.stageLog;
  return [{ stage: leadStage(item), at: item.createdAt }];
}

/** When the lead last moved into the stage it's in now. */
export function stageSince(item: LeadLike): string {
  const stage = leadStage(item);
  const log = stageHistory(item);
  for (let i = log.length - 1; i >= 0; i--) if (log[i]!.stage === stage) return log[i]!.at;
  return item.createdAt;
}

/** When it was won (the latest move to Won), if it's Won now. */
export function wonAt(item: LeadLike): string | null {
  return leadStage(item) === "won" ? stageSince(item) : null;
}

/** The first time anyone moved it past New: the first reply. */
export function firstContactAt(item: LeadLike): string | null {
  const step = stageHistory(item).find((change) => change.stage !== "new");
  return step && step.at >= item.createdAt ? step.at : null;
}

/** How far along the win path it got (0 New … 3 Won), counting stages before a loss. */
export function furthestStep(item: LeadLike): number {
  let best = 0;
  for (const change of stageHistory(item)) best = Math.max(best, WIN_PATH.indexOf(change.stage));
  return Math.max(best, WIN_PATH.indexOf(leadStage(item)));
}

/* ---------------------------------------------------------- Follow-up -- */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** A new lead should hear back within a day; a contact or quote shouldn't sit a week. */
export const FOLLOW_UP_AFTER = { new: DAY, contacted: 7 * DAY, quoted: 7 * DAY } as const;

export type FollowUp = { reason: string; waitingMs: number };

/** Why a lead needs attention now, or null. Spam and closed leads never do. */
export function followUp(item: Submission, now = Date.now()): FollowUp | null {
  if (item.spam) return null;
  const stage = leadStage(item);
  if (stage === "won" || stage === "lost") return null;
  const waitingMs = now - Date.parse(stageSince(item));
  if (waitingMs < FOLLOW_UP_AFTER[stage]) return null;
  const reason =
    stage === "new"
      ? "Not contacted yet"
      : stage === "contacted"
        ? "Send a quote or close it out"
        : "Check in on the quote";
  return { reason, waitingMs };
}

/** "moments", "12 min", "3 hours", "2 days" */
export function waitingText(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "moments";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(ms / HOUR);
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${Math.floor(ms / DAY)} days`;
}

/* ------------------------------------------------------------ Summary -- */

export type LeadSummary = {
  /** Leads counted (spam left out). */
  total: number;
  byStage: Record<LeadStage, { count: number; value: number }>;
  open: number;
  /** Value of quotes waiting on a decision. */
  quotedValue: number;
  quotedCount: number;
  /** Won this calendar year (Pacific time). */
  year: string;
  wonValue: number;
  wonCount: number;
  /** Same stretch of last year (Jan 1 to today's date), for comparison. */
  wonValueLastYear: number;
  wonValueAllTime: number;
  /** Won leads with no job value yet: the revenue figure is missing them. */
  wonWithoutValue: number;
  /** Won ÷ (won + lost), or null before any lead is decided. */
  winRate: number | null;
  /** Average value of won jobs that have one. */
  averageJob: number | null;
  /** Median hours from arrival to first contact, or null before any reply. */
  medianReplyHours: number | null;
  /** How many reached each step of the win path (New, Contacted, Quoted, Won). */
  reached: [number, number, number, number];
  /** Won value per month, oldest first, ending this month. */
  wonByMonth: { month: string; value: number }[];
  /** Won value by how the lead came in. */
  wonByChannel: Record<LeadChannel, number>;
  /** Leads waiting on RAS, longest wait first. */
  followUps: { item: Submission; followUp: FollowUp }[];
};

const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

/** The pipeline in numbers. Pass only website leads to see what the website earns. */
export function leadSummary(items: Submission[], now = new Date(), months = 12): LeadSummary {
  const leads = items.filter((item) => !item.spam);
  const today = pacificDate(now);
  const year = today.slice(0, 4);
  const lastYearToDate = `${Number(year) - 1}${today.slice(4)}`;
  const byStage = Object.fromEntries(
    LEAD_STAGE_IDS.map((id) => [id, { count: 0, value: 0 }]),
  ) as LeadSummary["byStage"];
  const wonByChannel = Object.fromEntries(LEAD_CHANNEL_IDS.map((id) => [id, 0])) as Record<
    LeadChannel,
    number
  >;

  const monthKeys: string[] = [];
  const [y, m] = today.split("-").map(Number) as [number, number];
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(Date.UTC(y, m - 1 - i, 1));
    monthKeys.push(date.toISOString().slice(0, 7));
  }
  const wonByMonth = new Map(monthKeys.map((key) => [key, 0]));

  let wonValue = 0;
  let wonCount = 0;
  let wonValueLastYear = 0;
  let wonValueAllTime = 0;
  let wonWithoutValue = 0;
  let priced = 0;
  const replies: number[] = [];
  const reached: [number, number, number, number] = [0, 0, 0, 0];
  const followUps: LeadSummary["followUps"] = [];

  for (const item of leads) {
    const stage = leadStage(item);
    const value = item.value ?? 0;
    byStage[stage].count += 1;
    byStage[stage].value += value;

    const step = furthestStep(item);
    for (let i = 0; i <= step; i++) reached[i as 0 | 1 | 2 | 3] += 1;

    const contacted = firstContactAt(item);
    if (contacted) replies.push((Date.parse(contacted) - Date.parse(item.createdAt)) / HOUR);

    const won = wonAt(item);
    if (won) {
      const day = pacificDate(new Date(won));
      wonValueAllTime += value;
      wonByChannel[channelOf(item)] += value;
      if (item.value === undefined) wonWithoutValue += 1;
      else priced += 1;
      if (day.startsWith(year)) {
        wonValue += value;
        wonCount += 1;
      } else if (day.startsWith(String(Number(year) - 1)) && day <= lastYearToDate) {
        wonValueLastYear += value;
      }
      const month = day.slice(0, 7);
      if (wonByMonth.has(month)) wonByMonth.set(month, wonByMonth.get(month)! + value);
    }

    const due = followUp(item, now.getTime());
    if (due) followUps.push({ item, followUp: due });
  }

  const decided = byStage.won.count + byStage.lost.count;
  followUps.sort((a, b) => b.followUp.waitingMs - a.followUp.waitingMs);

  return {
    total: leads.length,
    byStage,
    open: OPEN_LEAD_STAGES.reduce((sum, stage) => sum + byStage[stage].count, 0),
    quotedValue: byStage.quoted.value,
    quotedCount: byStage.quoted.count,
    year,
    wonValue,
    wonCount,
    wonValueLastYear,
    wonValueAllTime,
    wonWithoutValue,
    winRate: decided ? byStage.won.count / decided : null,
    averageJob: priced ? wonValueAllTime / priced : null,
    medianReplyHours: median(replies),
    reached,
    wonByMonth: monthKeys.map((month) => ({ month, value: wonByMonth.get(month)! })),
    wonByChannel,
    followUps,
  };
}

/* ------------------------------------------------------------ Changes -- */

export type LeadPatch = {
  read?: boolean;
  spam?: boolean;
  notes?: string;
  stage?: LeadStage;
  /** Dollars; null clears it. */
  value?: number | null;
  /** "" clears it. */
  lostReason?: string;
  /** Hand-logged leads only. */
  channel?: LeadChannel;
  /** Hand-logged leads only: the contact details typed in. */
  fields?: Partial<ContactFields>;
};

/**
 * Applies a change to a lead. A stage change is logged with its time, keeps
 * the old inbox status in step and marks the lead read. Used by the server
 * and by the admin's instant (optimistic) update, so both agree.
 */
export function applyLeadPatch(current: Submission, patch: LeadPatch, at: string): Submission {
  const next: Submission = { ...current };
  if (patch.read !== undefined) next.read = patch.read;
  if (patch.spam !== undefined) next.spam = patch.spam;
  if (patch.notes !== undefined) next.notes = patch.notes;
  if (current.form === "manual") {
    if (patch.channel) next.channel = patch.channel;
    if (patch.fields) next.fields = { ...current.fields, ...patch.fields };
  }
  if (patch.value !== undefined) {
    if (patch.value === null) delete next.value;
    else next.value = Math.round(patch.value);
  }
  if (patch.lostReason !== undefined) {
    if (patch.lostReason) next.lostReason = patch.lostReason;
    else delete next.lostReason;
  }
  const before = leadStage(current);
  if (patch.stage && patch.stage !== before) {
    next.stageLog = [...stageHistory(current), { stage: patch.stage, at }].slice(-50);
    next.stage = patch.stage;
    next.status = statusForStage(patch.stage);
    next.read = true;
    if (patch.stage !== "lost" && patch.lostReason === undefined) delete next.lostReason;
  }
  return next;
}
