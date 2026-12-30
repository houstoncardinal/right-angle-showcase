/**
 * Google PageSpeed Insights for /admin › Website & SEO.
 *
 * Runs Lighthouse on Google's servers against a live page and returns the
 * Performance, SEO, Accessibility and Best-practices scores, the lab
 * Core Web Vitals, and (when the page has enough Chrome visitors) the
 * real-visitor field data Google uses for rankings (CrUX).
 *
 * Called from the browser because a run takes 15–40 seconds, longer than a
 * server function may wait. Needs a free API key in VITE_PAGESPEED_API_KEY;
 * restrict it to this site's addresses and the PageSpeed Insights API in
 * Google Cloud, since it ships to the browser.
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { getSpeedResults, saveSpeedResults } from "@/lib/admin-api";

export const PAGESPEED_KEY = (import.meta.env.VITE_PAGESPEED_API_KEY ?? "").trim();

export type Strategy = "mobile" | "desktop";
export type Rating = "good" | "average" | "poor";

export type Vital = {
  id: "lcp" | "inp" | "cls" | "fcp" | "tbt" | "si" | "ttfb";
  label: string;
  value: number;
  display: string;
  rating: Rating;
};

export type SpeedResult = {
  url: string;
  strategy: Strategy;
  at: string;
  scores: { performance: number; seo: number; accessibility: number; bestPractices: number };
  /** Simulated load in Google's lab. */
  lab: Vital[];
  /** Real Chrome visitors over the last 28 days (this page, else the whole site). */
  field: { scope: "page" | "site"; overall: Rating | null; vitals: Vital[] } | null;
  /** The biggest fixes Lighthouse found, largest savings first. */
  fixes: { id: string; title: string; display: string; savingsMs: number }[];
  screenshot: string;
};

/** Google's published thresholds (web.dev/vitals). */
const THRESHOLDS: Record<Vital["id"], [number, number]> = {
  lcp: [2500, 4000],
  inp: [200, 500],
  cls: [0.1, 0.25],
  fcp: [1800, 3000],
  tbt: [200, 600],
  si: [3400, 5800],
  ttfb: [800, 1800],
};
const LABELS: Record<Vital["id"], string> = {
  lcp: "Largest content shows",
  inp: "Responds to taps",
  cls: "Layout stays put",
  fcp: "First content shows",
  tbt: "Blocked by scripts",
  si: "Visibly loaded",
  ttfb: "Server responds",
};

const rate = (id: Vital["id"], value: number): Rating => {
  const [good, poor] = THRESHOLDS[id];
  return value <= good ? "good" : value <= poor ? "average" : "poor";
};
const show = (id: Vital["id"], value: number) =>
  id === "cls"
    ? value.toFixed(2)
    : value >= 1000
      ? `${(value / 1000).toFixed(1)} s`
      : `${Math.round(value)} ms`;
const vital = (id: Vital["id"], value: number): Vital => ({
  id,
  label: LABELS[id],
  value,
  display: show(id, value),
  rating: rate(id, value),
});

type Audit = {
  score?: number | null;
  title?: string;
  displayValue?: string;
  numericValue?: number;
  metricSavings?: Record<string, number>;
  details?: { type?: string; overallSavingsMs?: number; data?: string };
};
type FieldMetric = { percentile?: number; category?: string };
type Experience = { metrics?: Record<string, FieldMetric>; overall_category?: string };

const fieldRating = (category?: string): Rating | null =>
  category === "FAST"
    ? "good"
    : category === "AVERAGE"
      ? "average"
      : category === "SLOW"
        ? "poor"
        : null;

function readField(experience: Experience | undefined) {
  const metrics = experience?.metrics;
  if (!metrics || !Object.keys(metrics).length) return null;
  const vitals: Vital[] = [];
  const add = (id: Vital["id"], key: string, scale = 1) => {
    const metric = metrics[key];
    if (metric?.percentile === undefined) return;
    vitals.push(vital(id, metric.percentile / scale));
  };
  add("lcp", "LARGEST_CONTENTFUL_PAINT_MS");
  add("inp", "INTERACTION_TO_NEXT_PAINT");
  add("cls", "CUMULATIVE_LAYOUT_SHIFT_SCORE", 100);
  add("fcp", "FIRST_CONTENTFUL_PAINT_MS");
  add("ttfb", "EXPERIMENTAL_TIME_TO_FIRST_BYTE");
  return vitals.length ? { overall: fieldRating(experience?.overall_category), vitals } : null;
}

export class SpeedError extends Error {
  constructor(
    message: string,
    readonly kind: "quota" | "key" | "unreachable" | "failed",
  ) {
    super(message);
  }
}

export async function runPageSpeed(url: string, strategy: Strategy): Promise<SpeedResult> {
  const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  api.searchParams.set("url", url);
  api.searchParams.set("strategy", strategy);
  for (const category of ["performance", "seo", "accessibility", "best-practices"])
    api.searchParams.append("category", category);
  if (PAGESPEED_KEY) api.searchParams.set("key", PAGESPEED_KEY);

  let response: Response;
  try {
    response = await fetch(api, { signal: AbortSignal.timeout(90_000) });
  } catch {
    throw new SpeedError("Google didn’t answer in time. Try again in a minute.", "failed");
  }
  const data = (await response.json().catch(() => ({}))) as {
    error?: { code?: number; message?: string };
    lighthouseResult?: {
      finalDisplayedUrl?: string;
      categories?: Record<string, { score?: number | null }>;
      audits?: Record<string, Audit>;
      runtimeError?: { message?: string };
    };
    loadingExperience?: Experience & { origin_fallback?: boolean };
    originLoadingExperience?: Experience;
  };
  if (!response.ok || data.error) {
    const message = data.error?.message ?? `HTTP ${response.status}`;
    if (response.status === 429)
      throw new SpeedError(
        PAGESPEED_KEY
          ? "Today’s PageSpeed quota is used up. It resets at midnight Pacific."
          : "Google needs a free API key for speed tests. Add VITE_PAGESPEED_API_KEY (steps below).",
        "quota",
      );
    if (response.status === 400 && /key/i.test(message))
      throw new SpeedError("The PageSpeed API key isn’t valid for this site.", "key");
    if (/unreachable|FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|DNS/i.test(message))
      throw new SpeedError("Google couldn’t reach that page. It must be public.", "unreachable");
    throw new SpeedError(message.slice(0, 200), "failed");
  }
  const lighthouse = data.lighthouseResult;
  if (!lighthouse?.audits) throw new SpeedError("Google returned no results.", "failed");
  if (lighthouse.runtimeError?.message && !lighthouse.categories?.["performance"]?.score)
    throw new SpeedError(lighthouse.runtimeError.message, "unreachable");

  const audits = lighthouse.audits;
  const score = (id: string) => Math.round((lighthouse.categories?.[id]?.score ?? 0) * 100);
  const num = (id: string) => audits[id]?.numericValue;
  const lab: Vital[] = (
    [
      ["lcp", "largest-contentful-paint"],
      ["cls", "cumulative-layout-shift"],
      ["tbt", "total-blocking-time"],
      ["fcp", "first-contentful-paint"],
      ["si", "speed-index"],
      ["ttfb", "server-response-time"],
    ] as const
  ).flatMap(([id, key]) => {
    const value = num(key);
    return value === undefined ? [] : [vital(id, value)];
  });

  const pageField = data.loadingExperience?.origin_fallback
    ? null
    : readField(data.loadingExperience);
  const siteField = readField(data.originLoadingExperience);
  const field = pageField
    ? { scope: "page" as const, ...pageField }
    : siteField
      ? { scope: "site" as const, ...siteField }
      : null;

  const fixes = Object.entries(audits)
    .map(([id, audit]) => {
      const savings = Math.max(
        audit.details?.overallSavingsMs ?? 0,
        audit.metricSavings?.["LCP"] ?? 0,
        audit.metricSavings?.["FCP"] ?? 0,
        audit.metricSavings?.["TBT"] ?? 0,
      );
      return { id, audit, savings };
    })
    .filter(
      ({ audit, savings }) =>
        savings >= 100 && typeof audit.score === "number" && audit.score < 0.9 && audit.title,
    )
    .sort((a, b) => b.savings - a.savings)
    .slice(0, 6)
    .map(({ id, audit, savings }) => ({
      id,
      title: audit.title ?? id,
      display: audit.displayValue ?? "",
      savingsMs: Math.round(savings),
    }));

  return {
    url: lighthouse.finalDisplayedUrl ?? url,
    strategy,
    at: new Date().toISOString(),
    scores: {
      performance: score("performance"),
      seo: score("seo"),
      accessibility: score("accessibility"),
      bestPractices: score("best-practices"),
    },
    lab,
    field,
    fixes,
    screenshot:
      audits["final-screenshot"]?.details?.data?.startsWith("data:image/") === true
        ? audits["final-screenshot"].details.data
        : "",
  };
}

/* The last result per page and device. Stored in the database (useSpeedResults);
   this browser keeps a copy too, used when the database can't be reached. */
const STORE = "ras-pagespeed-v1";
type Saved = Record<string, SpeedResult>;
const keyOf = (url: string, strategy: Strategy) => `${strategy}:${url}`;

export function savedSpeed(): Saved {
  try {
    return JSON.parse(window.localStorage.getItem(STORE) ?? "{}") as Saved;
  } catch {
    return {};
  }
}

export function saveSpeed(result: SpeedResult, requested: string) {
  try {
    const all = savedSpeed();
    // Keep it light: no screenshots for older runs.
    for (const entry of Object.values(all)) entry.screenshot = "";
    all[keyOf(requested, result.strategy)] = result;
    window.localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    /* full or private mode */
  }
}

export const speedFor = (saved: Saved, url: string, strategy: Strategy) =>
  saved[keyOf(url, strategy)];

export const SPEED_QUERY = ["admin-pagespeed"] as const;

/**
 * Saved speed results from the database, so every device and admin sees the
 * same history. With `sync`, results that only this browser has (from before
 * they were stored centrally) are uploaded once.
 */
export function useSpeedResults({ sync = false }: { sync?: boolean } = {}) {
  const client = useQueryClient();
  const { data: stored } = useQuery({
    queryKey: SPEED_QUERY,
    queryFn: () => getSpeedResults(),
    staleTime: 60_000,
  });
  const local: Saved = typeof window === "undefined" ? {} : savedSpeed();
  const saved: Saved = { ...local, ...stored };

  useEffect(() => {
    if (!sync || !stored) return;
    const missing = Object.entries(savedSpeed())
      .filter(([key, entry]) => !stored[key] || stored[key].at < entry.at)
      .slice(0, 60);
    if (!missing.length) return;
    void saveSpeedResults({
      data: { results: missing.map(([key, result]) => ({ key, result })) },
    })
      .then((next) => client.setQueryData(SPEED_QUERY, next))
      .catch(() => {
        /* stays in this browser; tried again next visit */
      });
  }, [sync, stored, client]);

  /** Keeps a new run: in the database, and in this browser as a fallback. */
  const record = async (result: SpeedResult, requested: string) => {
    saveSpeed(result, requested);
    const next = await saveSpeedResults({
      data: { results: [{ key: keyOf(requested, result.strategy), result }] },
    });
    client.setQueryData(SPEED_QUERY, next);
  };

  return { saved, record };
}
