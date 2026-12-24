/**
 * /admin › Website & SEO, the client-facing views:
 *
 *   Summary   how the site is doing in search, in plain language: visits from
 *             search and AI assistants, Google impressions and clicks, contact
 *             actions, website health and what is being improved next
 *   Keywords  every page with the search phrases it targets, where each one
 *             appears (title, description, heading, content) and, once Search
 *             Console is connected, how the page actually ranks for it
 *
 * Every number comes from a live source: the site audit (each page's HTML as
 * Google receives it), the site's own analytics (real visits only, never the
 * demo sample) and Google Search Console. Nothing is estimated or sampled.
 */
import {
  AlertOctagon,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ExternalLink,
  Eye,
  Loader2,
  MousePointerClick,
  PhoneCall,
  PlugZap,
  RefreshCw,
  Search,
  Target,
  TriangleAlert,
} from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";

import { SBA_KEYWORDS } from "@/data/keywords";
import type { SearchConsoleReport, SearchRow } from "@/lib/seo-api";
import { cn } from "@/lib/utils";
import { Empty, Panel, Pill, Segmented, inputClass, pageLabel, timeAgo } from "./kit";
import {
  GROUP_ORDER,
  ISSUE_NAMES,
  type AuditResult,
  type Check,
  type PageAudit,
} from "./seo-audit";
import { GSC_DAYS } from "./search-console-data";
import type { Traffic } from "./WebsiteScreen";

/* ------------------------------------------------------ Search Console -- */

type Connected = Extract<SearchConsoleReport, { status: "ok" }>;
const connected = (report: SearchConsoleReport | undefined): report is Connected =>
  report?.status === "ok";

/* ----------------------------------------------------------- helpers -- */

const fmt = (value: number) => Math.round(value).toLocaleString();
const percent = (value: number) => `${(value * 100).toFixed(value < 0.1 ? 1 : 0)}%`;
const position = (value: number) => (value ? value.toFixed(1) : "—");
const normalize = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

/** Every way people search a phrase: the phrase and its synonyms. */
const variants = (phrase: string) => [
  phrase,
  ...(SBA_KEYWORDS.find((keyword) => keyword.phrase === phrase)?.also ?? []),
];
const matches = (query: string, phrase: string) =>
  variants(phrase).some((variant) => normalize(query).includes(normalize(variant)));

/** Clicks, impressions and impression-weighted position over the rows given. */
function sum(rows: { clicks: number; impressions: number; position: number }[]) {
  const impressions = rows.reduce((total, row) => total + row.impressions, 0);
  const clicks = rows.reduce((total, row) => total + row.clicks, 0);
  return {
    clicks,
    impressions,
    ctr: impressions ? clicks / impressions : 0,
    position: impressions
      ? rows.reduce((total, row) => total + row.position * row.impressions, 0) / impressions
      : 0,
  };
}

/** Where a keyword is used on its page; strong pages use it in all four places. */
const placements = (keyword: PageAudit["keywords"][number]) => [
  keyword.inTitle,
  keyword.inDescription,
  keyword.inH1,
  keyword.inBody >= 2,
];
const placesOf = (keyword: PageAudit["keywords"][number]) =>
  placements(keyword).filter(Boolean).length;

type Level = "strong" | "partial" | "weak";

/**
 * A page's main phrase (its first, as the audit treats it) belongs in all
 * four places. A supporting phrase is strong once the content uses it and
 * the title, description or heading carries it too: a Google title has room
 * for one or two phrases, not five.
 */
function levelOf(page: PageAudit, keyword: PageAudit["keywords"][number]): Level {
  const places = placesOf(keyword);
  if (page.keywords[0]?.phrase === keyword.phrase)
    return places === 4 ? "strong" : places >= 2 ? "partial" : "weak";
  const [title, description, heading, body] = placements(keyword);
  if (body && (title || description || heading)) return "strong";
  return places >= 1 ? "partial" : "weak";
}

function Delta({
  now,
  before,
  lowerIsBetter = false,
}: {
  now: number;
  before: number;
  lowerIsBetter?: boolean;
}) {
  if (!before && !now) return <span className="text-slate-400">No data yet</span>;
  if (!before) return <span className="font-medium text-emerald-700">New this period</span>;
  const change = (now - before) / before;
  if (Math.abs(change) < 0.005) return <span className="text-slate-500">No change</span>;
  const good = lowerIsBetter ? change < 0 : change > 0;
  const Icon = change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-medium",
        good ? "text-emerald-700" : "text-rose-700",
      )}
    >
      <Icon className="size-3.5" />
      {Math.abs(Math.round(change * 100))}%
      <span className="font-normal text-slate-500">&nbsp;vs previous period</span>
    </span>
  );
}

export function ScoreRing({ score, size = "md" }: { score: number; size?: "sm" | "md" | "lg" }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <span
      className={cn(
        // A raised dial: the ring sits on a porcelain key.
        "lux-key relative grid shrink-0 place-items-center rounded-full",
        size === "sm" ? "size-12" : size === "lg" ? "size-24" : "size-14",
      )}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r={r}
          className="fill-none stroke-current opacity-15"
          strokeWidth="5"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          className="fill-none stroke-current transition-[stroke-dashoffset] duration-700"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
        />
      </svg>
      <span
        className={cn(
          "font-bold tabular-nums",
          size === "sm" ? "text-[0.9rem]" : size === "lg" ? "text-[1.7rem]" : "text-[1.05rem]",
        )}
      >
        {score}
      </span>
    </span>
  );
}

const scoreText = (score: number) =>
  score >= 90 ? "text-emerald-600" : score >= 70 ? "text-amber-600" : "text-rose-600";

function Kpi({
  icon,
  label,
  value,
  delta,
  hint,
  dark = false,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  delta?: ReactNode;
  hint: ReactNode;
  /** A glass tile for the dark instrument panel. */
  dark?: boolean;
}) {
  return (
    <div
      className={cn("relative flex min-w-0 flex-col p-4 sm:p-5", dark ? "lux-glass" : "lux-card")}
    >
      <span
        className={cn(
          "flex items-center gap-2.5 text-[0.78rem] font-medium",
          dark ? "text-[#aeb8cf]" : "text-slate-500",
        )}
      >
        <span
          className={cn(
            "grid size-8 place-items-center rounded-lg [&_svg]:size-4",
            dark
              ? "bg-gradient-to-b from-white/[0.14] to-white/[0.04] text-[var(--lux-brass-light)] shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_0_0_1px_rgb(255_255_255/0.06)]"
              : "lux-key text-[#2f4775]",
          )}
        >
          {icon}
        </span>
        {label}
      </span>
      <span
        className={cn(
          "mt-3.5 text-[2.3rem] font-semibold leading-none",
          dark
            ? "text-white tabular-nums tracking-[-0.03em] [text-shadow:0_1px_12px_rgb(120_160_235/0.25)]"
            : "lux-figure",
        )}
      >
        {value}
      </span>
      {delta ? <span className="mt-1.5 text-[0.74rem]">{delta}</span> : null}
      <span
        className={cn(
          "mt-1 text-[0.74rem] leading-snug",
          dark ? "text-[#8a96b5]" : "text-slate-500",
        )}
      >
        {hint}
      </span>
    </div>
  );
}

/** Daily bars with an optional line (e.g. clicks as bars, impressions as a line). */
function DailyChart({
  bars,
  line,
  barLabel,
  lineLabel,
  dark = false,
}: {
  dark?: boolean;
  bars: { date: string; value: number }[];
  line?: { date: string; value: number }[] | undefined;
  barLabel: string;
  lineLabel?: string | undefined;
}) {
  const gradient = useId().replace(/:/g, "");
  const width = 600;
  const height = 120;
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  const lineMax = Math.max(1, ...(line ?? []).map((point) => point.value));
  const step = width / Math.max(1, bars.length);
  const total = bars.reduce((sum, bar) => sum + bar.value, 0);
  const label = (date: string) =>
    new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.72rem] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className={cn("size-2.5 rounded-sm", dark ? "bg-[#9db3e2]" : "bg-brand")} />{" "}
          {barLabel}
        </span>
        {line && lineLabel ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-amber-500" /> {lineLabel}
          </span>
        ) : null}
      </figcaption>
      {total || line?.some((point) => point.value) ? (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="h-28 w-full"
          role="img"
          aria-label={`${barLabel} per day`}
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={dark ? "#b9cbef" : "#3a5588"} />
              <stop offset="100%" stopColor={dark ? "#4a6aa8" : "#1a2a4c"} />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1="0"
              x2={width}
              y1={height * f}
              y2={height * f}
              className={dark ? "stroke-white/[0.07]" : "stroke-[rgb(13_24_48/0.06)]"}
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {bars.map((bar, index) => {
            const h = (bar.value / max) * (height - 6);
            return (
              <rect
                key={bar.date}
                x={index * step + step * 0.15}
                y={height - h}
                width={step * 0.7}
                height={Math.max(h, bar.value ? 2 : 0)}
                rx="1.5"
                fill={`url(#${gradient})`}
              >
                <title>{`${label(bar.date)}: ${bar.value.toLocaleString()} ${barLabel.toLowerCase()}`}</title>
              </rect>
            );
          })}
          {line && line.length > 1 ? (
            <polyline
              fill="none"
              className="stroke-amber-500"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              points={line
                .map(
                  (point, index) =>
                    `${index * step + step / 2},${height - (point.value / lineMax) * (height - 6)}`,
                )
                .join(" ")}
            />
          ) : null}
        </svg>
      ) : (
        <p
          className={cn(
            "grid h-28 place-items-center rounded-xl text-[0.8rem]",
            dark
              ? "bg-black/20 text-[#7f8bab] shadow-[inset_0_1px_3px_rgb(0_0_0/0.4),inset_0_0_0_1px_rgb(255_255_255/0.04)]"
              : "lux-inset text-slate-400",
          )}
        >
          Nothing recorded in this period yet.
        </p>
      )}
      {bars.length ? (
        <p className="mt-1 flex justify-between text-[0.68rem] text-slate-400">
          <span>{label(bars[0]!.date)}</span>
          <span>{label(bars[bars.length - 1]!.date)}</span>
        </p>
      ) : null}
    </figure>
  );
}

/* ------------------------------------------------------------ health -- */

/** The audit's checks, grouped the way a client thinks about a website. */
const HEALTH: { label: string; good: string; ids: string[] }[] = [
  {
    label: "Google can find and read every page",
    good: "Every page loads and is open to Google",
    ids: ["status", "redirect", "robots", "canonical", "lang"],
  },
  {
    label: "Clear search listings",
    good: "Every page has its own title, description and main heading",
    ids: ["title", "description", "dup-title", "dup-desc", "h1", "outline"],
  },
  {
    label: "Pages target the right searches",
    good: "Each page uses its search phrases where Google looks",
    ids: ["keyword", "keyword-h1", "keyword-body", "competing"],
  },
  {
    label: "Helpful, readable content",
    good: "Pages have enough clear, readable content",
    ids: ["words", "readability", "alt"],
  },
  {
    label: "Pages link to each other",
    good: "Every page is linked from related pages",
    ids: ["orphan", "few-links"],
  },
  {
    label: "Rich results and link previews",
    good: "Pages are ready for Google rich results and social previews",
    ids: ["schema", "schema-fields", "og", "social"],
  },
  {
    label: "Fast, secure pages",
    good: "Pages respond quickly and load securely",
    ids: ["slow", "heavy", "img-size", "insecure"],
  },
];

/** What each issue means for the business, in one plain sentence. */
const ISSUE_HELP: Record<string, string> = {
  status: "Visitors and Google get an error instead of the page.",
  redirect: "The sitemap points Google at an old address.",
  title: "Google cuts the headline short, or it’s too thin to stand out.",
  description: "The two lines under the headline in Google get cut off or say too little.",
  robots: "The page is hidden from Google, so it can’t appear in results.",
  canonical: "Google may be unsure which address is the real page.",
  h1: "The page’s main heading is missing or doubled.",
  outline: "Headings skip a level, which makes the page harder to scan.",
  words: "There’s too little text for Google to understand what the page offers.",
  readability: "Long sentences make the page harder to read.",
  alt: "Some images have no description for Google Images or screen readers.",
  "img-size": "Images without a size make the page jump while it loads.",
  og: "Links shared on LinkedIn, text or email show no preview image.",
  social: "Shared links show an incomplete preview.",
  schema: "Google is missing the structured facts that power rich results.",
  "schema-fields": "Rich results need a few more facts to be eligible.",
  keyword: "The page’s main search phrase isn’t in its Google headline or description.",
  "keyword-h1": "The main search phrase isn’t in the page’s main heading.",
  "keyword-body": "The page barely mentions the search phrase it’s meant to rank for.",
  orphan: "No other page links here, so Google rarely finds it.",
  "few-links": "Only a few pages link here, so Google treats it as less important.",
  "dup-title": "Several pages share one headline, so they compete with each other.",
  "dup-desc": "Several pages share one description.",
  competing: "Two pages target the same search, splitting their ranking power.",
  slow: "The server takes too long to answer.",
  heavy: "The page is heavy to download on phones.",
  insecure: "Some files load without encryption.",
  lang: "The page doesn’t declare its language.",
};

function commonIssues(pages: PageAudit[]) {
  return [
    ...pages
      .flatMap((page) => page.checks.filter((check) => check.level !== "pass"))
      .reduce((map, check) => {
        const key = `${check.level}:${check.id}`;
        const entry = map.get(key) ?? { check, pages: 0 };
        entry.pages++;
        return map.set(key, entry);
      }, new Map<string, { check: Check; pages: number }>())
      .values(),
  ].sort((a, b) =>
    a.check.level === b.check.level ? b.pages - a.pages : a.check.level === "error" ? -1 : 1,
  );
}

/* ----------------------------------------------------------- summary -- */

export function SummaryTab({
  result,
  traffic,
  gsc,
  gscLoading,
  homeSpeed,
  onIssue,
  onTab,
}: {
  result: AuditResult;
  traffic: Traffic;
  gsc: SearchConsoleReport | undefined;
  gscLoading: boolean;
  /** Google PageSpeed (mobile) for the home page, if it has been tested. */
  homeSpeed: number | null;
  onIssue: (key: string) => void;
  onTab: (tab: "keywords" | "pages" | "links" | "speed" | "traffic") => void;
}) {
  const { pages } = result;
  const live = connected(gsc) ? gsc : null;
  const search = traffic.byKind.get("Search") ?? 0;
  const ai = traffic.byKind.get("AI assistants") ?? 0;
  const issues = commonIssues(pages);

  const health = HEALTH.map((group) => {
    const affected = pages.filter((page) =>
      page.checks.some((check) => check.level !== "pass" && group.ids.includes(check.id)),
    );
    const errors = affected.filter((page) =>
      page.checks.some((check) => check.level === "error" && group.ids.includes(check.id)),
    ).length;
    const top = issues.find((entry) => group.ids.includes(entry.check.id));
    return { ...group, affected: affected.length, errors, top };
  });
  const linkTrouble = result.broken.length;

  const keywordRows = pages
    .filter((page) => page.status === 200)
    .flatMap((page) => page.keywords.map((keyword) => levelOf(page, keyword)));
  const strong = keywordRows.filter((level) => level === "strong").length;

  const topPages: { path: string; value: number; sub: string }[] = live
    ? live.pages.slice(0, 8).map((row) => ({
        path: row.key,
        value: row.clicks,
        sub: `${fmt(row.impressions)} impressions · position ${position(row.position)}`,
      }))
    : traffic.entries.slice(0, 8).map((row) => ({
        path: row.key,
        value: row.value,
        sub: "visits started here",
      }));

  return (
    <>
      <section
        aria-label="Search performance"
        className="lux-instrument p-5 sm:p-6 [&_.text-emerald-700]:text-emerald-300 [&_.text-rose-700]:text-rose-300 [&_.text-slate-400]:text-[#7f8bab] [&_.text-slate-500]:text-[#8a96b5]"
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[1.5rem] font-semibold uppercase leading-none tracking-[0.08em] text-white">
              Search performance
            </h2>
            <p className="text-[0.78rem] text-slate-500">
              Last 30 days of real visits
              {live
                ? ` · Google data ${live.range.start} to ${live.range.end} (Google reports two days behind)`
                : ""}
            </p>
          </div>
          <SourceBadge gsc={gsc} loading={gscLoading} />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            dark
            icon={<Search className="size-4" />}
            label="Visits from search engines"
            value={traffic.loading ? "…" : fmt(search)}
            delta={<Delta now={search} before={traffic.previous.search} />}
            hint={
              traffic.engines.length
                ? `Mostly ${traffic.engines
                    .slice(0, 2)
                    .map((row) => row.label)
                    .join(" and ")}`
                : "Google, Bing, DuckDuckGo and others"
            }
          />
          <Kpi
            dark
            icon={<Bot className="size-4" />}
            label="Visits from AI assistants"
            value={traffic.loading ? "…" : fmt(ai)}
            delta={<Delta now={ai} before={traffic.previous.ai} />}
            hint={
              traffic.assistants.length
                ? traffic.assistants
                    .slice(0, 3)
                    .map((row) => `${row.label} ${row.value}`)
                    .join(" · ")
                : "ChatGPT, Perplexity, Gemini, Copilot, Claude"
            }
          />
          <Kpi
            dark
            icon={<Eye className="size-4" />}
            label="Times shown in Google"
            value={live ? fmt(live.totals.impressions) : "—"}
            delta={
              live ? (
                <Delta now={live.totals.impressions} before={live.previous.impressions} />
              ) : undefined
            }
            hint={
              live
                ? `${fmt(live.totals.clicks)} clicks · ${percent(live.totals.ctr)} click rate · average position ${position(live.totals.position)}`
                : "Appears once Google Search Console is connected (below)."
            }
          />
          <Kpi
            dark
            icon={<PhoneCall className="size-4" />}
            label="Contact actions"
            value={traffic.loading ? "…" : fmt(traffic.contacts.total)}
            delta={<Delta now={traffic.contacts.total} before={traffic.previous.contacts} />}
            hint={
              traffic.contacts.total
                ? traffic.contacts.parts
                    .filter((part) => part.value)
                    .map((part) => `${part.label} ${part.value}`)
                    .join(" · ")
                : "Calls, forms, service requests, emails and directions, from all visitors"
            }
          />
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <DailyChart
            dark
            bars={traffic.searchByDay}
            barLabel="Visits from search engines (site analytics)"
          />
          {live ? (
            <DailyChart
              dark
              bars={live.byDay.map((day) => ({ date: day.date, value: day.clicks }))}
              line={live.byDay.map((day) => ({ date: day.date, value: day.impressions }))}
              barLabel="Google clicks"
              lineLabel="Google impressions"
            />
          ) : (
            <DailyChart
              dark
              bars={traffic.aiByDay}
              barLabel="Visits from AI assistants (site analytics)"
            />
          )}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Panel
          title="Website health"
          subtitle={`All ${pages.length} pages, checked the way Google reads them · ${timeAgo(result.at)}`}
        >
          <div className="flex items-center gap-4">
            <span className={scoreText(result.score)}>
              <ScoreRing score={result.score} size="lg" />
            </span>
            <div className="min-w-0">
              <p className="text-[1.05rem] font-semibold text-slate-900">
                {result.score >= 90
                  ? "Excellent"
                  : result.score >= 70
                    ? "Good, with improvements under way"
                    : "Needs attention"}
              </p>
              <p className="mt-0.5 text-[0.8rem] leading-snug text-slate-500">
                {strong} of {keywordRows.length} page search phrases are well placed
                {homeSpeed !== null ? ` · home page speed ${homeSpeed}/100 on phones` : ""}.
              </p>
              <div className="lux-inset mt-2.5 h-2 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
                  style={{
                    width: `${keywordRows.length ? (strong / keywordRows.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
            {health.map((group) => {
              const clean = !group.affected && !(group.ids.includes("orphan") && linkTrouble);
              return (
                <li key={group.label}>
                  <button
                    type="button"
                    disabled={clean}
                    onClick={() =>
                      group.top
                        ? onIssue(`${group.top.check.level}:${group.top.check.id}`)
                        : onTab("links")
                    }
                    className="flex w-full items-center gap-3 py-2.5 text-left enabled:hover:bg-slate-50 disabled:cursor-default"
                  >
                    {clean ? (
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    ) : group.errors ? (
                      <AlertOctagon className="size-4 shrink-0 text-rose-600" />
                    ) : (
                      <TriangleAlert className="size-4 shrink-0 text-amber-600" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.84rem] font-medium text-slate-900">
                        {group.label}
                      </span>
                      <span className="block text-[0.74rem] text-slate-500">
                        {clean
                          ? group.good
                          : `${group.affected ? `${group.affected} page${group.affected === 1 ? "" : "s"} to improve` : ""}${
                              group.ids.includes("orphan") && linkTrouble
                                ? `${group.affected ? " · " : ""}${linkTrouble} broken link${linkTrouble === 1 ? "" : "s"}`
                                : ""
                            }`}
                      </span>
                    </span>
                    {clean ? null : <ArrowRight className="size-3.5 shrink-0 text-slate-300" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          title="What we’re improving next"
          subtitle="Biggest wins first. Select one to see the pages."
        >
          {issues.length ? (
            <ul className="-mx-1 space-y-1">
              {issues.slice(0, 6).map(({ check, pages: count }) => (
                <li key={`${check.level}:${check.id}`}>
                  <button
                    type="button"
                    onClick={() => onIssue(`${check.level}:${check.id}`)}
                    className="flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50"
                  >
                    {check.level === "error" ? (
                      <AlertOctagon className="mt-0.5 size-4 shrink-0 text-rose-600" />
                    ) : (
                      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.84rem] font-medium text-slate-900">
                        {ISSUE_NAMES[check.id] ?? check.label}
                      </span>
                      <span className="block text-[0.76rem] leading-snug text-slate-500">
                        {ISSUE_HELP[check.id] ?? check.detail ?? check.label}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[0.72rem] font-medium tabular-nums text-slate-600">
                      {count} page{count === 1 ? "" : "s"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[0.84rem] font-medium text-emerald-800">
              <CheckCircle2 className="size-4" /> Nothing to fix on any page.
            </p>
          )}
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="text-[0.74rem] font-medium uppercase tracking-wide text-slate-400">
              Already working
            </p>
            <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
              {health
                .filter((group) => !group.affected)
                .map((group) => (
                  <li
                    key={group.label}
                    className="flex items-start gap-1.5 text-[0.78rem] text-slate-600"
                  >
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                    {group.good}
                  </li>
                ))}
              {result.site
                .filter((check) => check.ok)
                .map((check) => (
                  <li
                    key={check.id}
                    className="flex items-start gap-1.5 text-[0.78rem] text-slate-600"
                  >
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                    {check.label}
                  </li>
                ))}
            </ul>
          </div>
        </Panel>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Panel
          flush
          title={live ? "Top Google searches" : "What visitors searched on the site"}
          subtitle={
            live
              ? "The real searches the site appeared for in Google, by clicks."
              : "Their own words, from the site search. Google searches appear once Search Console is connected."
          }
          action={
            <button
              type="button"
              onClick={() => onTab("keywords")}
              className="text-[0.78rem] font-medium text-brand hover:underline"
            >
              All keywords
            </button>
          }
        >
          {live ? (
            <QueryTable rows={live.queries.slice(0, 8)} />
          ) : traffic.searches.length ? (
            <ul className="divide-y divide-slate-100">
              {traffic.searches.slice(0, 8).map((row) => (
                <li
                  key={row.key}
                  className="flex items-center justify-between gap-3 px-4 py-2 text-[0.82rem]"
                >
                  <span className="truncate text-slate-800">“{row.key}”</span>
                  <span className="shrink-0 tabular-nums text-slate-500">{row.value}×</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-[0.82rem] text-slate-400">
              No site searches recorded in the last 30 days.
            </p>
          )}
        </Panel>

        <Panel
          flush
          title={live ? "Pages Google sends people to" : "Where visits start"}
          subtitle={
            live
              ? "Clicks from Google search, by page."
              : "The first page of each visit, from every source."
          }
        >
          {topPages.length ? (
            <ul className="divide-y divide-slate-100">
              {topPages.map((row) => (
                <li key={row.path} className="flex items-center gap-3 px-4 py-2">
                  <span className="min-w-0 flex-1">
                    <a
                      href={row.path}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-[0.84rem] font-medium text-slate-900 hover:text-brand"
                    >
                      {pageLabel(row.path)}
                    </a>
                    <span className="block truncate text-[0.72rem] text-slate-500">
                      {row.path} · {row.sub}
                    </span>
                  </span>
                  <span className="shrink-0 text-[0.84rem] font-semibold tabular-nums text-slate-900">
                    {fmt(row.value)}
                    <span className="ml-1 text-[0.7rem] font-normal text-slate-500">
                      {live ? "clicks" : "visits"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-[0.82rem] text-slate-400">
              No visits recorded in the last 30 days.
            </p>
          )}
        </Panel>
      </div>

      {live ? null : <SearchConsoleSetup report={gsc} loading={gscLoading} />}
    </>
  );
}

function SourceBadge({ gsc, loading }: { gsc: SearchConsoleReport | undefined; loading: boolean }) {
  if (loading)
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.74rem] text-slate-500">
        <Loader2 className="size-3.5 animate-spin" /> Checking Google Search Console…
      </span>
    );
  return connected(gsc) ? (
    <Pill tone="green" dot>
      Google Search Console connected · {gsc.site.replace(/^sc-domain:/, "")}
    </Pill>
  ) : (
    <Pill tone={gsc?.status === "error" ? "red" : "slate"} dot>
      {gsc?.status === "error" ? "Search Console error" : "Search Console not connected"}
    </Pill>
  );
}

function QueryTable({
  rows,
  showPage = false,
}: {
  rows: (SearchRow & { path?: string })[];
  showPage?: boolean;
}) {
  if (!rows.length)
    return (
      <p className="px-4 py-6 text-center text-[0.82rem] text-slate-400">
        Google hasn’t recorded any searches in this period yet.
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] text-left text-[0.8rem]">
        <thead className="border-b border-slate-100 text-[0.7rem] text-slate-500">
          <tr>
            <th className="px-4 py-2 font-medium">Search</th>
            {showPage ? <th className="px-2 py-2 font-medium">Page</th> : null}
            <th className="px-2 py-2 text-right font-medium">Clicks</th>
            <th className="px-2 py-2 text-right font-medium">Shown</th>
            <th className="px-2 py-2 text-right font-medium">Click rate</th>
            <th className="px-4 py-2 text-right font-medium">Position</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={`${row.key}|${row.path ?? ""}`}>
              <td className="max-w-[16rem] truncate px-4 py-2 font-medium text-slate-900">
                {row.key}
              </td>
              {showPage ? (
                <td className="max-w-[12rem] truncate px-2 py-2 text-slate-500">{row.path}</td>
              ) : null}
              <td className="px-2 py-2 text-right tabular-nums">{fmt(row.clicks)}</td>
              <td className="px-2 py-2 text-right tabular-nums text-slate-600">
                {fmt(row.impressions)}
              </td>
              <td className="px-2 py-2 text-right tabular-nums text-slate-600">
                {percent(row.ctr)}
              </td>
              <td className="px-4 py-2 text-right">
                <PositionBadge value={row.position} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PositionBadge({ value }: { value: number }) {
  if (!value) return <span className="text-slate-300">—</span>;
  return (
    <span
      className={cn(
        "inline-block min-w-[2.6rem] rounded-full px-1.5 py-0.5 text-center text-[0.72rem] font-semibold tabular-nums",
        value <= 3
          ? "bg-emerald-50 text-emerald-700"
          : value <= 10
            ? "bg-sky-50 text-sky-700"
            : value <= 20
              ? "bg-amber-50 text-amber-800"
              : "bg-slate-100 text-slate-600",
      )}
      title={value <= 10 ? "On Google’s first page" : value <= 20 ? "Page two" : "Beyond page two"}
    >
      {value.toFixed(1)}
    </span>
  );
}

/** How to connect Search Console, and what went wrong if it is set up but failing. */
export function SearchConsoleSetup({
  report,
  loading,
}: {
  report: SearchConsoleReport | undefined;
  loading: boolean;
}) {
  if (loading) return null;
  const failing = report?.status === "error" ? report : null;
  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          <PlugZap className="size-4 text-brand" />
          {failing ? "Google Search Console needs attention" : "Connect Google Search Console"}
        </span>
      }
      subtitle="Adds Google’s own numbers: the searches the site appears for, impressions, clicks and average position for every page and keyword."
    >
      {failing ? (
        <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-[0.8rem] text-rose-800 ring-1 ring-inset ring-rose-200">
          {failing.message}
        </p>
      ) : report?.status === "not-configured" && report.message.includes("isn’t a valid") ? (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[0.8rem] text-amber-900 ring-1 ring-inset ring-amber-200">
          {report.message}
        </p>
      ) : null}
      <ol className="grid gap-2 text-[0.8rem] text-slate-700 md:grid-cols-2">
        {[
          <>
            Verify <strong>rightanglesolutionsinc.com</strong> in Google Search Console (a Domain
            property is best).
          </>,
          <>
            In Google Cloud, create a service account, enable the{" "}
            <strong>Google Search Console API</strong> and download a JSON key.
          </>,
          <>
            In Search Console › Settings › Users and permissions, add the service account’s email
            {failing?.serviceAccount ? (
              <>
                {" "}
                (<code className="text-[0.74rem]">{failing.serviceAccount}</code>)
              </>
            ) : null}{" "}
            with Restricted access.
          </>,
          <>
            Save the key as the secret{" "}
            <code className="text-[0.74rem]">GOOGLE_SEARCH_CONSOLE_CREDENTIALS</code> where the live
            site’s environment variables are set. Optional:{" "}
            <code className="text-[0.74rem]">GOOGLE_SEARCH_CONSOLE_SITE</code>.
          </>,
        ].map((step, index) => (
          <li key={index} className="flex gap-2.5 rounded-lg bg-slate-50 px-3 py-2.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[0.7rem] font-semibold text-white">
              {index + 1}
            </span>
            <span className="leading-snug">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[0.74rem] text-slate-500">
        Google only reports on the domain it indexes, so numbers start once the new site is live on
        rightanglesolutionsinc.com. Until then, everything else here is measured from the site
        itself.
      </p>
    </Panel>
  );
}

/* ---------------------------------------------------------- keywords -- */

type KeywordView = "page" | "phrase" | "opportunities";
type StrengthFilter = "all" | "weak" | "strong";

export function KeywordsTab({
  result,
  gsc,
  gscLoading,
  onRefreshGsc,
}: {
  result: AuditResult;
  gsc: SearchConsoleReport | undefined;
  gscLoading: boolean;
  onRefreshGsc: () => Promise<void>;
}) {
  const live = connected(gsc) ? gsc : null;
  const [view, setView] = useState<KeywordView>("page");
  const [group, setGroup] = useState("All");
  const [filter, setFilter] = useState<StrengthFilter>("all");
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const pages = useMemo(
    () =>
      result.pages
        .filter((page) => page.status === 200 && page.keywords.length)
        .sort(
          (a, b) =>
            GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
            a.path.localeCompare(b.path),
        ),
    [result.pages],
  );
  const groups = [
    "All",
    ...GROUP_ORDER.filter((name) => pages.some((page) => page.group === name)),
  ];

  /** Google numbers for a phrase on one page (or every page), from queries containing it. */
  const google = useMemo(() => {
    const cache = new Map<string, ReturnType<typeof sum> & { queries: number }>();
    return (phrase: string, path?: string) => {
      if (!live) return null;
      const key = `${phrase}|${path ?? "*"}`;
      const hit = cache.get(key);
      if (hit) return hit;
      const rows = path
        ? live.queryPages.filter((row) => row.path === path && matches(row.query, phrase))
        : live.queries.filter((row) => matches(row.key, phrase));
      const value = { ...sum(rows), queries: rows.length };
      cache.set(key, value);
      return value;
    };
  }, [live]);

  const needle = query.trim().toLowerCase();
  const visiblePages = pages
    .filter((page) => group === "All" || page.group === group)
    .map((page) => ({
      page,
      keywords: page.keywords.filter(
        (keyword) =>
          (filter === "all" ||
            (filter === "weak"
              ? levelOf(page, keyword) !== "strong"
              : levelOf(page, keyword) === "strong")) &&
          (!needle ||
            keyword.phrase.includes(needle) ||
            page.path.toLowerCase().includes(needle) ||
            page.name.toLowerCase().includes(needle)),
      ),
    }))
    .filter((entry) => entry.keywords.length);

  const allKeywords = pages.flatMap((page) =>
    page.keywords.map((keyword) => levelOf(page, keyword)),
  );
  const strongCount = allKeywords.filter((level) => level === "strong").length;
  const weakCount = allKeywords.filter((level) => level === "weak").length;

  /** Each distinct phrase: the page meant to rank for it and how well that page uses it. */
  const phrases = useMemo(() => {
    const map = new Map<string, { phrase: string; name: string; pages: PageAudit[] }>();
    for (const page of pages)
      for (const keyword of page.keywords) {
        const entry = map.get(keyword.phrase) ?? {
          phrase: keyword.phrase,
          name: keyword.name,
          pages: [],
        };
        entry.pages.push(page);
        map.set(keyword.phrase, entry);
      }
    return [...map.values()].map((entry) => {
      const owner =
        entry.pages.find(
          (page) => page.path === SBA_KEYWORDS.find((k) => k.phrase === entry.phrase)?.page,
        ) ??
        entry.pages.find((page) => page.keywords[0]?.phrase === entry.phrase) ??
        entry.pages[0]!;
      const use = owner.keywords.find((keyword) => keyword.phrase === entry.phrase)!;
      const competing = result.competing.some((item) => item.phrase === entry.phrase);
      return { ...entry, owner, use, competing };
    });
  }, [pages, result.competing]);

  const visiblePhrases = phrases
    .filter(
      (entry) =>
        (group === "All" || entry.owner.group === group) &&
        (filter === "all" ||
          (filter === "weak"
            ? levelOf(entry.owner, entry.use) !== "strong"
            : levelOf(entry.owner, entry.use) === "strong")) &&
        (!needle || entry.phrase.includes(needle) || entry.owner.path.includes(needle)),
    )
    .map((entry) => ({ ...entry, g: google(entry.phrase) }))
    .sort(
      (a, b) =>
        (b.g?.impressions ?? 0) - (a.g?.impressions ?? 0) || a.phrase.localeCompare(b.phrase),
    );

  return (
    <>
      <section aria-label="Keyword summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={<Target className="size-4" />}
          label="Search phrases targeted"
          value={fmt(phrases.length)}
          hint={`Across ${pages.length} pages, from the services RAS is registered for`}
        />
        <Kpi
          icon={<CheckCircle2 className="size-4" />}
          label="Well placed"
          value={`${allKeywords.length ? Math.round((strongCount / allKeywords.length) * 100) : 0}%`}
          hint={`${strongCount} of ${allKeywords.length}. Main phrases appear in the title, description, heading and content; supporting phrases in the content plus one of those`}
        />
        <Kpi
          icon={<TriangleAlert className="size-4" />}
          label="Need work"
          value={fmt(weakCount)}
          hint="Phrases their page barely uses or doesn’t use at all"
        />
        <Kpi
          icon={<MousePointerClick className="size-4" />}
          label="Google clicks from these phrases"
          value={
            live
              ? fmt(
                  sum(
                    live.queries.filter((row) =>
                      phrases.some((entry) => matches(row.key, entry.phrase)),
                    ),
                  ).clicks,
                )
              : "—"
          }
          hint={
            live
              ? `Last ${GSC_DAYS} days · out of ${fmt(live.totals.clicks)} total Google clicks`
              : "Appears once Google Search Console is connected"
          }
        />
      </section>

      <Panel flush>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <Segmented
            label="Keyword view"
            value={view}
            onChange={setView}
            options={[
              { value: "page", label: "By page" },
              { value: "phrase", label: "By search phrase" },
              { value: "opportunities", label: "Opportunities" },
            ]}
          />
          {view !== "opportunities" ? (
            <>
              <select
                aria-label="Page group"
                value={group}
                onChange={(event) => setGroup(event.target.value)}
                className={cn(inputClass, "h-9 w-auto py-1 text-[0.8rem]")}
              >
                {groups.map((name) => (
                  <option key={name} value={name}>
                    {name === "All" ? "All pages" : name}
                  </option>
                ))}
              </select>
              <Segmented
                label="Strength"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All" },
                  { value: "weak", label: "Needs work" },
                  { value: "strong", label: "Strong" },
                ]}
              />
              <label className="relative ml-auto min-w-[12rem] flex-1 sm:max-w-xs">
                <span className="sr-only">Search keywords or pages</span>
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search keywords or pages"
                  className={cn(inputClass, "h-9 py-1 pl-8 text-[0.8rem]")}
                />
              </label>
            </>
          ) : live ? (
            <button
              type="button"
              disabled={refreshing}
              onClick={() => {
                setRefreshing(true);
                void onRefreshGsc().finally(() => setRefreshing(false));
              }}
              className="ml-auto inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-brand hover:underline"
            >
              <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
              Refresh Google data · {timeAgo(live.at)}
            </button>
          ) : null}
        </div>

        {view === "page" ? (
          visiblePages.length ? (
            <ByPage entries={visiblePages} google={google} live={Boolean(live)} />
          ) : (
            <div className="p-4">
              <Empty title="No keywords match" icon={<Search className="size-5" />}>
                Try another page group or clear the search.
              </Empty>
            </div>
          )
        ) : view === "phrase" ? (
          <ByPhrase rows={visiblePhrases} live={Boolean(live)} />
        ) : (
          <Opportunities live={live} pages={pages} />
        )}
      </Panel>

      {live ? null : <SearchConsoleSetup report={gsc} loading={gscLoading} />}
    </>
  );
}

const PLACES = ["Title", "Description", "Heading", "Content"] as const;

function Placement({ ok, count }: { ok: boolean; count?: number }) {
  return (
    <td className="px-2 py-2 text-center">
      {count !== undefined ? (
        <span
          className={cn(
            "inline-block min-w-[2rem] rounded-full px-1.5 py-0.5 text-[0.72rem] font-medium tabular-nums",
            ok
              ? "bg-emerald-50 text-emerald-700"
              : count
                ? "bg-amber-50 text-amber-800"
                : "bg-rose-50 text-rose-700",
          )}
          title={`Used ${count} time${count === 1 ? "" : "s"} in the page content`}
        >
          {count}×
        </span>
      ) : ok ? (
        <CheckCircle2 className="mx-auto size-4 text-emerald-600" aria-label="Yes" />
      ) : (
        <span
          className="mx-auto block size-4 rounded-full border-2 border-slate-200"
          aria-label="No"
        />
      )}
    </td>
  );
}

function Strength({ value, level }: { value: number; level: Level }) {
  return (
    <span className="flex items-center justify-end gap-2" title={`${value} of 4 places`}>
      <span className="flex w-14 gap-0.5">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              index < value
                ? level === "strong"
                  ? "bg-emerald-500"
                  : level === "partial"
                    ? "bg-amber-400"
                    : "bg-rose-500"
                : "bg-slate-200",
            )}
          />
        ))}
      </span>
      <span className="w-12 text-left text-[0.72rem] text-slate-500">
        {level === "strong" ? "Strong" : level === "partial" ? "Partial" : "Weak"}
      </span>
    </span>
  );
}

function GoogleCells({
  g,
  live,
}: {
  g: (ReturnType<typeof sum> & { queries: number }) | null;
  live: boolean;
}) {
  if (!live)
    return (
      <>
        <td className="px-2 py-2 text-right text-slate-300">—</td>
        <td className="px-2 py-2 text-right text-slate-300">—</td>
      </>
    );
  return (
    <>
      <td className="px-2 py-2 text-right">
        <PositionBadge value={g?.position ?? 0} />
      </td>
      <td
        className="px-2 py-2 text-right tabular-nums text-slate-600"
        title={g ? `${g.queries} matching Google searches` : undefined}
      >
        {g && g.impressions ? (
          <>
            <span className="font-medium text-slate-900">{fmt(g.clicks)}</span>
            <span className="text-slate-400"> / {fmt(g.impressions)}</span>
          </>
        ) : (
          <span className="text-slate-300">0</span>
        )}
      </td>
    </>
  );
}

function ByPage({
  entries,
  google,
  live,
}: {
  entries: { page: PageAudit; keywords: PageAudit["keywords"] }[];
  google: (phrase: string, path?: string) => (ReturnType<typeof sum> & { queries: number }) | null;
  live: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[52rem] text-left text-[0.8rem]">
        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-white text-[0.7rem] text-slate-500">
          <tr>
            <th className="px-4 py-2 font-medium">Search phrase</th>
            {PLACES.map((place) => (
              <th key={place} className="px-2 py-2 text-center font-medium">
                {place}
              </th>
            ))}
            <th className="px-2 py-2 text-right font-medium">Strength</th>
            <th className="px-2 py-2 text-right font-medium" title="Average Google position">
              Google position
            </th>
            <th className="px-4 py-2 text-right font-medium">Clicks / shown</th>
          </tr>
        </thead>
        {entries.map(({ page, keywords }) => {
          const strong = page.keywords.filter(
            (keyword) => levelOf(page, keyword) === "strong",
          ).length;
          return (
            <tbody key={page.path} className="divide-y divide-slate-100 border-b border-slate-200">
              <tr className="bg-slate-50/80">
                <th colSpan={9} scope="rowgroup" className="px-4 py-2 text-left font-normal">
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold text-slate-900">{page.name}</span>
                    <a
                      href={page.path}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[0.74rem] text-slate-500 hover:text-brand"
                    >
                      {page.path}
                      <ExternalLink className="size-3" />
                    </a>
                    <Pill tone="slate">{page.group}</Pill>
                    <span className="ml-auto text-[0.72rem] text-slate-500">
                      {strong} of {page.keywords.length} strong · page score{" "}
                      <span className={cn("font-semibold", scoreText(page.score))}>
                        {page.score}
                      </span>
                    </span>
                  </span>
                </th>
              </tr>
              {keywords.map((keyword, index) => {
                const [title, description, heading, body] = placements(keyword);
                return (
                  <tr key={keyword.phrase}>
                    <td className="px-4 py-2">
                      <span className="font-medium text-slate-900">{keyword.phrase}</span>
                      {page.keywords[0]?.phrase === keyword.phrase && index === 0 ? (
                        <span className="ml-1.5 rounded-full bg-brand/10 px-1.5 py-0.5 text-[0.66rem] font-semibold text-brand">
                          main
                        </span>
                      ) : null}
                    </td>
                    <Placement ok={Boolean(title)} />
                    <Placement ok={Boolean(description)} />
                    <Placement ok={Boolean(heading)} />
                    <Placement ok={Boolean(body)} count={keyword.inBody} />
                    <td className="px-2 py-2">
                      <Strength value={placesOf(keyword)} level={levelOf(page, keyword)} />
                    </td>
                    <GoogleCells g={google(keyword.phrase, page.path)} live={live} />
                  </tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

function ByPhrase({
  rows,
  live,
}: {
  rows: {
    phrase: string;
    owner: PageAudit;
    use: PageAudit["keywords"][number];
    pages: PageAudit[];
    competing: boolean;
    g: (ReturnType<typeof sum> & { queries: number }) | null;
  }[];
  live: boolean;
}) {
  if (!rows.length)
    return (
      <div className="p-4">
        <Empty title="No phrases match" icon={<Search className="size-5" />} />
      </div>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[50rem] text-left text-[0.8rem]">
        <thead className="border-b border-slate-200 text-[0.7rem] text-slate-500">
          <tr>
            <th className="px-4 py-2 font-medium">Search phrase</th>
            <th className="px-2 py-2 font-medium">Page meant to rank</th>
            <th className="px-2 py-2 text-right font-medium">Strength there</th>
            <th className="px-2 py-2 text-center font-medium">Also used on</th>
            <th className="px-2 py-2 text-right font-medium">Google position</th>
            <th className="px-4 py-2 text-right font-medium">Clicks / shown</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.phrase}>
              <td className="px-4 py-2">
                <span className="font-medium text-slate-900">{row.phrase}</span>
                {row.competing ? (
                  <span
                    className="ml-1.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[0.66rem] font-medium text-amber-800 ring-1 ring-inset ring-amber-200"
                    title="Several pages use this as their main phrase and compete in Google"
                  >
                    competing pages
                  </span>
                ) : null}
                {variants(row.phrase).length > 1 ? (
                  <span className="block text-[0.7rem] text-slate-400">
                    also counts: {variants(row.phrase).slice(1).join(", ")}
                  </span>
                ) : null}
              </td>
              <td className="max-w-[15rem] px-2 py-2">
                <a
                  href={row.owner.path}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-slate-800 hover:text-brand"
                >
                  {row.owner.name}
                </a>
                <span className="block truncate text-[0.7rem] text-slate-400">
                  {row.owner.path}
                </span>
              </td>
              <td className="px-2 py-2">
                <Strength value={placesOf(row.use)} level={levelOf(row.owner, row.use)} />
              </td>
              <td
                className="px-2 py-2 text-center tabular-nums text-slate-600"
                title={row.pages
                  .filter((page) => page !== row.owner)
                  .map((page) => page.path)
                  .join("\n")}
              >
                {row.pages.length - 1
                  ? `${row.pages.length - 1} page${row.pages.length === 2 ? "" : "s"}`
                  : "—"}
              </td>
              <GoogleCells g={row.g} live={live} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Where Google already shows the site but a small change could win more clicks. */
function Opportunities({ live, pages }: { live: Connected | null; pages: PageAudit[] }) {
  if (!live)
    return (
      <div className="p-4">
        <Empty title="Needs Google Search Console" icon={<PlugZap className="size-5" />}>
          Opportunities come from Google’s own data: searches where the site is nearly on page one,
          or shown often but rarely clicked. Connect Search Console below to see them.
        </Empty>
      </div>
    );
  const known = (query: string) =>
    pages.some((page) => page.keywords.some((keyword) => matches(query, keyword.phrase)));
  const nearly = live.queryPages
    .filter((row) => row.position > 7 && row.position <= 20 && row.impressions >= 5)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 12)
    .map((row) => ({ ...row, key: row.query }));
  const lowCtr = live.queryPages
    .filter((row) => row.position <= 10 && row.impressions >= 30 && row.ctr < 0.02)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 12)
    .map((row) => ({ ...row, key: row.query }));
  const untargeted = live.queries
    .filter((row) => row.impressions >= 10 && !known(row.key))
    .slice(0, 12);

  return (
    <div className="grid gap-px bg-slate-100 xl:grid-cols-1">
      <div className="bg-white">
        <OpportunityHead
          title="Almost on page one"
          text="Shown in positions 8–20. Strengthening the page’s title, heading and links for the search can move it onto page one."
        />
        <QueryTable rows={nearly} showPage />
      </div>
      <div className="bg-white">
        <OpportunityHead
          title="Shown often, rarely clicked"
          text="On page one but under a 2% click rate. A clearer Google headline and description usually lifts clicks."
        />
        <QueryTable rows={lowCtr} showPage />
      </div>
      <div className="bg-white">
        <OpportunityHead
          title="Searches no page targets yet"
          text="Real searches the site appears for that aren’t in any page’s keyword list. Candidates for new pages, blog posts or keywords."
        />
        <QueryTable rows={untargeted} />
      </div>
    </div>
  );
}

function OpportunityHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="border-b border-slate-100 px-4 pb-2 pt-3">
      <p className="text-[0.86rem] font-semibold text-slate-900">{title}</p>
      <p className="text-[0.76rem] text-slate-500">{text}</p>
    </div>
  );
}
