/**
 * Server functions behind /admin, the contact form and site analytics.
 *
 * Records are stored through ./store (Netlify Blobs, memory fallback).
 *
 * Server-only modules are imported dynamically inside handlers so nothing
 * server-side reaches the browser bundle.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  SUBMISSION_TAGS,
  TRACKED,
  bump,
  MAX_REQUESTS_PER_DAY,
  submissionRef,
  tagsFor,
  defaultSettings,
  MAX_CONTACTS_PER_DAY,
  emptyDay,
  pacificDate,
  pacificHour,
  uid,
  type ContactClick,
  type DayStats,
  type SiteSettings,
  type StorageMode,
  type Submission,
  type SubmissionContext,
} from "@/data/admin";
import { demoDay, demoSubmissions, isDemoId } from "@/data/demo";
import { cleanLine, cleanText, guardSubmission, visibleError } from "./form-security";
import { ipinfoEnabled, lookupIp } from "./ipinfo";
import { all, blobsKV, getMany, kv, resetStorage, sha, storageStatus } from "./store";

/* ------------------------------------------------------------ Storage -- */

export async function readSettings(): Promise<SiteSettings> {
  const stored = await (await kv()).get<Partial<SiteSettings>>("settings");
  return {
    demo: stored?.demo ?? defaultSettings.demo,
    reviewMode: stored?.reviewMode ?? defaultSettings.reviewMode,
    ...(stored?.supportEmail ? { supportEmail: stored.supportEmail } : {}),
    announcement: { ...defaultSettings.announcement, ...stored?.announcement },
  };
}

/** Writes the sample requests once (ids start with "demo-"). */
async function seedDemo() {
  const store = await kv();
  if (await store.get<boolean>("demo-seeded")) return;
  const now = Date.now();
  await Promise.all([
    ...demoSubmissions(now).map((item) => store.set(`submissions/${item.id}`, item)),
  ]);
  await store.set("demo-seeded", true);
}

async function removeDemo() {
  const store = await kv();
  const keys = await store.keys("submissions/");
  await Promise.all(
    keys.filter((key) => isDemoId(key.split("/").pop() ?? "")).map((key) => store.remove(key)),
  );
}

const text = (max = 5000) => z.string().max(max).default("");

/* -------------------------------------------------------- Dashboard -- */

export const getAdminData = createServerFn({ method: "GET" }).handler(async () => {
  const store = await kv();
  if ((await readSettings()).demo) await seedDemo();
  const [submissions, settings] = await Promise.all([
    all<Submission>("submissions/"),
    readSettings(),
  ]);
  submissions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // Records saved before statuses existed.
  for (const item of submissions) {
    item.status ??= "new";
    item.notes ??= "";
  }
  return { submissions, settings, storage: store.mode };
});

/* -------------------------------------------------------- Submissions -- */

export const updateSubmission = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(["new", "in_progress", "closed"]).optional(),
      read: z.boolean().optional(),
      spam: z.boolean().optional(),
      notes: z.string().max(5000).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const current = await store.get<Submission>(`submissions/${data.id}`);
    if (!current) throw new Error("Submission not found");
    const { id: _id, ...patch } = data;
    const next = {
      ...current,
      ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)),
    } as Submission;
    await store.set(`submissions/${data.id}`, next);
    return next;
  });

export const deleteSubmission = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    await (await kv()).remove(`submissions/${data.id}`);
    return { ok: true };
  });

/* ------------------------------------------------------------ Settings -- */

export const saveSettings = createServerFn({ method: "POST" })
  .validator(
    z.object({
      demo: z.boolean().optional(),
      announcement: z.object({
        enabled: z.boolean(),
        text: text(240),
        linkLabel: text(60),
        linkUrl: text(300),
        tone: z.enum(["info", "alert"]),
      }),
    }),
  )
  .handler(async ({ data }) => {
    // The sample-data and review-mode flags have their own switches.
    const current = await readSettings();
    const next: SiteSettings = {
      ...data,
      demo: current.demo,
      reviewMode: current.reviewMode,
      ...(current.supportEmail ? { supportEmail: current.supportEmail } : {}),
    };
    await (await kv()).set("settings", next);
    return next;
  });

/** The public part of the settings, read by the site header. */
export const getPublicSettings = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const settings = await readSettings();
    return { announcement: settings.announcement, reviewMode: settings.reviewMode };
  } catch {
    return { announcement: defaultSettings.announcement, reviewMode: false };
  }
});

/** Shows or hides the "Suggest edits" button on the public site (pre-launch review). */
export const setReviewMode = createServerFn({ method: "POST" })
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data }) => {
    const store = await kv();
    const settings = await readSettings();
    await store.set("settings", { ...settings, reviewMode: data.enabled });
    return { reviewMode: data.enabled };
  });

/* ----------------------------------------------------------- Database -- */

/** Which storage the site is using, and what (if anything) Supabase needs. */
export const getDatabaseStatus = createServerFn({ method: "GET" }).handler(async () => {
  resetStorage(); // re-check, so a key or schema added since shows up right away
  const status = await storageStatus();
  let blobsRecords = 0;
  if (status.mode === "supabase") {
    const blobs = await blobsKV().catch(() => null);
    if (blobs) blobsRecords = (await blobs.keys("").catch(() => [])).length;
  }
  const { supabaseEnv } = await import("./supabase-store");
  const env = supabaseEnv();
  return {
    ...status,
    blobsRecords,
    env: {
      found: env.found,
      url: Boolean(env.url),
      secret: Boolean(env.secretKey),
      publishable: Boolean(env.publishableKey),
    },
  };
});

/**
 * One-time move: copies every record and file from the Netlify Blobs store
 * into Supabase (existing Supabase rows with the same key are overwritten).
 */
export const copyBlobsToDatabase = createServerFn({ method: "POST" }).handler(async () => {
  const target = await kv();
  if (target.mode !== "supabase") throw new Error("Supabase isn't connected yet.");
  const source = await blobsKV();
  if (!source) throw new Error("There's no Netlify Blobs store to copy from here.");
  const keys = await source.keys("");
  const FILES = ["review/shots/", "blog/media/", "resumes/", "support/files/"];
  let records = 0;
  let files = 0;
  const failed: string[] = [];
  for (const key of keys) {
    try {
      if (FILES.some((prefix) => key.startsWith(prefix))) {
        const file = await source.getFile(key);
        if (file) {
          await target.setFile(key, file.data, file.meta);
          files++;
        }
      } else {
        const value = await source.get(key);
        if (value !== null) {
          await target.set(key, value);
          records++;
        }
      }
    } catch (error) {
      console.warn("[database] couldn't copy", key, error);
      failed.push(key);
    }
  }
  return { records, files, failed };
});

/** Turns the sample data on (re-seeding it) or off (deleting every sample record). */
export const setDemoMode = createServerFn({ method: "POST" })
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data }) => {
    const store = await kv();
    const settings = await readSettings();
    if (data.enabled) {
      await store.remove("demo-seeded");
      await store.set("settings", { ...settings, demo: true });
      await seedDemo();
    } else {
      await removeDemo();
      await store.set("settings", { ...settings, demo: false });
    }
    return { demo: data.enabled };
  });

/* ---------------------------------------------------- Website contact -- */

/** What a sender last sent, to recognise returning contacts and double sends. */
type Sender = { count: number; lastAt: string; digest: string; number: number };

/** Sends of the same message within this window are treated as one. */
const DUPLICATE_WINDOW_MS = 10 * 60_000;

/**
 * Device and city-level location of a request (never the IP). Takes a header
 * reader so it stays a plain function: handlers pass getRequestHeader, which
 * they import themselves (server-only modules must stay inside handlers).
 */
export function describeRequest(header: (name: string) => string | undefined) {
  const ua = header("user-agent") ?? "";
  const geo = geoOf(header);
  return {
    device: deviceOf(ua),
    browser: browserOf(ua),
    os: osOf(ua),
    city: geo.city,
    region: geo.region,
    country: geo.country === "Unknown" ? "" : geo.country,
  };
}

/** The current request's details, for use inside a server-function handler. */
const currentRequest = async () => {
  try {
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    return describeRequest((name) => getRequestHeader(name) ?? undefined);
  } catch {
    return {};
  }
};

const links = (value: string) => (value.match(/https?:\/\/|www\./gi) ?? []).length;

export const submitContactForm = createServerFn({ method: "POST" })
  .validator(
    z.object({
      firstName: z.string().trim().min(1).max(100),
      lastName: z.string().trim().min(1).max(100),
      email: z.string().trim().email().max(200),
      phone: z.string().trim().max(60).default(""),
      business: z.string().trim().max(200).default(""),
      location: z.string().trim().max(200).default(""),
      interest: z.string().trim().max(400).default(""),
      timeline: z.string().trim().max(60).default(""),
      message: z.string().trim().max(8000).default(""),
      page: z.string().max(300).default("/contact"),
      /** Honeypot: real visitors never fill it in. */
      website: z.string().max(300).default(""),
      /** How the visitor got here (collected in the browser, no cookies). */
      context: z
        .object({
          source: z.string().max(120).optional(),
          campaign: z.string().max(120).optional(),
          landing: z.string().max(200).optional(),
          pages: z.number().int().min(0).max(1000).optional(),
          seconds: z.number().int().min(0).max(86_400).optional(),
          language: z.string().max(20).optional(),
          viewport: z.string().max(20).optional(),
        })
        .optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { website, page, context = {}, ...raw } = data;
    const store = await kv();

    const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
    const blocked = await guardSubmission({
      store,
      header: (name) => getRequestHeader(name) ?? undefined,
      ip: getRequestIP({ xForwardedFor: true }) ?? "",
      form: "contact",
      limit: 8,
    });
    if (blocked) throw visibleError(blocked);

    // Invisible and control characters removed from every field.
    const fields = {
      ...raw,
      firstName: cleanLine(raw.firstName, 100),
      lastName: cleanLine(raw.lastName, 100),
      email: cleanLine(raw.email, 200).toLowerCase(),
      phone: cleanLine(raw.phone, 60),
      business: cleanLine(raw.business, 200),
      location: cleanLine(raw.location, 200),
      interest: cleanLine(raw.interest, 400),
      timeline: cleanLine(raw.timeline, 60),
      message: cleanText(raw.message, 8000),
    };
    // Every field is required (checked again here—the browser can't be trusted).
    const phoneDigits = fields.phone.replace(/\D/g, "").length;
    if (
      !fields.firstName ||
      !fields.lastName ||
      !fields.business ||
      fields.location.length < 2 ||
      !fields.interest ||
      !fields.timeline ||
      fields.message.length < 20 ||
      phoneDigits < (fields.phone.startsWith("+") ? 8 : 10)
    )
      throw visibleError("Please complete every field so we can understand your request.");

    // Spam is kept (marked, never shown as new) so nothing real is ever lost.
    const spamReason = website
      ? "A hidden field only bots fill in was completed"
      : context.seconds !== undefined && context.seconds < 3
        ? "Sent within 3 seconds of opening the form"
        : links(`${fields.message} ${fields.business}`) > 2
          ? "Message contains several links"
          : "";
    const spam = spamReason.length > 0;

    const senderKey = `senders/${await sha(fields.email.toLowerCase())}`;
    const sender = await store.get<Sender>(senderKey);
    const digest = await sha(JSON.stringify([fields.interest, fields.timeline, fields.message]));

    // A double tap or a resend of the same message: answer with the original reference.
    if (
      sender &&
      sender.digest === digest &&
      Date.now() - Date.parse(sender.lastAt) < DUPLICATE_WINDOW_MS
    ) {
      return { ok: true, reference: submissionRef(sender.number), notify: false };
    }

    const number = ((await store.get<number>("submissions-counter")) ?? 1000) + 1;
    await store.set("submissions-counter", number);
    const createdAt = new Date().toISOString();

    const submission: Submission = {
      id: uid(),
      number,
      createdAt,
      form: "contact",
      fields,
      status: "new",
      read: false,
      spam,
      ...(spam ? { spamReason } : {}),
      notes: "",
      page,
      tags: tagsFor(fields, (sender?.count ?? 0) > 0),
      // Empty and missing details are left out rather than stored blank.
      context: Object.fromEntries(
        Object.entries({ ...context, ...(await currentRequest()) }).filter(
          ([, value]) => value !== undefined && value !== "",
        ),
      ) as SubmissionContext,
    };
    await store.set(`submissions/${submission.id}`, submission);
    if (!spam) {
      await store.set(senderKey, {
        count: (sender?.count ?? 0) + 1,
        lastAt: createdAt,
        digest,
        number,
      } satisfies Sender);
      await recordEvent("form_submit");
    }
    return {
      ok: true,
      reference: submissionRef(number),
      tags: (submission.tags ?? []).map((tag) => SUBMISSION_TAGS[tag]),
      notify: !spam,
    };
  });

/* ----------------------------------------------------------- Analytics -- */

const BOT =
  /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|axios|fetch|monitor|uptime/i;

const deviceOf = (ua: string) =>
  /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|Android|iPhone/i.test(ua) ? "Mobile" : "Desktop";
const browserOf = (ua: string) =>
  /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Other";

const osOf = (ua: string) =>
  /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /CrOS/.test(ua)
        ? "ChromeOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Mac OS X|Macintosh/.test(ua)
            ? "macOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Other";

type Geo = { country: string; region: string; city: string };

/** City-level location from Netlify's edge (never the IP address itself). */
function geoOf(header: (name: string) => string | undefined): Geo {
  const fallback = (header("x-country") ?? "").toUpperCase() || "Unknown";
  const raw = header("x-nf-geo");
  if (!raw) return { country: fallback, region: "", city: "" };
  try {
    const json = JSON.parse(
      typeof atob === "function" ? atob(raw) : Buffer.from(raw, "base64").toString("utf8"),
    ) as {
      city?: string;
      country?: { code?: string };
      subdivision?: { code?: string; name?: string };
    };
    return {
      country: (json.country?.code ?? fallback).toUpperCase(),
      region: json.subdivision?.code ?? json.subdivision?.name ?? "",
      city: json.city ?? "",
    };
  } catch {
    return { country: fallback, region: "", city: "" };
  }
}

async function dayKey(date: string) {
  return `analytics/days/${date}`;
}

async function updateDay(mutate: (day: DayStats) => void) {
  const store = await kv();
  const date = pacificDate();
  const key = await dayKey(date);
  const day = (await store.get<DayStats>(key)) ?? emptyDay(date);
  mutate(day);
  await store.set(key, day);
}

export async function recordEvent(name: string, contact?: ContactClick) {
  await updateDay((day) => {
    day.events[name] = (day.events[name] ?? 0) + 1;
    if (contact) day.contacts = [contact, ...(day.contacts ?? [])].slice(0, MAX_CONTACTS_PER_DAY);
  });
}

async function visitorId(ip: string, ua: string, date: string) {
  const { createHash } = await import("node:crypto");
  return createHash("sha256")
    .update(`${await salt()}|${date}|${ip}|${ua}`)
    .digest("hex")
    .slice(0, 16);
}

const detailSchema = z.object({
  kind: z.enum(["call", "email", "map", "request"]),
  target: z.string().max(120),
  line: z.string().max(120),
  title: z.string().max(160).default(""),
  placement: z.string().max(110).default(""),
  section: z.string().max(110).default(""),
  label: z.string().max(130).default(""),
  viewport: z.string().max(20).default(""),
  scroll: z.number().int().min(0).max(100).default(0),
  seconds: z.number().int().min(0).max(86_400).default(0),
  pages: z.number().int().min(0).max(1000).default(0),
  landing: z.string().max(200).default(""),
  visitSource: z.string().max(120).default(""),
  campaign: z.string().max(120).default(""),
  language: z.string().max(20).default(""),
  input: z.enum(["touch", "mouse"]).default("mouse"),
});

async function salt() {
  const store = await kv();
  let value = await store.get<string>("analytics/salt");
  if (!value) {
    value = crypto.randomUUID();
    await store.set("analytics/salt", value);
  }
  return value;
}

/** Events the browser may report (conversions recorded on the server are excluded). */
const CLIENT_EVENTS = new Set<string>(
  Object.keys(TRACKED).filter((name) => name !== "form_submit" && name !== "job_apply"),
);

/** "Anaheim, CA" / "London, GB" — city-level only. */
const placeOf = (geo: Geo) =>
  geo.city
    ? `${geo.city}${geo.region ? `, ${geo.region}` : ""}${geo.country !== "US" && geo.country !== "Unknown" ? `, ${geo.country}` : ""}`
    : "";

const cleanValue = (value: string, max = 80) => value.replace(/\s+/g, " ").trim().slice(0, max);

export const track = createServerFn({ method: "POST" })
  .validator(
    z.object({
      kind: z.enum(["view", "event", "engage"]),
      path: z.string().max(300),
      referrer: z.string().max(500).default(""),
      source: z.string().max(100).default(""),
      event: z.string().max(40).optional(),
      detail: detailSchema.optional(),
      /** First page of a visit. */
      entry: z.boolean().optional(),
      campaign: z.string().max(120).optional(),
      /** A search query, file name or outbound host (depends on the event). */
      value: z.string().max(200).optional(),
      /** Engagement: seconds on the page and how far down it they got (0–100). */
      seconds: z.number().int().min(0).max(86_400).optional(),
      scroll: z.number().int().min(0).max(100).optional(),
      /** Engagement: the visit ended on this page. */
      exit: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    try {
      const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
      const ua = getRequestHeader("user-agent") ?? "";
      if (!ua || BOT.test(ua)) return { ok: true };
      const path = (data.path.split(/[?#]/)[0] || "/").slice(0, 200);
      if (path.startsWith("/admin")) return { ok: true };

      const ip =
        getRequestHeader("x-nf-client-connection-ip") ??
        getRequestIP({ xForwardedFor: true }) ??
        "";
      const geo = geoOf((name) => getRequestHeader(name) ?? undefined);
      const date = pacificDate();

      if (data.kind === "engage") {
        // Time is capped at 30 minutes so a forgotten tab doesn't skew averages.
        const seconds = Math.min(data.seconds ?? 0, 1800);
        const scroll = data.scroll ?? 0;
        await updateDay((day) => {
          const engagement = (day.engagement ??= {});
          const row = (engagement[path] ??= { n: 0, seconds: 0, scroll: 0 });
          row.n += 1;
          row.seconds += seconds;
          row.scroll += scroll;
          const depth = (day.depth ??= [0, 0, 0, 0]);
          depth[Math.min(3, Math.floor(scroll / 25))]! += 1;
          if (data.exit) bump((day.exits ??= {}), path);
        });
        return { ok: true };
      }

      if (data.kind === "event") {
        if (!data.event || !CLIENT_EVENTS.has(data.event)) return { ok: true };
        const event = data.event;
        const value = cleanValue(data.value ?? "");
        const detail = data.detail;
        const click: ContactClick | undefined = detail
          ? {
              t: new Date().toISOString(),
              kind: detail.kind,
              event,
              target: detail.target,
              line: detail.line,
              path,
              title: detail.title,
              placement: detail.placement,
              section: detail.section,
              label: detail.label,
              device: deviceOf(ua),
              browser: browserOf(ua),
              os: osOf(ua),
              country: geo.country,
              region: geo.region,
              city: geo.city,
              viewport: detail.viewport,
              scroll: detail.scroll,
              seconds: detail.seconds,
              pages: detail.pages,
              landing: detail.landing,
              source: detail.visitSource,
              campaign: detail.campaign,
              language: detail.language,
              input: detail.input,
              hour: pacificHour(),
              visitor: await visitorId(ip, ua, date),
            }
          : undefined;
        await updateDay((day) => {
          bump(day.events, event);
          if (click?.kind === "request")
            day.requests = [click, ...(day.requests ?? [])].slice(0, MAX_REQUESTS_PER_DAY);
          else if (click)
            day.contacts = [click, ...(day.contacts ?? [])].slice(0, MAX_CONTACTS_PER_DAY);
          if (!value) return;
          if (event === "search") bump((day.searches ??= {}), value.toLowerCase());
          else if (event === "download") bump((day.downloads ??= {}), value);
          else if (event === "outbound") bump((day.outbound ??= {}), value.toLowerCase());
          else if (event === "not_found") bump((day.missing ??= {}), value);
        });
        return { ok: true };
      }

      // First page of a visit: ask IPinfo (when configured) for the
      // organization, and for the location if Netlify's edge didn't supply it.
      let where = geo;
      let org = "";
      if (data.entry && ipinfoEnabled()) {
        const details = await lookupIp(ip);
        if (details) {
          org = details.org;
          if (geo.country === "Unknown" || !geo.city)
            where = {
              country: details.country || geo.country,
              region: geo.region || details.region,
              city: geo.city || details.city,
            };
        }
      }
      const country = where.country;
      const host = getRequestHeader("host") ?? "";
      const visitor = await visitorId(ip, ua, date);

      let referrer = data.source ? `utm: ${data.source}` : "Direct";
      if (!data.source && data.referrer) {
        try {
          const refHost = new URL(data.referrer).hostname.replace(/^www\./, "");
          if (refHost && refHost !== host.replace(/^www\./, "").split(":")[0]) referrer = refHost;
        } catch {
          /* malformed referrer — count as direct */
        }
      }
      const device = deviceOf(ua);
      const place = placeOf(where);

      await updateDay((day) => {
        day.views += 1;
        if (!day.visitors.includes(visitor)) day.visitors.push(visitor);
        bump(day.pages, path);
        // The referrer only means something on the first page of a visit.
        if (data.entry) {
          day.sessions = (day.sessions ?? 0) + 1;
          bump((day.entries ??= {}), path);
          bump(day.referrers, referrer);
          if (data.campaign) bump((day.campaigns ??= {}), cleanValue(data.campaign, 60));
        }
        bump(day.devices, device);
        bump(day.browsers, browserOf(ua));
        bump(day.countries, country);
        if (where.region) bump((day.regions ??= {}), `${country}-${where.region}`);
        if (org) bump((day.orgs ??= {}), org);
        if (place) bump((day.cities ??= {}), place);
        const hour = pacificHour();
        day.hours[hour] = (day.hours[hour] ?? 0) + 1;
        day.recent = [
          {
            t: new Date().toISOString(),
            path,
            device,
            country,
            ...(place ? { place } : {}),
            ...(org ? { org } : {}),
          },
          ...day.recent,
        ].slice(0, 60);
      });
    } catch (error) {
      console.warn("[analytics] track failed", error);
    }
    return { ok: true };
  });

export type DaySummary = Omit<DayStats, "visitors"> & { visitorCount: number };

function mergeEngagement(
  a: NonNullable<DayStats["engagement"]>,
  b: NonNullable<DayStats["engagement"]>,
) {
  const out = { ...a };
  for (const [path, row] of Object.entries(b)) {
    const current = out[path] ?? { n: 0, seconds: 0, scroll: 0 };
    out[path] = {
      n: current.n + row.n,
      seconds: current.seconds + row.seconds,
      scroll: current.scroll + row.scroll,
    };
  }
  return out;
}

export const getAnalytics = createServerFn({ method: "GET" })
  .validator(
    z.object({
      days: z.number().int().min(1).max(365),
      /** Real traffic only, even while demo mode is on (the SEO dashboard). */
      real: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const dates = Array.from({ length: data.days * 2 }, (_, index) =>
      pacificDate(new Date(Date.now() - index * 86_400_000)),
    ).reverse();
    const found = await getMany<DayStats>(dates.map((date) => `analytics/days/${date}`));
    const rows = dates.map((date) => found.get(`analytics/days/${date}`) ?? emptyDay(date));
    const demo = !data.real && (await readSettings()).demo;
    const add = (a: Record<string, number>, b: Record<string, number>) => {
      const out = { ...a };
      for (const [key, value] of Object.entries(b)) out[key] = (out[key] ?? 0) + value;
      return out;
    };
    const summarize = (day: DayStats): DaySummary => {
      const { visitors, ...rest } = day;
      if (!demo) return { ...rest, visitorCount: visitors.length };
      // Sample traffic is layered on top of real traffic while demo mode is on.
      const sample = demoDay(day.date);
      return {
        ...rest,
        views: rest.views + sample.day.views,
        pages: add(rest.pages, sample.day.pages),
        referrers: add(rest.referrers, sample.day.referrers),
        devices: add(rest.devices, sample.day.devices),
        browsers: add(rest.browsers, sample.day.browsers),
        countries: add(rest.countries, sample.day.countries),
        events: add(rest.events, sample.day.events),
        contacts: [...(rest.contacts ?? []), ...(sample.day.contacts ?? [])].sort((a, b) =>
          b.t.localeCompare(a.t),
        ),
        requests: [...(rest.requests ?? []), ...(sample.day.requests ?? [])].sort((a, b) =>
          b.t.localeCompare(a.t),
        ),
        sessions: (rest.sessions ?? 0) + (sample.day.sessions ?? 0),
        entries: add(rest.entries ?? {}, sample.day.entries ?? {}),
        exits: add(rest.exits ?? {}, sample.day.exits ?? {}),
        regions: add(rest.regions ?? {}, sample.day.regions ?? {}),
        cities: add(rest.cities ?? {}, sample.day.cities ?? {}),
        orgs: add(rest.orgs ?? {}, sample.day.orgs ?? {}),
        campaigns: add(rest.campaigns ?? {}, sample.day.campaigns ?? {}),
        searches: add(rest.searches ?? {}, sample.day.searches ?? {}),
        downloads: add(rest.downloads ?? {}, sample.day.downloads ?? {}),
        outbound: add(rest.outbound ?? {}, sample.day.outbound ?? {}),
        missing: rest.missing ?? {},
        engagement: mergeEngagement(rest.engagement ?? {}, sample.day.engagement ?? {}),
        depth: [0, 1, 2, 3].map((i) => (rest.depth?.[i] ?? 0) + (sample.day.depth?.[i] ?? 0)),
        hours: rest.hours.map((value, hour) => value + (sample.day.hours[hour] ?? 0)),
        recent: [...rest.recent, ...sample.day.recent]
          .sort((a, b) => b.t.localeCompare(a.t))
          .slice(0, 60),
        visitorCount: visitors.length + sample.visitorCount,
      };
    };
    return {
      current: rows.slice(data.days).map(summarize),
      previous: rows.slice(0, data.days).map(summarize),
      storage: store.mode,
    };
  });
