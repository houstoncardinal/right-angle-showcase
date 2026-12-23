/**
 * /admin › Website & SEO.
 *
 * Everything here is measured, not estimated:
 *   Overview        site score, what to fix first, keyword targeting
 *   Pages           every page in the sitemaps, audited from the HTML Google receives
 *   Links           the internal link graph: orphans, weak pages, broken links
 *   Speed           Google PageSpeed Insights (Lighthouse + real-visitor Core Web Vitals)
 *   Search traffic  the site's own analytics: search and AI referrals, landing
 *                   pages, what visitors searched for, missing pages they hit
 */
import {
  AlertOctagon,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileSearch,
  Gauge,
  KeyRound,
  Link2,
  Link2Off,
  Loader2,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { SITE_URL } from "@/data/site";
import { cn } from "@/lib/utils";
import {
  Button,
  Empty,
  Loading,
  PageHeader,
  Panel,
  Pill,
  Screen,
  Segmented,
  Tabs,
  inputClass,
  mergeCounts,
  pageLabel,
  timeAgo,
  useAnalytics,
} from "./kit";
import {
  PAGESPEED_KEY,
  SpeedError,
  runPageSpeed,
  saveSpeed,
  savedSpeed,
  speedFor,
  type Rating,
  type SpeedResult,
  type Strategy,
  type Vital,
} from "./pagespeed";
import {
  DESC_PX,
  GROUP_ORDER,
  ISSUE_NAMES,
  TITLE_PX,
  cacheAudit,
  cachedAudit,
  runAudit,
  type AuditResult,
  type Check,
  type PageAudit,
} from "./seo-audit";

export { keywordCoverage, seoIssues, sitePages } from "./seo-pages";

type Tab = "overview" | "pages" | "links" | "speed" | "traffic";

export function WebsiteScreen() {
  const audit = useAudit();
  const traffic = useTraffic();
  const [tab, setTab] = useState<Tab>("overview");
  const [issue, setIssue] = useState<string | null>(null);
  const [speedPath, setSpeedPath] = useState("/");
  const { result, progress } = audit;

  const openIssue = (key: string) => {
    setIssue(key);
    setTab("pages");
  };
  const testSpeed = (path: string) => {
    setSpeedPath(path);
    setTab("speed");
  };

  const problems = result
    ? result.pages.reduce(
        (sum, page) => sum + page.checks.filter((check) => check.level === "error").length,
        0,
      )
    : 0;
  const linkIssues = result
    ? result.broken.length +
      result.pages.filter((page) => page.checks.some((check) => check.id === "orphan")).length
    : 0;

  return (
    <Screen>
      <PageHeader
        title="Website & SEO"
        description="Live search health for every page, measured from what Google actually reads."
        actions={
          <>
            {result ? (
              <span className="hidden text-[0.78rem] text-slate-500 sm:inline">
                {progress
                  ? `Checking ${progress.done}/${progress.total || "…"}`
                  : `Checked ${timeAgo(result.at)}`}
              </span>
            ) : null}
            <Button
              variant="secondary"
              onClick={() => void audit.run()}
              disabled={Boolean(progress)}
            >
              {progress ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              Re-check site
            </Button>
          </>
        }
      />
      <Tabs
        label="SEO sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "pages", label: "Pages", ...(problems ? { count: problems } : {}) },
          { value: "links", label: "Links", ...(linkIssues ? { count: linkIssues } : {}) },
          { value: "speed", label: "Speed" },
          { value: "traffic", label: "Search traffic" },
        ]}
      />
      {tab === "speed" ? (
        <Scroll>
          <SpeedTab pages={result?.pages ?? []} path={speedPath} onPath={setSpeedPath} />
        </Scroll>
      ) : tab === "traffic" ? (
        <Scroll>
          <TrafficTab traffic={traffic} pages={result?.pages ?? []} />
        </Scroll>
      ) : !result ? (
        progress ? (
          <Panel className="shrink-0">
            <AuditProgress progress={progress} />
          </Panel>
        ) : (
          <Empty title="The audit couldn’t run" icon={<FileSearch className="size-5" />}>
            {audit.failed || "Check your connection."}{" "}
            <button
              type="button"
              onClick={() => void audit.run()}
              className="font-medium text-brand underline"
            >
              Try again
            </button>
          </Empty>
        )
      ) : tab === "overview" ? (
        <Scroll>
          <OverviewTab result={result} traffic={traffic} onIssue={openIssue} onTab={setTab} />
        </Scroll>
      ) : tab === "pages" ? (
        <PagesTab
          result={result}
          views={traffic.views}
          issue={issue}
          onIssue={setIssue}
          onSpeed={testSpeed}
        />
      ) : (
        <Scroll>
          <LinksTab result={result} />
        </Scroll>
      )}
    </Screen>
  );
}

/** A tab body that scrolls inside the screen on desktop. */
function Scroll({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-1 grid min-w-0 auto-rows-max content-start gap-4 px-1 pb-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
      {children}
    </div>
  );
}

/* ------------------------------------------------------------- audit -- */

function useAudit() {
  const [result, setResult] = useState<AuditResult | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState("");
  const running = useRef(false);

  const run = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setFailed("");
    setProgress({ done: 0, total: 0 });
    try {
      const next = await runAudit((done, total) => setProgress({ done, total }));
      cacheAudit(next);
      setResult(next);
    } catch (cause) {
      setFailed(cause instanceof Error ? cause.message : "The audit couldn’t run.");
    } finally {
      running.current = false;
      setProgress(null);
    }
  }, []);

  useEffect(() => {
    const cached = cachedAudit();
    if (cached && Date.now() - Date.parse(cached.at) < 10 * 60_000) setResult(cached);
    else void run();
  }, [run]);

  return { result, progress, failed, run };
}

/* ----------------------------------------------------------- traffic -- */

const SEARCH_ENGINES =
  /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|yahoo\.com|ecosia\.org|search\.brave\.com|yandex\.[a-z]+|baidu\.com|startpage\.com)$/;
const AI_ASSISTANTS =
  /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|you\.com|phind\.com|meta\.ai|poe\.com)$/;
const SOCIAL =
  /(^|\.)(linkedin\.com|lnkd\.in|facebook\.com|fb\.com|m\.facebook\.com|instagram\.com|x\.com|twitter\.com|t\.co|youtube\.com|reddit\.com|nextdoor\.com)$/;

type SourceKind = "Search" | "AI assistants" | "Social" | "Other sites" | "Campaigns" | "Direct";
const sourceKind = (referrer: string): SourceKind =>
  referrer === "Direct"
    ? "Direct"
    : referrer.startsWith("utm:")
      ? "Campaigns"
      : AI_ASSISTANTS.test(referrer)
        ? "AI assistants"
        : SEARCH_ENGINES.test(referrer)
          ? "Search"
          : SOCIAL.test(referrer)
            ? "Social"
            : "Other sites";

const engineName = (host: string) =>
  host.startsWith("google.")
    ? "Google"
    : /bing/.test(host)
      ? "Bing"
      : /duckduckgo/.test(host)
        ? "DuckDuckGo"
        : /yahoo/.test(host)
          ? "Yahoo"
          : /brave/.test(host)
            ? "Brave"
            : /chatgpt|openai/.test(host)
              ? "ChatGPT"
              : /perplexity/.test(host)
                ? "Perplexity"
                : /claude/.test(host)
                  ? "Claude"
                  : /gemini|bard/.test(host)
                    ? "Gemini"
                    : /copilot/.test(host)
                      ? "Copilot"
                      : host;

type Traffic = ReturnType<typeof useTraffic>;

/** The last 30 days of the site's own analytics, shaped for SEO. */
function useTraffic() {
  const analytics = useAnalytics(30);
  return useMemo(() => {
    const days = analytics.data?.current ?? [];
    const referrers = mergeCounts(days.map((day) => day.referrers));
    const sessions = days.reduce(
      (sum, day) => sum + (day.sessions ?? Object.values(day.referrers).reduce((a, b) => a + b, 0)),
      0,
    );
    const byKind = new Map<SourceKind, number>();
    for (const row of referrers)
      byKind.set(sourceKind(row.key), (byKind.get(sourceKind(row.key)) ?? 0) + row.value);
    const engines = referrers
      .filter((row) => sourceKind(row.key) === "Search")
      .map((row) => ({ ...row, label: engineName(row.key) }));
    const assistants = referrers
      .filter((row) => sourceKind(row.key) === "AI assistants")
      .map((row) => ({ ...row, label: engineName(row.key) }));
    const viewsList = mergeCounts(days.map((day) => day.pages));
    const views = new Map(viewsList.map((row) => [row.key.replace(/\/+$/, "") || "/", row.value]));
    const entries = mergeCounts(days.map((day) => day.entries ?? {}));
    const engagement = new Map<string, { n: number; seconds: number; scroll: number }>();
    for (const day of days)
      for (const [path, value] of Object.entries(day.engagement ?? {})) {
        const current = engagement.get(path) ?? { n: 0, seconds: 0, scroll: 0 };
        engagement.set(path, {
          n: current.n + value.n,
          seconds: current.seconds + value.seconds,
          scroll: current.scroll + value.scroll,
        });
      }
    return {
      loading: analytics.isLoading,
      hasData: days.some((day) => day.views > 0),
      sessions,
      totalViews: days.reduce((sum, day) => sum + day.views, 0),
      byKind,
      engines,
      assistants,
      views,
      entries,
      engagement,
      searches: mergeCounts(days.map((day) => day.searches ?? {})),
      missing: mergeCounts(days.map((day) => day.missing ?? {})),
      /** Visits from search engines per day, oldest first. */
      searchByDay: days.map((day) => ({
        date: day.date,
        value: Object.entries(day.referrers)
          .filter(([key]) => sourceKind(key) === "Search")
          .reduce((sum, [, n]) => sum + n, 0),
      })),
    };
  }, [analytics.data, analytics.isLoading]);
}

/* ---------------------------------------------------------- overview -- */

const scoreTone = (score: number) =>
  score >= 90
    ? "text-emerald-700 bg-emerald-50 ring-emerald-200"
    : score >= 70
      ? "text-amber-800 bg-amber-50 ring-amber-200"
      : "text-rose-700 bg-rose-50 ring-rose-200";
const scoreText = (score: number) =>
  score >= 90 ? "text-emerald-600" : score >= 50 ? "text-amber-600" : "text-rose-600";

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

function OverviewTab({
  result,
  traffic,
  onIssue,
  onTab,
}: {
  result: AuditResult;
  traffic: Traffic;
  onIssue: (key: string) => void;
  onTab: (tab: Tab) => void;
}) {
  const { pages } = result;
  const count = (level: Check["level"]) =>
    pages.reduce(
      (sum, page) => sum + page.checks.filter((check) => check.level === level).length,
      0,
    );
  const errors = count("error");
  const warnings = count("warning");
  const withSchema = pages.filter(
    (page) => page.schemaTypes.length && !page.schemaGaps.length,
  ).length;
  const orphans = pages.filter((page) => page.checks.some((check) => check.id === "orphan")).length;
  const common = commonIssues(pages).slice(0, 7);
  const search = traffic.byKind.get("Search") ?? 0;
  const ai = traffic.byKind.get("AI assistants") ?? 0;
  const home = speedFor(savedSpeed(), speedUrl("/", defaultBase()), "mobile");

  return (
    <>
      <section
        aria-label="SEO overview"
        className="grid overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04)] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
      >
        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <span className={cn(scoreText(result.score))}>
              <ScoreRing score={result.score} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.75rem] font-medium text-slate-500">SEO health</p>
              <p className="text-[1.05rem] font-semibold leading-tight text-slate-900">
                {result.score >= 90
                  ? "Excellent"
                  : result.score >= 70
                    ? "Good, with fixes to make"
                    : "Needs attention"}
              </p>
              <ScoreBands pages={pages} />
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-100 sm:grid-cols-4">
            <Fact
              label="Pages checked"
              value={pages.length}
              hint={`${pages.reduce((sum, page) => sum + page.words, 0).toLocaleString()} words`}
            />
            <Fact
              label="Problems"
              value={errors}
              hint={errors ? "Fix these first" : "None found"}
              tone={errors ? "red" : "default"}
            />
            <Fact
              label="Improvements"
              value={warnings}
              hint="Smaller wins"
              tone={warnings ? "amber" : "default"}
            />
            <Fact
              label="Rich results ready"
              value={`${pages.length ? Math.round((withSchema / pages.length) * 100) : 0}%`}
              hint={`${withSchema} of ${pages.length} pages`}
            />
          </dl>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {result.site.map((check) => (
              <a
                key={check.id}
                href={check.href}
                target="_blank"
                rel="noreferrer"
                title={check.detail}
                className={cn(
                  "inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.74rem] font-medium ring-1 ring-inset",
                  check.ok
                    ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                    : "bg-rose-50 text-rose-700 ring-rose-200",
                )}
              >
                {check.ok ? (
                  <CheckCircle2 className="size-3.5 shrink-0" />
                ) : (
                  <XCircle className="size-3.5 shrink-0" />
                )}
                <span className="shrink-0">{check.label}</span>
                <span className="truncate font-normal opacity-75">· {check.detail}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-100 p-4 lg:border-l lg:border-t-0">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[0.8rem] font-semibold text-slate-900">Fix next</p>
            <p className="text-[0.72rem] text-slate-400">Biggest wins first. Click to see pages.</p>
          </div>
          {common.length ? (
            <ul className="mt-2 space-y-1">
              {common.map(({ check, pages: n }) => (
                <li key={`${check.level}:${check.id}`}>
                  <button
                    type="button"
                    onClick={() => onIssue(`${check.level}:${check.id}`)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[0.82rem] transition-colors hover:bg-slate-50"
                  >
                    {check.level === "error" ? (
                      <AlertOctagon className="size-4 shrink-0 text-rose-600" />
                    ) : (
                      <TriangleAlert className="size-4 shrink-0 text-amber-600" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-slate-900">
                        {ISSUE_NAMES[check.id] ?? check.label}
                      </span>
                      <span className="block truncate text-[0.74rem] text-slate-500">
                        {check.detail ?? check.label}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[0.72rem] font-medium tabular-nums text-slate-600">
                      {n} page{n === 1 ? "" : "s"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-[0.82rem] font-medium text-emerald-800">
              <CheckCircle2 className="size-4" /> No problems on any page.
            </p>
          )}
        </div>
      </section>

      <section aria-label="Signals" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Signal
          icon={<Search className="size-4" />}
          label="Visits from search (30 days)"
          value={traffic.loading ? "…" : search.toLocaleString()}
          hint={
            traffic.sessions
              ? `${Math.round((search / traffic.sessions) * 100)}% of ${traffic.sessions.toLocaleString()} visits${traffic.engines[0] ? ` · mostly ${traffic.engines[0].label}` : ""}`
              : "No visits recorded yet"
          }
          onClick={() => onTab("traffic")}
        />
        <Signal
          icon={<Bot className="size-4" />}
          label="Visits from AI assistants"
          value={traffic.loading ? "…" : ai.toLocaleString()}
          hint={
            traffic.assistants.length
              ? traffic.assistants
                  .slice(0, 3)
                  .map((row) => `${row.label} ${row.value}`)
                  .join(" · ")
              : "ChatGPT, Perplexity, Gemini, Claude, Copilot"
          }
          onClick={() => onTab("traffic")}
        />
        <Signal
          icon={<Link2 className="size-4" />}
          label="Link health"
          value={
            result.broken.length + orphans === 0 ? "Clean" : `${result.broken.length + orphans}`
          }
          tone={result.broken.length || orphans ? "red" : "green"}
          hint={
            result.broken.length || orphans
              ? `${result.broken.length} broken link${result.broken.length === 1 ? "" : "s"} · ${orphans} page${orphans === 1 ? "" : "s"} nothing links to`
              : "No broken links or orphan pages"
          }
          onClick={() => onTab("links")}
        />
        <Signal
          icon={<Gauge className="size-4" />}
          label="Home page speed (mobile)"
          value={home ? `${home.scores.performance}` : "—"}
          {...(home
            ? {
                tone:
                  home.scores.performance >= 90
                    ? ("green" as const)
                    : home.scores.performance >= 50
                      ? ("amber" as const)
                      : ("red" as const),
              }
            : {})}
          hint={
            home ? `Tested ${timeAgo(home.at)}` : "Not tested yet. Open Speed to run Google’s test."
          }
          onClick={() => onTab("speed")}
        />
      </section>

      <KeywordMap pages={pages} competing={result.competing} />
    </>
  );
}

function Signal({
  icon,
  label,
  value,
  hint,
  tone = "default",
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint: string;
  tone?: "default" | "green" | "amber" | "red";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition-colors hover:border-slate-300"
    >
      <span className="flex items-center gap-2 text-[0.76rem] font-medium text-slate-500">
        <span className="grid size-7 place-items-center rounded-lg bg-slate-100 text-slate-600">
          {icon}
        </span>
        {label}
        <ArrowRight className="ml-auto size-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500" />
      </span>
      <span
        className={cn(
          "mt-2 text-[1.5rem] font-semibold leading-none tabular-nums tracking-tight",
          tone === "green"
            ? "text-emerald-700"
            : tone === "amber"
              ? "text-amber-700"
              : tone === "red"
                ? "text-rose-700"
                : "text-slate-900",
        )}
      >
        {value}
      </span>
      <span className="mt-1.5 line-clamp-2 text-[0.74rem] text-slate-500">{hint}</span>
    </button>
  );
}

/** Which page targets each keyword, and where it's actually used. */
function KeywordMap({
  pages,
  competing,
}: {
  pages: PageAudit[];
  competing: AuditResult["competing"];
}) {
  const rows = pages
    .filter((page) => page.keywords[0] && page.status === 200)
    .map((page) => ({ page, keyword: page.keywords[0]! }))
    .sort(
      (a, b) =>
        a.keyword.name.localeCompare(b.keyword.name) || a.page.path.localeCompare(b.page.path),
    );
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 12);
  if (!rows.length) return null;
  const placed = (keyword: PageAudit["keywords"][number]) =>
    [keyword.inTitle, keyword.inDescription, keyword.inH1, keyword.inBody >= 2].filter(Boolean)
      .length;
  return (
    <Panel
      flush
      title="Keyword targeting"
      subtitle="Each page’s main search phrase and where it appears. Strong pages use it in all four places."
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-[0.8rem]">
          <thead className="border-b border-slate-100 text-[0.7rem] font-medium text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Keyword</th>
              <th className="px-2 py-2 font-medium">Page</th>
              <th className="px-2 py-2 text-center font-medium">Title</th>
              <th className="px-2 py-2 text-center font-medium">Description</th>
              <th className="px-2 py-2 text-center font-medium">H1</th>
              <th className="px-2 py-2 text-center font-medium">In content</th>
              <th className="px-4 py-2 text-right font-medium">Strength</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map(({ page, keyword }) => {
              const rivals = competing.find((entry) => entry.pages.includes(page.path));
              const strength = placed(keyword);
              return (
                <tr key={page.path}>
                  <td className="px-4 py-2">
                    <span className="font-medium text-slate-900">{keyword.phrase}</span>
                    {rivals ? (
                      <span
                        className="ml-1.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[0.68rem] font-medium text-amber-800 ring-1 ring-inset ring-amber-200"
                        title={`Also the main keyword of ${rivals.pages.filter((path) => path !== page.path).join(", ")}`}
                      >
                        shared by {rivals.pages.length}
                      </span>
                    ) : null}
                  </td>
                  <td className="max-w-[16rem] truncate px-2 py-2 text-slate-600">
                    <a
                      href={page.path}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-brand"
                    >
                      {page.path}
                    </a>
                  </td>
                  <Mark ok={keyword.inTitle} />
                  <Mark ok={keyword.inDescription} />
                  <Mark ok={keyword.inH1} />
                  <td className="px-2 py-2 text-center tabular-nums">
                    <span className={keyword.inBody >= 2 ? "text-emerald-700" : "text-amber-700"}>
                      {keyword.inBody}×
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <span className="ml-auto flex w-16 gap-0.5" title={`${strength} of 4`}>
                      {[0, 1, 2, 3].map((index) => (
                        <span
                          key={index}
                          className={cn(
                            "h-1.5 flex-1 rounded-full",
                            index < strength
                              ? strength >= 4
                                ? "bg-emerald-500"
                                : strength >= 2
                                  ? "bg-amber-400"
                                  : "bg-rose-500"
                              : "bg-slate-200",
                          )}
                        />
                      ))}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > 12 ? (
        <button
          type="button"
          onClick={() => setAll((value) => !value)}
          className="w-full border-t border-slate-100 px-4 py-2 text-[0.78rem] font-medium text-brand hover:bg-slate-50"
        >
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </button>
      ) : null}
    </Panel>
  );
}

function Mark({ ok }: { ok: boolean }) {
  return (
    <td className="px-2 py-2 text-center">
      {ok ? (
        <CheckCircle2 className="mx-auto size-4 text-emerald-600" aria-label="Yes" />
      ) : (
        <XCircle className="mx-auto size-4 text-slate-300" aria-label="No" />
      )}
    </td>
  );
}

/* ------------------------------------------------------------- pages -- */

type StatusFilter = "all" | "errors" | "warnings" | "good";

function PagesTab({
  result,
  views,
  issue,
  onIssue,
  onSpeed,
}: {
  result: AuditResult;
  views: Map<string, number>;
  issue: string | null;
  onIssue: (key: string | null) => void;
  onSpeed: (path: string) => void;
}) {
  const [group, setGroup] = useState("All");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [sort, setSort] = useState<"score" | "views" | "path">("score");
  const pages = result.pages;
  const groups = useMemo(
    () => ["All", ...GROUP_ORDER.filter((name) => pages.some((page) => page.group === name))],
    [pages],
  );
  const count = (page: PageAudit, level: Check["level"]) =>
    page.checks.filter((check) => check.level === level).length;

  const shown = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return pages
      .filter((page) => group === "All" || page.group === group)
      .filter(
        (page) => !issue || page.checks.some((check) => `${check.level}:${check.id}` === issue),
      )
      .filter((page) =>
        status === "errors"
          ? count(page, "error") > 0
          : status === "warnings"
            ? count(page, "warning") > 0
            : status === "good"
              ? page.score >= 90
              : true,
      )
      .filter((page) =>
        terms.every((term) =>
          `${page.name} ${page.path} ${page.title} ${page.description}`
            .toLowerCase()
            .includes(term),
        ),
      )
      .sort((a, b) =>
        sort === "views"
          ? (views.get(b.path) ?? 0) - (views.get(a.path) ?? 0)
          : sort === "path"
            ? a.path.localeCompare(b.path)
            : a.score - b.score || a.path.localeCompare(b.path),
      );
  }, [pages, group, status, query, issue, sort, views]);

  return (
    <div className="min-w-0 lg:min-h-0 lg:flex-1">
      <Panel
        fill
        flush
        title={
          <span className="flex flex-wrap items-center gap-2">
            Pages{" "}
            <span className="text-[0.75rem] font-normal text-slate-500">
              {shown.length} of {pages.length}
            </span>
            {issue ? (
              <button
                type="button"
                onClick={() => onIssue(null)}
                className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[0.72rem] font-medium text-brand-ink hover:bg-brand/15"
              >
                {ISSUE_NAMES[issue.split(":")[1] ?? ""] ?? "Filtered"}{" "}
                <XCircle className="size-3" />
              </button>
            ) : null}
          </span>
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
              <input
                className={cn(inputClass, "h-8 min-h-8 w-44 py-1 pl-8 text-sm")}
                placeholder="Find a page"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Find a page"
              />
            </label>
            <Segmented
              label="Status"
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: "All" },
                { value: "errors", label: "Problems" },
                { value: "warnings", label: "Improvements" },
                { value: "good", label: "Good" },
              ]}
            />
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              aria-label="Sort pages"
              className={cn(inputClass, "h-8 min-h-8 w-auto py-1 text-sm")}
            >
              <option value="score">Lowest score first</option>
              <option value="views">Most visited first</option>
              <option value="path">By address</option>
            </select>
          </div>
        }
      >
        <div className="sticky top-0 z-[1] overflow-x-auto border-b border-slate-100 bg-white px-3 py-2 [scrollbar-width:thin]">
          <Segmented
            label="Page group"
            value={group}
            onChange={setGroup}
            options={groups.map((value) => ({
              value,
              label: `${value} ${value === "All" ? pages.length : pages.filter((page) => page.group === value).length}`,
            }))}
          />
        </div>
        {shown.length ? (
          <ul className="divide-y divide-slate-100">
            {shown.map((page) => (
              <PageRowItem
                key={page.path}
                page={page}
                views={views.get(page.path)}
                open={open === page.path}
                onToggle={() => setOpen(open === page.path ? null : page.path)}
                onSpeed={() => onSpeed(page.path)}
              />
            ))}
          </ul>
        ) : (
          <div className="p-4">
            <Empty title="No pages match" icon={<Search className="size-5" />}>
              Try another filter or search.
            </Empty>
          </div>
        )}
      </Panel>
    </div>
  );
}

function AuditProgress({ progress }: { progress: { done: number; total: number } }) {
  const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 4;
  return (
    <div className="mx-auto max-w-md py-10 text-center">
      <Loader2 className="mx-auto size-6 animate-spin text-brand" />
      <p className="mt-3 text-sm font-medium text-slate-800">
        {progress.total
          ? `Checking page ${progress.done} of ${progress.total}…`
          : "Reading the sitemaps…"}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Each page is loaded the way Google loads it, then every internal link is followed.
      </p>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-brand transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function ScoreRing({ score, size = "md" }: { score: number; size?: "sm" | "md" }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center",
        size === "sm" ? "size-12" : "size-14",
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
        className={cn("font-bold tabular-nums", size === "sm" ? "text-[0.9rem]" : "text-[1.05rem]")}
      >
        {score}
      </span>
    </span>
  );
}

/** Google's desktop result: titles cut at ~580px, descriptions at ~920px. */
function SerpPreview({ page }: { page: PageAudit }) {
  return (
    <div className="min-w-0 max-w-[600px]">
      <p className="truncate text-[0.72rem] text-slate-600">
        rightanglesolutionsinc.com
        <span className="text-slate-400">
          {page.path === "/" ? "" : page.path.replace(/\//g, " › ").replace(/^ › /, " › ")}
        </span>
      </p>
      <p className="truncate font-[Arial,sans-serif] text-[1.1rem] leading-snug text-[#1a0dab]">
        {page.title || <em className="text-rose-600">No title</em>}
      </p>
      <p className="line-clamp-2 font-[Arial,sans-serif] text-[0.82rem] leading-snug text-slate-600">
        {page.description || (
          <em className="text-rose-600">No description: Google will pick text from the page.</em>
        )}
      </p>
    </div>
  );
}

function ScoreBands({ pages }: { pages: PageAudit[] }) {
  const bands = [
    {
      label: "90+",
      count: pages.filter((page) => page.score >= 90).length,
      color: "bg-emerald-500",
    },
    {
      label: "70–89",
      count: pages.filter((page) => page.score >= 70 && page.score < 90).length,
      color: "bg-amber-400",
    },
    {
      label: "Under 70",
      count: pages.filter((page) => page.score < 70).length,
      color: "bg-rose-500",
    },
  ];
  const total = Math.max(1, pages.length);
  return (
    <div className="mt-2">
      <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
        {bands.map((band) =>
          band.count ? (
            <span
              key={band.label}
              className={band.color}
              style={{ width: `${(band.count / total) * 100}%` }}
            />
          ) : null,
        )}
      </div>
      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[0.72rem] text-slate-500">
        {bands.map((band) => (
          <span key={band.label} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", band.color)} />
            {band.count} page{band.count === 1 ? "" : "s"} scoring {band.label}
          </span>
        ))}
      </p>
    </div>
  );
}

function Fact({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint: string;
  tone?: "default" | "amber" | "red" | "green";
}) {
  return (
    <div className="min-w-0 bg-white px-3 py-2.5">
      <dt className="truncate text-[0.72rem] font-medium text-slate-500">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 text-[1.3rem] font-semibold leading-none tabular-nums tracking-tight",
          tone === "red"
            ? "text-rose-700"
            : tone === "amber"
              ? "text-amber-800"
              : tone === "green"
                ? "text-emerald-700"
                : "text-slate-900",
        )}
      >
        {value}
      </dd>
      <dd className="mt-1 truncate text-[0.7rem] text-slate-500">{hint}</dd>
    </div>
  );
}

/** A pixel width against what Google shows: green up to the limit, amber past it. */
function WidthMeter({
  label,
  px,
  max,
  chars,
}: {
  label: string;
  px: number;
  max: number;
  chars: number;
}) {
  const ok = px > 0 && px <= max;
  const scale = max * 1.2;
  return (
    <span
      className="block min-w-0"
      title={`${label}: ${chars} characters, ${px}px of ${max}px Google shows`}
    >
      <span className="flex items-baseline justify-between gap-2 text-[0.68rem]">
        <span className="text-slate-500">{label}</span>
        <span className={cn("tabular-nums", ok ? "text-slate-500" : "font-medium text-amber-700")}>
          {chars || "—"}
          <span className="text-slate-400"> chars</span>
        </span>
      </span>
      <span className="relative mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100">
        <span
          className="absolute inset-y-0 left-0 bg-emerald-100"
          style={{ width: `${(max / scale) * 100}%` }}
        />
        <span
          className={cn(
            "absolute inset-y-0 left-0 rounded-full",
            ok ? "bg-emerald-500" : "bg-amber-400",
          )}
          style={{ width: `${Math.min(100, (px / scale) * 100)}%` }}
        />
      </span>
    </span>
  );
}

function PageRowItem({
  page,
  views,
  open,
  onToggle,
  onSpeed,
}: {
  page: PageAudit;
  views: number | undefined;
  open: boolean;
  onToggle: () => void;
  onSpeed: () => void;
}) {
  const issues = page.checks.filter((check) => check.level !== "pass");
  const errors = issues.filter((check) => check.level === "error").length;
  const warnings = issues.length - errors;
  return (
    <li className={cn(open && "bg-slate-50/70")}>
      <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="grid min-w-0 flex-1 grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 text-left lg:grid-cols-[2.5rem_minmax(0,1fr)_8rem_8rem_4.5rem_8.5rem_1rem]"
        >
          <span
            className={cn(
              "grid size-10 place-items-center rounded-lg text-[0.9rem] font-bold tabular-nums ring-1 ring-inset",
              scoreTone(page.score),
            )}
            title="Page score out of 100"
          >
            {page.score}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[0.86rem] font-semibold text-slate-900">
              {page.name}
            </span>
            <span className="block truncate text-[0.74rem] text-slate-500">{page.path}</span>
          </span>
          <span className="hidden lg:block">
            <WidthMeter label="Title" px={page.titlePx} max={TITLE_PX} chars={page.title.length} />
          </span>
          <span className="hidden lg:block">
            <WidthMeter
              label="Description"
              px={page.descriptionPx}
              max={DESC_PX}
              chars={page.description.length}
            />
          </span>
          <span className="hidden text-right lg:block" title="Page views in the last 30 days">
            <span className="block text-[0.86rem] font-semibold tabular-nums text-slate-800">
              {views?.toLocaleString() ?? "0"}
            </span>
            <span className="block text-[0.66rem] text-slate-400">views</span>
          </span>
          <span className="flex flex-wrap justify-end gap-1 lg:justify-start">
            {errors ? (
              <Pill tone="red">
                {errors} problem{errors === 1 ? "" : "s"}
              </Pill>
            ) : null}
            {warnings ? <Pill tone="amber">{warnings} to improve</Pill> : null}
            {!issues.length ? <Pill tone="green">All pass</Pill> : null}
          </span>
          <ChevronDown
            className={cn(
              "hidden size-4 text-slate-400 transition-transform lg:block",
              open && "rotate-180",
            )}
          />
        </button>
        <a
          href={page.path}
          target="_blank"
          rel="noreferrer"
          title="View page"
          aria-label={`View ${page.name}`}
          className="hidden size-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 sm:grid"
        >
          <ExternalLink className="size-3.5" />
        </a>
      </div>
      {open ? <PageDetail page={page} onSpeed={onSpeed} /> : null}
    </li>
  );
}

function PageDetail({ page, onSpeed }: { page: PageAudit; onSpeed: () => void }) {
  const order: Check["level"][] = ["error", "warning", "pass"];
  const checks = [...page.checks].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  const facts: [string, ReactNode][] = [
    ["Words", `${page.words.toLocaleString()} · reading ease ${page.readability}/100`],
    ["Sections (H2)", page.h2],
    [
      "Images",
      `${page.images}${page.imagesNoAlt ? ` · ${page.imagesNoAlt} without alt` : ""}${page.imagesNoSize ? ` · ${page.imagesNoSize} unsized` : ""}`,
    ],
    ["Links in", `${page.inbound} pages (${page.inboundContent} from content)`],
    ["Links out", `${page.internalLinks} internal · ${page.externalLinks} external`],
    ["Structured data", page.schemaTypes.join(", ") || "None"],
    ["Response", `${page.ms} ms · ${Math.round(page.bytes / 1024)} KB HTML`],
    ["Canonical", page.canonical || "—"],
  ];
  return (
    <div className="grid gap-4 border-t border-slate-100 px-3 pb-4 pt-3 sm:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pl-[4.25rem]">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 lg:col-span-2">
        <div className="min-w-0 flex-1">
          <p className="mb-1.5 text-[0.7rem] font-medium text-slate-400">Google preview</p>
          <SerpPreview page={page} />
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={onSpeed}>
            <Gauge className="size-3.5" /> Test speed
          </Button>
          <a
            href={page.path}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[0.8rem] font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="size-3.5" /> View page
          </a>
        </div>
      </div>
      <ul className="space-y-1.5">
        {checks.map((check) => (
          <li key={check.id + check.label} className="flex items-start gap-2 text-[0.82rem]">
            {check.level === "error" ? (
              <AlertOctagon className="mt-0.5 size-4 shrink-0 text-rose-600" />
            ) : check.level === "warning" ? (
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            )}
            <span className="min-w-0">
              <span
                className={cn(
                  check.level === "pass" ? "text-slate-600" : "font-medium text-slate-900",
                )}
              >
                {check.label}
              </span>
              {check.detail ? (
                <span className="block break-words text-[0.75rem] text-slate-500">
                  {check.detail}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      <div className="min-w-0 space-y-3">
        {page.keywords.length ? (
          <div>
            <p className="mb-1 text-[0.74rem] font-medium text-slate-500">Target keywords</p>
            <ul className="space-y-1">
              {page.keywords.map((keyword, index) => (
                <li
                  key={keyword.phrase}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.78rem]"
                >
                  <span
                    className={cn("font-medium", index === 0 ? "text-slate-900" : "text-slate-600")}
                  >
                    {keyword.phrase}
                    {index === 0 ? (
                      <span className="ml-1 text-[0.68rem] text-slate-400">main</span>
                    ) : null}
                  </span>
                  {(
                    [
                      ["Title", keyword.inTitle],
                      ["Desc.", keyword.inDescription],
                      ["H1", keyword.inH1],
                    ] as const
                  ).map(([label, ok]) => (
                    <span
                      key={label}
                      className={cn(
                        "rounded px-1.5 py-px text-[0.68rem] ring-1 ring-inset",
                        ok
                          ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                          : "bg-white text-slate-400 ring-slate-200",
                      )}
                    >
                      {label}
                    </span>
                  ))}
                  <span className="text-[0.7rem] tabular-nums text-slate-500">
                    {keyword.inBody}× in content
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {page.topPhrases.length ? (
          <div>
            <p className="mb-1 text-[0.74rem] font-medium text-slate-500">
              What the page talks about most
            </p>
            <div className="flex flex-wrap gap-1">
              {page.topPhrases.map((item) => (
                <span
                  key={item.phrase}
                  className="rounded-full bg-white px-2 py-0.5 text-[0.72rem] text-slate-700 ring-1 ring-inset ring-slate-200"
                >
                  {item.phrase} <span className="tabular-nums text-slate-400">{item.count}</span>
                </span>
              ))}
            </div>
          </div>
        ) : null}
        <dl className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-[0.78rem]">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-slate-500">{label}</dt>
              <dd className="break-words text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>
        {page.outline.length > 1 ? (
          <details className="rounded-lg border border-slate-200 bg-white text-[0.76rem]">
            <summary className="cursor-pointer select-none px-3 py-2 font-medium text-slate-600 hover:text-slate-900">
              Heading outline ({page.outline.length})
            </summary>
            <ol className="max-h-60 space-y-0.5 overflow-y-auto border-t border-slate-100 px-3 py-2">
              {page.outline.map(([level, text], index) => (
                <li
                  key={`${index}-${text}`}
                  className="truncate text-slate-700"
                  style={{ paddingLeft: `${(level - 1) * 0.9}rem` }}
                >
                  <span className="mr-1.5 font-mono text-[0.66rem] text-slate-400">H{level}</span>
                  {text}
                </li>
              ))}
            </ol>
          </details>
        ) : null}
        {page.ogImage ? (
          <figure className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <img
              src={page.ogImage}
              alt=""
              loading="lazy"
              className="aspect-[1.91/1] w-full object-cover"
            />
            <figcaption className="px-3 py-2">
              <span className="block text-[0.68rem] uppercase text-slate-400">
                rightanglesolutionsinc.com
              </span>
              <span className="block truncate text-[0.8rem] font-semibold text-slate-900">
                {page.ogTitle || page.title}
              </span>
              <span className="block truncate text-[0.74rem] text-slate-500">
                {page.ogDescription || page.description}
              </span>
            </figcaption>
          </figure>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- links -- */

function LinksTab({ result }: { result: AuditResult }) {
  const { pages, broken, unlisted } = result;
  const live = pages.filter((page) => page.status === 200);
  const orphans = live.filter((page) => page.checks.some((check) => check.id === "orphan"));
  const weak = live.filter((page) =>
    page.checks.some((check) => check.id === "few-links" && check.level === "warning"),
  );
  const strongest = [...live].sort((a, b) => b.inboundContent - a.inboundContent).slice(0, 8);
  const totalLinks = live.reduce((sum, page) => sum + page.contentLinks.length, 0);
  const known = new Set(pages.map((page) => page.path));

  /** Likely pages to link from: the parent section, then pages in the same group. */
  const suggest = (page: PageAudit) => {
    const parent = page.path.split("/").slice(0, -1).join("/") || "/";
    const picks = [
      ...(known.has(parent) && parent !== page.path ? [parent] : []),
      ...live
        .filter(
          (other) =>
            other.group === page.group &&
            other.path !== page.path &&
            !other.contentLinks.includes(page.path),
        )
        .sort((a, b) => b.inbound - a.inbound)
        .map((other) => other.path),
    ];
    return [...new Set(picks)].slice(0, 3);
  };

  return (
    <>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-200 sm:grid-cols-5">
        <Fact
          label="Links in page content"
          value={totalLinks.toLocaleString()}
          hint={`${(totalLinks / Math.max(1, live.length)).toFixed(1)} per page`}
        />
        <Fact
          label="Broken links"
          value={broken.length}
          hint={broken.length ? "Visitors hit a dead end" : "None"}
          tone={broken.length ? "red" : "green"}
        />
        <Fact
          label="Orphan pages"
          value={orphans.length}
          hint={orphans.length ? "Nothing links to them" : "None"}
          tone={orphans.length ? "red" : "green"}
        />
        <Fact
          label="Weakly linked"
          value={weak.length}
          hint="Only reached from menus"
          tone={weak.length ? "amber" : "green"}
        />
        <Fact
          label="Not in sitemap"
          value={unlisted.length}
          hint={unlisted.length ? "Linked but unlisted" : "All listed"}
          tone={unlisted.length ? "amber" : "green"}
        />
      </dl>

      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
        <Panel
          flush
          title="Broken links"
          subtitle="Internal links that return an error. Fix the link or add a redirect."
        >
          {broken.length ? (
            <ul className="divide-y divide-slate-100">
              {broken.map((link) => (
                <li key={link.href} className="px-4 py-2.5 text-[0.82rem]">
                  <p className="flex items-center gap-2">
                    <Link2Off className="size-4 shrink-0 text-rose-600" />
                    <span className="min-w-0 flex-1 truncate font-mono text-[0.78rem] text-slate-900">
                      {link.href}
                    </span>
                    <Pill tone="red">{link.status || "No response"}</Pill>
                  </p>
                  <p className="mt-1 pl-6 text-[0.74rem] text-slate-500">
                    Linked from {link.from.slice(0, 4).join(", ")}
                    {link.from.length > 4 ? ` and ${link.from.length - 4} more` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <AllClear text="Every internal link loads." />
          )}
        </Panel>

        <Panel
          flush
          title="Pages that need more links"
          subtitle="Google ranks pages higher when related pages link to them from their content."
        >
          {orphans.length || weak.length ? (
            <ul className="divide-y divide-slate-100">
              {[...orphans, ...weak].map((page) => {
                const picks = suggest(page);
                const orphan = orphans.includes(page);
                return (
                  <li key={page.path} className="px-4 py-2.5 text-[0.82rem]">
                    <p className="flex items-center gap-2">
                      {orphan ? (
                        <AlertOctagon className="size-4 shrink-0 text-rose-600" />
                      ) : (
                        <TriangleAlert className="size-4 shrink-0 text-amber-600" />
                      )}
                      <a
                        href={page.path}
                        target="_blank"
                        rel="noreferrer"
                        className="min-w-0 flex-1 truncate font-medium text-slate-900 hover:text-brand"
                      >
                        {page.name}
                      </a>
                      <span className="shrink-0 text-[0.72rem] tabular-nums text-slate-500">
                        {page.inbound} in · {page.inboundContent} from content
                      </span>
                    </p>
                    {picks.length ? (
                      <p className="mt-1 pl-6 text-[0.74rem] text-slate-500">
                        Link to it from: {picks.join(", ")}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <AllClear text="Every page is linked from the content of at least two others." />
          )}
        </Panel>

        <Panel
          flush
          title="Most linked pages"
          subtitle="The pages your own content points to most. These carry the most weight."
        >
          <ul className="divide-y divide-slate-100">
            {strongest.map((page) => (
              <li key={page.path} className="flex items-center gap-3 px-4 py-2 text-[0.82rem]">
                <span className="min-w-0 flex-1 truncate text-slate-800">{page.name}</span>
                <span className="w-24 shrink-0">
                  <span className="block h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full rounded-full bg-brand"
                      style={{
                        width: `${(page.inboundContent / Math.max(1, strongest[0]?.inboundContent ?? 1)) * 100}%`,
                      }}
                    />
                  </span>
                </span>
                <span className="w-8 shrink-0 text-right tabular-nums text-slate-600">
                  {page.inboundContent}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          flush
          title="Linked pages missing from the sitemap"
          subtitle="They load, but Google isn’t told about them. Add them, or mark them noindex."
        >
          {unlisted.length ? (
            <ul className="divide-y divide-slate-100">
              {unlisted.slice(0, 30).map((item) => (
                <li key={item.path} className="px-4 py-2 text-[0.82rem]">
                  <a
                    href={item.path}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[0.78rem] text-slate-900 hover:text-brand"
                  >
                    {item.path}
                  </a>
                  <span className="ml-2 text-[0.72rem] text-slate-500">
                    from {item.from.length} page{item.from.length === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <AllClear text="Every linked page is in the sitemap." />
          )}
        </Panel>
      </div>
    </>
  );
}

function AllClear({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 px-4 py-4 text-[0.82rem] font-medium text-emerald-800">
      <CheckCircle2 className="size-4" /> {text}
    </p>
  );
}

/* ------------------------------------------------------------- speed -- */

const isLocal = (host: string) => /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(host);
/** Speed tests need a public address: this site when it's public, else the main domain. */
const defaultBase = () =>
  typeof window !== "undefined" && !isLocal(window.location.hostname)
    ? window.location.origin
    : SITE_URL;
const speedUrl = (path: string, base: string) =>
  `${base.replace(/\/+$/, "")}${path === "/" ? "/" : path}`;

const RATING_TONE: Record<Rating, string> = {
  good: "text-emerald-700 bg-emerald-50 ring-emerald-200",
  average: "text-amber-800 bg-amber-50 ring-amber-200",
  poor: "text-rose-700 bg-rose-50 ring-rose-200",
};
const RATING_LABEL: Record<Rating, string> = {
  good: "Good",
  average: "Needs work",
  poor: "Poor",
};

function SpeedTab({
  pages,
  path,
  onPath,
}: {
  pages: PageAudit[];
  path: string;
  onPath: (path: string) => void;
}) {
  const bases = useMemo(() => {
    const list = [defaultBase(), SITE_URL];
    return [...new Set(list)];
  }, []);
  const [base, setBase] = useState(bases[0]!);
  const [strategy, setStrategy] = useState<Strategy>("mobile");
  const [saved, setSaved] = useState(() => (typeof window === "undefined" ? {} : savedSpeed()));
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<SpeedError | null>(null);
  const url = speedUrl(path, base);
  const result = speedFor(saved, url, strategy);
  const local = typeof window !== "undefined" && isLocal(window.location.hostname);
  const options = pages.length
    ? pages.filter((page) => page.status === 200).map((page) => page.path)
    : ["/"];

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const next = await runPageSpeed(url, strategy);
      saveSpeed(next, url);
      setSaved(savedSpeed());
    } catch (cause) {
      setError(
        cause instanceof SpeedError ? cause : new SpeedError("The speed test failed.", "failed"),
      );
    } finally {
      setRunning(false);
    }
  };

  const history = Object.values(saved)
    .filter((entry) => entry.strategy === strategy)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);

  return (
    <>
      <Panel
        title="Google PageSpeed Insights"
        subtitle="Google’s own speed and quality test, the same one behind Core Web Vitals in search rankings."
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[14rem] flex-1">
            <span className="mb-1 block text-[0.74rem] font-medium text-slate-600">Page</span>
            <select
              value={path}
              onChange={(event) => onPath(event.target.value)}
              className={cn(inputClass, "h-9 min-h-9 py-1 text-sm")}
            >
              {options.map((option) => (
                <option key={option} value={option}>
                  {option === "/" ? "Home (/)" : `${pageLabel(option)} (${option})`}
                </option>
              ))}
            </select>
          </label>
          {bases.length > 1 ? (
            <label>
              <span className="mb-1 block text-[0.74rem] font-medium text-slate-600">Site</span>
              <select
                value={base}
                onChange={(event) => setBase(event.target.value)}
                className={cn(inputClass, "h-9 min-h-9 w-auto py-1 text-sm")}
              >
                {bases.map((option) => (
                  <option key={option} value={option}>
                    {option.replace(/^https?:\/\//, "")}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div>
            <span className="mb-1 block text-[0.74rem] font-medium text-slate-600">Device</span>
            <Segmented
              label="Device"
              value={strategy}
              onChange={setStrategy}
              options={[
                {
                  value: "mobile",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Smartphone className="size-3.5" /> Phone
                    </span>
                  ),
                },
                {
                  value: "desktop",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Monitor className="size-3.5" /> Desktop
                    </span>
                  ),
                },
              ]}
            />
          </div>
          <Button onClick={() => void run()} disabled={running}>
            {running ? <Loader2 className="size-4 animate-spin" /> : <Gauge className="size-4" />}
            {running ? "Testing… (up to a minute)" : result ? "Test again" : "Run speed test"}
          </Button>
        </div>
        <p className="mt-2 truncate text-[0.74rem] text-slate-500">
          Tests {url}
          {local ? " (this preview isn’t public, so Google tests the live domain)" : ""}
        </p>
        {error ? (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[0.8rem] text-amber-900 ring-1 ring-inset ring-amber-200">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {error.message}
          </p>
        ) : null}
        {!PAGESPEED_KEY ? <KeySetup /> : null}
      </Panel>

      {result ? <SpeedReport result={result} /> : null}

      {history.length > 1 ? (
        <Panel
          flush
          title="Recent tests"
          subtitle={`${strategy === "mobile" ? "Phone" : "Desktop"} results saved in this browser.`}
        >
          <ul className="divide-y divide-slate-100">
            {history.map((entry) => {
              const entryPath = new URL(entry.url).pathname;
              return (
                <li key={entry.url + entry.at}>
                  <button
                    type="button"
                    onClick={() => onPath(entryPath.replace(/\/+$/, "") || "/")}
                    className="flex w-full items-center gap-3 px-4 py-2 text-left text-[0.82rem] hover:bg-slate-50"
                  >
                    <span
                      className={cn(
                        "w-9 shrink-0 text-center font-bold tabular-nums",
                        scoreText(entry.scores.performance),
                      )}
                    >
                      {entry.scores.performance}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-slate-800">{entry.url}</span>
                    <span className="hidden shrink-0 gap-3 text-[0.72rem] text-slate-500 sm:flex">
                      <span>SEO {entry.scores.seo}</span>
                      <span>Access. {entry.scores.accessibility}</span>
                    </span>
                    <span className="shrink-0 text-[0.72rem] text-slate-400">
                      {timeAgo(entry.at)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}

function KeySetup() {
  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[0.8rem] text-slate-700">
      <p className="flex items-center gap-2 font-semibold text-slate-900">
        <KeyRound className="size-4 text-brand" /> Add a free Google API key for speed tests
      </p>
      <ol className="mt-1.5 list-decimal space-y-0.5 pl-5">
        <li>
          In{" "}
          <a
            href="https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-brand underline"
          >
            Google Cloud
          </a>
          , enable the PageSpeed Insights API.
        </li>
        <li>
          Under Credentials, create an API key. Restrict it to your website addresses and that API.
        </li>
        <li>
          Add it as{" "}
          <code className="rounded bg-white px-1 font-mono text-[0.74rem]">
            VITE_PAGESPEED_API_KEY
          </code>{" "}
          in .env and in Netlify’s environment variables, then redeploy.
        </li>
      </ol>
    </div>
  );
}

function SpeedReport({ result }: { result: SpeedResult }) {
  const scores: [string, number][] = [
    ["Performance", result.scores.performance],
    ["SEO", result.scores.seo],
    ["Accessibility", result.scores.accessibility],
    ["Best practices", result.scores.bestPractices],
  ];
  const core = result.field?.vitals.filter((item) => ["lcp", "inp", "cls"].includes(item.id)) ?? [];
  const passes = core.length === 3 && core.every((item) => item.rating === "good");
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="grid min-w-0 content-start gap-4">
        <section className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgb(15_23_42/0.04)] sm:grid-cols-4">
          {scores.map(([label, value]) => (
            <div key={label} className="flex flex-col items-center gap-1.5 text-center">
              <span className={scoreText(value)}>
                <ScoreRing score={value} />
              </span>
              <span className="text-[0.78rem] font-medium text-slate-700">{label}</span>
            </div>
          ))}
        </section>

        <Panel
          title="Real visitors (Core Web Vitals)"
          subtitle={
            result.field
              ? `Chrome users over the last 28 days, ${result.field.scope === "page" ? "on this page" : "across the whole site (this page has too few visits to report alone)"}.`
              : "Google doesn’t have enough Chrome visits to this site yet. Lab results below."
          }
          action={
            result.field ? (
              <Pill tone={passes ? "green" : "amber"} dot>
                {passes ? "Passes Core Web Vitals" : "Doesn’t pass yet"}
              </Pill>
            ) : undefined
          }
        >
          {result.field ? (
            <VitalGrid vitals={result.field.vitals} />
          ) : (
            <p className="text-[0.8rem] text-slate-500">
              Field data appears once enough people visit the site in Chrome. Until then, the lab
              test is the best guide.
            </p>
          )}
        </Panel>

        <Panel
          title="Lab test"
          subtitle={`A simulated ${result.strategy === "mobile" ? "mid-range phone on 4G" : "desktop"} load, ${timeAgo(result.at)}.`}
        >
          <VitalGrid vitals={result.lab} />
        </Panel>

        <Panel
          flush
          title="Biggest speed fixes"
          subtitle="What Lighthouse found, by time it would save."
        >
          {result.fixes.length ? (
            <ul className="divide-y divide-slate-100">
              {result.fixes.map((fix) => (
                <li key={fix.id} className="flex items-center gap-3 px-4 py-2.5 text-[0.82rem]">
                  <TriangleAlert className="size-4 shrink-0 text-amber-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-slate-900">{fix.title}</span>
                    {fix.display ? (
                      <span className="block text-[0.74rem] text-slate-500">{fix.display}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[0.72rem] font-medium tabular-nums text-amber-800">
                    ~{(fix.savingsMs / 1000).toFixed(1)} s
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <AllClear text="No significant speed fixes found." />
          )}
        </Panel>
      </div>
      {result.screenshot ? (
        <figure className="self-start overflow-hidden rounded-xl border border-slate-200 bg-white">
          <img
            src={result.screenshot}
            alt="How the page looked when Google finished loading it"
            className="w-full object-contain"
          />
          <figcaption className="border-t border-slate-100 px-3 py-2 text-[0.72rem] text-slate-500">
            What Google saw when the page finished loading
          </figcaption>
        </figure>
      ) : null}
    </div>
  );
}

function VitalGrid({ vitals }: { vitals: Vital[] }) {
  return (
    <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {vitals.map((item) => (
        <div
          key={item.id}
          className={cn("rounded-lg px-3 py-2.5 ring-1 ring-inset", RATING_TONE[item.rating])}
        >
          <dt className="flex items-center justify-between gap-2 text-[0.72rem] font-medium opacity-80">
            <span>{item.label}</span>
            <span className="font-mono uppercase">{item.id}</span>
          </dt>
          <dd className="mt-0.5 flex items-baseline justify-between gap-2">
            <span className="text-[1.2rem] font-semibold tabular-nums">{item.display}</span>
            <span className="text-[0.72rem] font-medium">{RATING_LABEL[item.rating]}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ----------------------------------------------------------- traffic -- */

const KIND_COLOR: Record<SourceKind, string> = {
  Search: "bg-brand",
  "AI assistants": "bg-violet-500",
  Social: "bg-sky-400",
  "Other sites": "bg-amber-400",
  Campaigns: "bg-emerald-500",
  Direct: "bg-slate-300",
};

function TrafficTab({ traffic, pages }: { traffic: Traffic; pages: PageAudit[] }) {
  if (traffic.loading) return <Loading label="Loading visits…" />;
  if (!traffic.hasData)
    return (
      <Empty title="No visits recorded yet" icon={<Search className="size-5" />}>
        Search traffic appears here as soon as people find the site. It comes from the site’s own
        privacy-friendly analytics, with no cookies.
      </Empty>
    );
  const kinds = (Object.keys(KIND_COLOR) as SourceKind[]).map((kind) => ({
    kind,
    value: traffic.byKind.get(kind) ?? 0,
  }));
  const total = Math.max(
    1,
    kinds.reduce((sum, row) => sum + row.value, 0),
  );
  const scoreOf = new Map(pages.map((page) => [page.path, page.score]));
  const unvisited = pages.filter(
    (page) => page.status === 200 && !(traffic.views.get(page.path) ?? 0),
  );
  const maxDay = Math.max(1, ...traffic.searchByDay.map((day) => day.value));

  return (
    <>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-200 sm:grid-cols-4">
        <Fact
          label="Visits (30 days)"
          value={traffic.sessions.toLocaleString()}
          hint={`${traffic.totalViews.toLocaleString()} page views`}
        />
        <Fact
          label="From search engines"
          value={(traffic.byKind.get("Search") ?? 0).toLocaleString()}
          hint={`${Math.round(((traffic.byKind.get("Search") ?? 0) / total) * 100)}% of visits`}
        />
        <Fact
          label="From AI assistants"
          value={(traffic.byKind.get("AI assistants") ?? 0).toLocaleString()}
          hint={traffic.assistants[0] ? `Mostly ${traffic.assistants[0].label}` : "None yet"}
        />
        <Fact
          label="Pages with no visits"
          value={unvisited.length}
          hint={`of ${pages.filter((page) => page.status === 200).length} in the sitemap`}
          tone={unvisited.length > pages.length / 2 ? "amber" : "default"}
        />
      </dl>

      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
        <Panel title="Where visits come from" subtitle="The first page of each visit, by source.">
          <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
            {kinds.map((row) =>
              row.value ? (
                <span
                  key={row.kind}
                  className={KIND_COLOR[row.kind]}
                  style={{ width: `${(row.value / total) * 100}%` }}
                  title={`${row.kind}: ${row.value}`}
                />
              ) : null,
            )}
          </div>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-[0.8rem] sm:grid-cols-2">
            {kinds.map((row) => (
              <li key={row.kind} className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-full", KIND_COLOR[row.kind])} />
                <span className="flex-1 text-slate-700">{row.kind}</span>
                <span className="tabular-nums text-slate-900">{row.value.toLocaleString()}</span>
                <span className="w-10 text-right tabular-nums text-slate-400">
                  {Math.round((row.value / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
          {traffic.engines.length || traffic.assistants.length ? (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-1.5 text-[0.74rem] font-medium text-slate-500">
                Search engines and AI assistants
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[...traffic.engines, ...traffic.assistants].map((row) => (
                  <span
                    key={row.key}
                    className="rounded-full bg-slate-50 px-2.5 py-1 text-[0.76rem] text-slate-700 ring-1 ring-inset ring-slate-200"
                    title={row.key}
                  >
                    {row.label} <span className="font-semibold tabular-nums">{row.value}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-1.5 text-[0.74rem] font-medium text-slate-500">
              Search visits per day
            </p>
            <div
              className="flex h-16 items-end gap-px"
              role="img"
              aria-label="Search visits per day, last 30 days"
            >
              {traffic.searchByDay.map((day) => (
                <span
                  key={day.date}
                  className="flex-1 rounded-t-sm bg-brand/70"
                  style={{
                    height: `${Math.max(day.value ? 6 : 2, (day.value / maxDay) * 100)}%`,
                    opacity: day.value ? 1 : 0.25,
                  }}
                  title={`${day.date}: ${day.value}`}
                />
              ))}
            </div>
          </div>
        </Panel>

        <Panel
          flush
          title="Top landing pages"
          subtitle="Where visits start, with time on page and how far people scroll."
        >
          <ul className="divide-y divide-slate-100">
            {traffic.entries.slice(0, 12).map((row) => {
              const path = row.key.replace(/\/+$/, "") || "/";
              const engaged = traffic.engagement.get(row.key) ?? traffic.engagement.get(path);
              const score = scoreOf.get(path);
              return (
                <li key={row.key} className="flex items-center gap-3 px-4 py-2 text-[0.8rem]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-800">
                      {pageLabel(path)}
                    </span>
                    <span className="block truncate text-[0.72rem] text-slate-500">
                      {path}
                      {engaged?.n
                        ? ` · ${Math.round(engaged.seconds / engaged.n)}s on page · ${Math.round(engaged.scroll / engaged.n)}% scrolled`
                        : ""}
                    </span>
                  </span>
                  {score !== undefined ? (
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold tabular-nums ring-1 ring-inset",
                        scoreTone(score),
                      )}
                      title="SEO score"
                    >
                      {score}
                    </span>
                  ) : null}
                  <span className="w-10 shrink-0 text-right font-semibold tabular-nums text-slate-900">
                    {row.value}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          flush
          title="What visitors searched for on the site"
          subtitle="Their own words: ideas for page titles, headings and new pages."
        >
          {traffic.searches.length ? (
            <ul className="divide-y divide-slate-100">
              {traffic.searches.slice(0, 15).map((row) => (
                <li key={row.key} className="flex items-center gap-3 px-4 py-2 text-[0.8rem]">
                  <Search className="size-3.5 shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1 truncate text-slate-800">{row.key}</span>
                  <span className="tabular-nums text-slate-600">{row.value}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-4 text-[0.8rem] text-slate-500">No site searches yet.</p>
          )}
        </Panel>

        <Panel
          flush
          title="Missing pages visitors hit"
          subtitle="Addresses that returned “page not found”. Redirect the ones that matter."
        >
          {traffic.missing.length ? (
            <ul className="divide-y divide-slate-100">
              {traffic.missing.slice(0, 15).map((row) => (
                <li key={row.key} className="flex items-center gap-3 px-4 py-2 text-[0.8rem]">
                  <Link2Off className="size-3.5 shrink-0 text-rose-500" />
                  <span className="min-w-0 flex-1 truncate font-mono text-[0.76rem] text-slate-800">
                    {row.key}
                  </span>
                  <span className="tabular-nums text-slate-600">{row.value}×</span>
                </li>
              ))}
            </ul>
          ) : (
            <AllClear text="No visitor has hit a missing page." />
          )}
        </Panel>
      </div>

      {unvisited.length ? (
        <Panel
          flush
          title="Pages nobody visited in 30 days"
          subtitle="Usually a sign Google isn’t showing them yet. Strengthen their titles, links and content."
        >
          <ul className="grid gap-x-6 px-4 py-2 text-[0.8rem] sm:grid-cols-2 xl:grid-cols-3">
            {unvisited.map((page) => (
              <li key={page.path} className="flex items-center gap-2 py-1">
                <span
                  className={cn(
                    "shrink-0 rounded px-1 text-[0.68rem] font-semibold tabular-nums ring-1 ring-inset",
                    scoreTone(page.score),
                  )}
                >
                  {page.score}
                </span>
                <a
                  href={page.path}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 truncate text-slate-700 hover:text-brand"
                >
                  {page.name}
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}
