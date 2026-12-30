/**
 * Shared model for the /admin dashboard: website form submissions, support
 * tickets, site settings and visitor analytics. Used by the server functions
 * (src/lib/admin-api.ts) and the dashboard UI (src/components/admin).
 */

import type { LeadChannel, LeadStage, StageChange } from "./leads";

/* --------------------------------------------------------- Submissions -- */

export type ContactFields = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  business: string;
  /** "City, State" of the project (added to the form later; older records lack it). */
  location?: string;
  interest: string;
  /** How soon the work is needed (optional). */
  timeline?: string;
  message: string;
};

export const SUBMISSION_STATUSES = [
  { id: "new", label: "New" },
  { id: "in_progress", label: "In progress" },
  { id: "closed", label: "Closed" },
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number]["id"];

/**
 * Labels the server adds to each submission so the team can triage at a glance.
 * Worked out from what was sent; the visitor never sees them.
 */
export const SUBMISSION_TAGS = {
  emergency: "Emergency",
  partner: "Service partner",
  government: "Government",
  repeat: "Returning contact",
} as const;
export type SubmissionTag = keyof typeof SUBMISSION_TAGS;

/** A .gov or .mil address (including country forms such as .gov.uk). */
const GOVERNMENT_EMAIL = /@[^@\s]+\.(gov|mil)(\.[a-z]{2})?$/i;

export function tagsFor(fields: ContactFields, returning: boolean): SubmissionTag[] {
  const tags: SubmissionTag[] = [];
  if (fields.timeline?.startsWith("Emergency")) tags.push("emergency");
  if (fields.interest.includes("Service Partner")) tags.push("partner");
  if (GOVERNMENT_EMAIL.test(fields.email.trim())) tags.push("government");
  if (returning) tags.push("repeat");
  return tags;
}

/**
 * How the visitor reached the form. Collected without cookies and never
 * includes an IP address: location is city-level from Netlify's edge.
 */
export type SubmissionContext = {
  /** "google.com", "Direct" or a utm_source. */
  source?: string;
  campaign?: string;
  /** First page of the visit. */
  landing?: string;
  /** Pages viewed in the visit before sending. */
  pages?: number;
  /** Seconds between first touching the form and sending it. */
  seconds?: number;
  device?: string;
  browser?: string;
  os?: string;
  city?: string;
  region?: string;
  country?: string;
  language?: string;
  viewport?: string;
};

export type Submission = {
  id: string;
  /** Sequential number shown to the visitor as their reference (W-1001…). */
  number?: number;
  createdAt: string;
  /** "contact": sent from the website's form. "manual": logged by the team (a call, a Jobber request…). */
  form: "contact" | "manual";
  fields: ContactFields;
  /** Inbox status, kept in step with `stage` (see statusForStage in ./leads). */
  status: SubmissionStatus;
  /** Where the lead stands in the sales pipeline (missing on older records: see leadStage). */
  stage?: LeadStage;
  /** When it moved into each stage, oldest first. */
  stageLog?: StageChange[];
  /** The job's value in dollars: the quote, then the contract amount once won. */
  value?: number;
  lostReason?: string;
  /** How it came in (hand-logged leads; form submissions are "form"). */
  channel?: LeadChannel;
  read: boolean;
  spam: boolean;
  /** Why the spam filter caught it (shown in the portal). */
  spamReason?: string;
  notes: string;
  page?: string;
  tags?: SubmissionTag[];
  context?: SubmissionContext;
};

export const submissionRef = (number: number) => `W-${number}`;

/* ------------------------------------------------------------- Tickets -- */

export const TICKET_CATEGORIES = [
  "Content update",
  "Bug or broken page",
  "New page or feature",
  "Photos & media",
  "SEO & search",
  "Forms & email",
  "Other",
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_PRIORITIES = [
  { id: "low", label: "Low", hint: "Whenever convenient" },
  { id: "normal", label: "Normal", hint: "Within a few business days" },
  { id: "high", label: "High", hint: "Affects customers — this week" },
  { id: "urgent", label: "Urgent", hint: "Site down or broken — ASAP" },
] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number]["id"];

export const TICKET_STATUSES = [
  { id: "open", label: "Open" },
  { id: "in_progress", label: "In progress" },
  { id: "waiting", label: "Waiting on RAS" },
  { id: "resolved", label: "Resolved" },
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number]["id"];
export const TICKET_STATUS_IDS = ["open", "in_progress", "waiting", "resolved"] as const;

/** How soon each priority should get a first response (hours). */
export const TICKET_TARGET_HOURS: Record<TicketPriority, number> = {
  urgent: 4,
  high: 24,
  normal: 72,
  low: 168,
};

/** When a ticket's response is due, or null once someone from support has replied. */
export function ticketDue(ticket: Pick<Ticket, "createdAt" | "priority" | "replies" | "status">) {
  if (ticket.status === "resolved") return null;
  if (ticket.replies.some((reply) => reply.side === "support")) return null;
  return new Date(
    new Date(ticket.createdAt).getTime() + TICKET_TARGET_HOURS[ticket.priority] * 3_600_000,
  );
}

/** "requester" = someone at RAS; "support" = the web team answering. */
export type TicketSide = "requester" | "support";

export type TicketFile = { url: string; name: string; type: string; size: number };

export type TicketReply = {
  id: string;
  at: string;
  author: string;
  email?: string;
  side?: TicketSide;
  text: string;
  files?: TicketFile[];
};

/** A record of each email sent (or attempted) for a ticket. */
export type TicketEmail = {
  at: string;
  to: string;
  subject: string;
  ok: boolean;
  error?: string;
};

export type Ticket = {
  id: string;
  number: number;
  createdAt: string;
  updatedAt: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  page: string;
  description: string;
  name: string;
  email: string;
  replies: TicketReply[];
  files?: TicketFile[];
  emails?: TicketEmail[];
};

export const ticketRef = (number: number) => `RAS-${number}`;

/* ------------------------------------------------------------ Settings -- */

export type SiteSettings = {
  /**
   * Pre-launch: show the "Suggest edits" button in the site header so anyone
   * can mark edits on the live pages. Turn off before launch.
   */
  reviewMode: boolean;
  /** Where new support tickets and RAS replies are emailed. */
  supportEmail?: string;
  announcement: {
    enabled: boolean;
    text: string;
    linkLabel: string;
    linkUrl: string;
    tone: "info" | "alert";
  };
};

export const defaultSettings: SiteSettings = {
  reviewMode: true,
  announcement: {
    enabled: false,
    text: "",
    linkLabel: "",
    linkUrl: "",
    tone: "info",
  },
};

export type StorageMode = "supabase" | "netlify-blobs" | "memory";

/* ----------------------------------------------------------- Analytics -- */

/**
 * Browsers that have opened the dashboard aren't counted in the site's
 * analytics, so the team's own visits don't inflate the numbers. "1" = not
 * counted (set on the first dashboard visit), "0" = counted on purpose.
 */
export const INTERNAL_VISITS_KEY = "ras-internal";

/** Conversion events tracked on the public site. */
export const EVENTS = {
  call_emergency: "Emergency line calls",
  call_office: "Office calls",
  request_service: "Request Service opens",
  form_submit: "Form submissions",
  job_apply: "Job applications",
  email: "Email clicks",
  directions: "Map & directions clicks",
  careers: "Indeed clicks",
} as const;
export type EventName = keyof typeof EVENTS;

/**
 * What counts as a lead: someone actually reached RAS. A call or email tap, a
 * contact form, or a service request sent through Jobber or its backup form.
 * Opening the Request Service form, map clicks and hiring actions are tracked
 * too, but they show interest, not a lead.
 */
export const LEAD_EVENTS = [
  "call_emergency",
  "call_office",
  "email",
  "form_submit",
  "request_sent",
  "request_backup",
] as const;

/** Other things visitors do — tracked, but not counted as conversions. */
export const INTERACTIONS = {
  request_loaded: "Request form loaded",
  request_sent: "Service requests sent",
  request_backup: "Requests sent with the backup form (Jobber was slow or blocked)",
  request_abandoned: "Request form closed without sending",
  request_failed: "Request form failed to load",
  request_new_tab: "Request Service opened in a new tab",
  form_start: "Contact form started",
  apply_start: "Job application started",
  search: "Site searches",
  accessibility: "Accessibility panel opens",
  download: "File downloads",
  outbound: "Outbound link clicks",
  not_found: "Missing pages (404) visited",
} as const;
export type InteractionName = keyof typeof INTERACTIONS;
export type TrackedName = EventName | InteractionName;
export const TRACKED: Record<TrackedName, string> = { ...EVENTS, ...INTERACTIONS };

/** One day of aggregated, anonymous traffic (no cookies, no IP addresses stored). */
export type DayStats = {
  date: string;
  views: number;
  /** Salted, daily-rotating hashes — a count of distinct visitors, not identities. */
  visitors: string[];
  pages: Record<string, number>;
  referrers: Record<string, number>;
  devices: Record<string, number>;
  browsers: Record<string, number>;
  countries: Record<string, number>;
  events: Record<string, number>;
  /** Page views by hour of day (Pacific time). */
  hours: number[];
  /** Latest page views, for the live feed. */
  recent: {
    t: string;
    path: string;
    device: string;
    country: string;
    place?: string;
    /** Organization behind the visit (IPinfo), when known. */
    org?: string;
  }[];
  /** Every phone, email and directions click, newest first (no IP or identity). */
  contacts?: ContactClick[];

  /* Added later — absent on older days. */
  /** Visits started (the first page view of a visit). */
  sessions?: number;
  /** First page of each visit. */
  entries?: Record<string, number>;
  /** Page a visit ended on (tab closed or hidden). */
  exits?: Record<string, number>;
  /** Page views by US state / region, e.g. "US-CA". */
  regions?: Record<string, number>;
  /** Page views by city, e.g. "Anaheim, CA". */
  cities?: Record<string, number>;
  /** Visits by organization (needs IPINFO_TOKEN; consumer ISPs are left out). */
  orgs?: Record<string, number>;
  /** Visits by utm_campaign. */
  campaigns?: Record<string, number>;
  /** Per page: views measured, total seconds and total max-scroll %. */
  engagement?: Record<string, { n: number; seconds: number; scroll: number }>;
  /** How far down pages people got: [<25%, 25–49%, 50–74%, 75–100%]. */
  depth?: number[];
  /** What people typed into the site search. */
  searches?: Record<string, number>;
  /** Files downloaded (e.g. the capability statement PDF). */
  downloads?: Record<string, number>;
  /** Other websites people left for, by host. */
  outbound?: Record<string, number>;
  /** Missing pages people hit (404). */
  missing?: Record<string, number>;
  /** Every Request Service open and send, newest first (no IP or identity). */
  requests?: ContactClick[];
};

/**
 * One click on a phone number, email address or map link. Location is
 * city-level from the visitor's network; the visitor id is a salted hash that
 * rotates daily, so a visitor can't be followed across days.
 */
export type ContactClick = {
  t: string;
  kind: "call" | "email" | "map" | "request";
  event: string;
  /** "+18552180440", an email address, "map", or "jobber". */
  target: string;
  /** "24/7 Emergency", "Office", or the address. */
  line: string;
  path: string;
  title: string;
  /** Where on the page: "Header · Emergency bar", "Footer · Contact"… */
  placement: string;
  /** The nearest heading or section label. */
  section: string;
  /** The link's own text. */
  label: string;
  device: string;
  browser: string;
  os: string;
  country: string;
  region: string;
  city: string;
  viewport: string;
  /** How far down the page (0–100). */
  scroll: number;
  /** Seconds on the page before the click. */
  seconds: number;
  /** Pages viewed in this visit so far. */
  pages: number;
  /** First page of the visit. */
  landing: string;
  /** Referrer host or utm source for the visit. */
  source: string;
  campaign: string;
  language: string;
  input: "touch" | "mouse";
  /** Pacific-time hour, 0–23. */
  hour: number;
  visitor: string;
};

export const MAX_CONTACTS_PER_DAY = 400;
export const MAX_REQUESTS_PER_DAY = 400;

/**
 * Keys that reach JavaScript's built-in object machinery instead of a plain
 * entry ("__proto__" rewires an object's prototype). Visitors control many
 * tally keys (paths, search terms, referrer hosts), so these are never used.
 */
export const unsafeKey = (key: string) =>
  key === "__proto__" || key === "constructor" || key === "prototype";

/**
 * The page a visit is counted under: one of this site's own paths, without
 * query or hash. Anything else (a full web address, "__proto__") would show
 * up as a link in the dashboard or reach the built-in object machinery when
 * used as a tally key, so it isn't counted (null). Admin pages aren't either.
 */
export function trackedPath(raw: string) {
  const path = (raw.split(/[?#]/)[0] || "/").slice(0, 200);
  if (!/^\/(?!\/)\S*$/.test(path) || path === "/admin" || path.startsWith("/admin/")) return null;
  return path;
}

/** Tally helpers for the optional maps above. */
export const bump = (map: Record<string, number>, key: string, by = 1) => {
  if (unsafeKey(key)) return;
  map[key] = (Object.hasOwn(map, key) ? (map[key] ?? 0) : 0) + by;
};

export const emptyDay = (date: string): DayStats => ({
  date,
  views: 0,
  visitors: [],
  pages: {},
  referrers: {},
  devices: {},
  browsers: {},
  countries: {},
  events: {},
  hours: Array.from({ length: 24 }, () => 0),
  recent: [],
});

/* -------------------------------------------------------------- Helpers -- */

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/**
 * One CSV cell. Text that a spreadsheet would run as a formula (=, +, -, @,
 * tab, return) is prefixed with an apostrophe, so a malicious form entry can't
 * execute when the export is opened in Excel or Google Sheets.
 */
/** Starts like a spreadsheet formula (leading spaces are skipped by Excel). */
export const FORMULA = /^\s*[=+\-@]|^[\t\r]/;

export const csvEscape = (value: unknown) => {
  let text = String(value ?? "");
  if (typeof value === "string" && FORMULA.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** "YYYY-MM-DD" in Pacific time — RAS is headquartered in Anaheim. */
export const pacificDate = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

export const pacificHour = (date = new Date()) =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      hour: "numeric",
      hourCycle: "h23",
    }).format(date),
  );
