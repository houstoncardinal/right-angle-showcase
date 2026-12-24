/**
 * Bid pipeline (capture tracking) for federal opportunities: which SAM.gov
 * notices the team is pursuing, where each one stands, what it's worth and
 * what's left to do before the deadline. Shared by the server (storage) and
 * the admin (Gov contracts › Pipeline, Command Center).
 */

export const BID_STAGES = [
  { id: "watching", label: "Watching", hint: "Worth keeping an eye on", odds: 10 },
  { id: "qualifying", label: "Qualifying", hint: "Deciding bid or no bid", odds: 20 },
  { id: "preparing", label: "Preparing bid", hint: "Writing the proposal", odds: 35 },
  { id: "submitted", label: "Submitted", hint: "Waiting on the award", odds: 50 },
  { id: "won", label: "Won", hint: "Awarded to RAS", odds: 100 },
  { id: "lost", label: "Lost", hint: "Awarded to someone else", odds: 0 },
  { id: "no_bid", label: "No bid", hint: "Decided not to pursue", odds: 0 },
] as const;
export type BidStage = (typeof BID_STAGES)[number]["id"];
export const BID_STAGE_IDS = BID_STAGES.map((stage) => stage.id) as [BidStage, ...BidStage[]];

/** Stages still in play, in order. */
export const OPEN_STAGES: BidStage[] = ["watching", "qualifying", "preparing", "submitted"];
export const isOpenStage = (stage: BidStage) => OPEN_STAGES.includes(stage);
export const stageOf = (id: BidStage) => BID_STAGES.find((stage) => stage.id === id)!;

/** The bid/no-bid decision, then getting the proposal in. */
export const CHECKLIST = [
  { id: "naics", group: "decide", label: "Work matches our NAICS codes", auto: true },
  { id: "license", group: "decide", label: "Licensed where the work is", auto: true },
  { id: "setAside", group: "decide", label: "Eligible for the set-aside", auto: true },
  { id: "capacity", group: "decide", label: "Crew and schedule available", auto: false },
  { id: "bonding", group: "decide", label: "Within our bonding capacity", auto: false },
  {
    id: "siteVisit",
    group: "propose",
    label: "Site visit or pre-bid meeting covered",
    auto: false,
  },
  {
    id: "questions",
    group: "propose",
    label: "Questions sent before the Q&A deadline",
    auto: false,
  },
  { id: "pricing", group: "propose", label: "Pricing reviewed and approved", auto: false },
  {
    id: "submitted",
    group: "propose",
    label: "Proposal submitted and receipt confirmed",
    auto: false,
  },
] as const;
export type CheckId = (typeof CHECKLIST)[number]["id"];
export const CHECK_IDS = CHECKLIST.map((item) => item.id) as [CheckId, ...CheckId[]];

/** The SAM.gov notice as it was when the team started tracking it. */
export type BidNotice = {
  title: string;
  solicitation: string | null;
  agency: string;
  office: string;
  type: string;
  setAside: string | null;
  setAsideCode: string | null;
  due: string | null;
  dueAt: string | null;
  naics: string | null;
  city: string | null;
  state: string | null;
  url: string;
  contact: { name: string | null; email: string | null; phone: string | null } | null;
};

export type TrackedBid = {
  /** The SAM.gov notice id. */
  id: string;
  notice: BidNotice;
  stage: BidStage;
  /** Estimated contract value in dollars, if known. */
  value: number | null;
  /** Chance of winning, 0–100; null uses the stage's typical odds. */
  odds: number | null;
  /** Who's leading the bid. */
  owner: string;
  notes: string;
  /** Why it was won, lost or passed on. */
  outcome: string;
  checklist: Partial<Record<CheckId, boolean>>;
  /** Fit score when it was added. */
  fit: number | null;
  createdAt: string;
  updatedAt: string;
  stageChangedAt: string;
  history: { at: string; text: string }[];
};

export const MAX_HISTORY = 40;

/** The odds used for forecasting: the team's own, or the stage's typical odds. */
export const oddsOf = (bid: Pick<TrackedBid, "odds" | "stage">) =>
  bid.odds ?? stageOf(bid.stage).odds;

/** Expected value: estimated value × odds. */
export const weightedValue = (bid: Pick<TrackedBid, "odds" | "stage" | "value">) =>
  bid.value === null ? 0 : (bid.value * oddsOf(bid)) / 100;

const DAY = 86_400_000;
/** Whole days until the end of the deadline day (0 = today, negative = passed). */
export function daysLeft(due: string | null, now = Date.now()) {
  if (!due) return null;
  return Math.floor((new Date(`${due.slice(0, 10)}T23:59:59`).getTime() - now) / DAY);
}

/** Needs action before its deadline: open, not yet submitted, due within `days`. */
export const dueSoon = (bid: TrackedBid, days = 7, now = Date.now()) => {
  if (bid.stage === "submitted" || !isOpenStage(bid.stage)) return false;
  const left = daysLeft(bid.notice.due, now);
  return left !== null && left <= days;
};

export function pipelineSummary(bids: TrackedBid[], now = Date.now()) {
  const open = bids.filter((bid) => isOpenStage(bid.stage));
  const won = bids.filter((bid) => bid.stage === "won");
  const lost = bids.filter((bid) => bid.stage === "lost");
  const decided = won.length + lost.length;
  return {
    open: open.length,
    value: open.reduce((sum, bid) => sum + (bid.value ?? 0), 0),
    weighted: open.reduce((sum, bid) => sum + weightedValue(bid), 0),
    priced: open.filter((bid) => bid.value !== null).length,
    dueSoon: open.filter((bid) => dueSoon(bid, 7, now)).length,
    overdue: open.filter((bid) => {
      if (bid.stage === "submitted") return false;
      const left = daysLeft(bid.notice.due, now);
      return left !== null && left < 0;
    }).length,
    won: won.length,
    wonValue: won.reduce((sum, bid) => sum + (bid.value ?? 0), 0),
    lost: lost.length,
    winRate: decided ? won.length / decided : null,
  };
}

/** "4 of 9" checklist progress. */
export const checklistDone = (bid: Pick<TrackedBid, "checklist">) =>
  CHECKLIST.filter((item) => bid.checklist[item.id]).length;

/* ----------------------------------------------------------- Calendar -- */

const icsText = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsUtc = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
/** Folds long lines at 75 octets-ish, as the format asks. */
const fold = (line: string) => line.replace(/(.{73})(?=.)/g, "$1\r\n ");

/**
 * A calendar event for a bid's response deadline, with reminders two days and
 * two hours before. Uses the exact deadline time when SAM.gov gives one, else
 * an all-day event on the due date.
 */
export function deadlineIcs(bid: Pick<TrackedBid, "id" | "notice">, now = new Date()) {
  const { notice } = bid;
  if (!notice.due) return null;
  const exact = notice.dueAt && /T\d{2}:\d{2}/.test(notice.dueAt) ? new Date(notice.dueAt) : null;
  const timed = exact && !Number.isNaN(exact.getTime()) ? exact : null;
  const day = notice.due.replace(/-/g, "");
  const next = new Date(`${notice.due}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const description = [
    notice.solicitation ? `Solicitation ${notice.solicitation}` : "",
    `${notice.agency}${notice.office ? ` — ${notice.office}` : ""}`,
    notice.url,
  ]
    .filter(Boolean)
    .join("\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Right Angle Solutions//Command Center//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:bid-${bid.id}@rightanglesolutionsinc.com`,
    `DTSTAMP:${icsUtc(now)}`,
    ...(timed
      ? [`DTSTART:${icsUtc(timed)}`, `DTEND:${icsUtc(new Date(timed.getTime() + 30 * 60_000))}`]
      : [
          `DTSTART;VALUE=DATE:${day}`,
          `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, "")}`,
        ]),
    `SUMMARY:${icsText(`Bid due: ${notice.title}`)}`,
    `DESCRIPTION:${icsText(description)}`,
    `URL:${notice.url}`,
    ...(notice.city || notice.state
      ? [`LOCATION:${icsText([notice.city, notice.state].filter(Boolean).join(", "))}`]
      : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-P2D",
    `DESCRIPTION:${icsText(`Bid due in 2 days: ${notice.title}`)}`,
    "END:VALARM",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT2H",
    `DESCRIPTION:${icsText(`Bid due soon: ${notice.title}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
