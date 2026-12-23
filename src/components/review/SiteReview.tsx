/**
 * The client website review (/site-review). Two sections:
 *
 * - Pages: every page as a live thumbnail. Open one to see the real page at
 *   any screen size, box anything that should change ("Mark an edit": a
 *   screenshot plus a note), and approve it. Also the site-wide header and
 *   footer, every image, and every link.
 * - Edits: everything marked or noted, with the RAS team's replies.
 *
 * Everything is saved on the server and collected in /admin › Launch readiness.
 */
import {
  ArrowRight,
  CheckCircle2,
  PenLine,
  Crop,
  Download,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Loader2,
  Menu,
  MessagesSquare,
  PanelsTopLeft,
  Search,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  feedbackKind,
  NOT_FOUND_SAMPLE,
  PAGE_LABELS,
  REVIEW_GROUPS,
  feedbackRef,
  groupFor,
  isPending,
} from "@/data/site-review";
import { saveReviewInventory } from "@/lib/review-api";
import { cn } from "@/lib/utils";
import { listPages, scanChrome, scanPage, type PageScan } from "./review-extract";
import { progressOf, type Progress } from "./review-model";
import { ReviewFeedback } from "./ReviewFeedback";
import { ReviewPage } from "./ReviewPage";
import {
  ComposerProvider,
  LiveThumb,
  NamePrompt,
  StatusDot,
  download,
  sectionsToText,
  timeAgo,
} from "./ReviewParts";
import { grantReviewAccess } from "./ReviewModeButton";
import { KIND_STYLE } from "./review-kinds";
import { ChromeView, LinksView, MediaLibrary, SiteFeedback, type Chrome } from "./ReviewSitewide";
import { ReviewProvider, useReview } from "./useReview";

export type ReviewMode = "pages" | "edits";
export type ReviewView = "chrome" | "media" | "links";
export type ReviewSearch = {
  mode?: ReviewMode | undefined;
  page?: string | undefined;
  view?: ReviewView | undefined;
};
type PageFilter = "all" | "todo" | "changes" | "approved";

const SITE_VIEWS: { id: ReviewView; label: string; icon: typeof LayoutGrid }[] = [
  { id: "chrome", label: "Header & footer", icon: PanelsTopLeft },
  { id: "media", label: "All images & media", icon: ImageIcon },
  { id: "links", label: "All links", icon: Link2 },
];

const titleFor = (path: string, scan: PageScan | undefined) =>
  path === NOT_FOUND_SAMPLE
    ? "Page not found screen"
    : (PAGE_LABELS[path] ?? scan?.name ?? path.split("/").pop()!.replace(/-/g, " "));

export function SiteReview(props: {
  search: ReviewSearch;
  navigate: (search: ReviewSearch) => void;
}) {
  // This browser has the review link: offer review mode on the live site too.
  useEffect(() => grantReviewAccess(), []);
  return (
    <ReviewProvider>
      <ComposerProvider>
        <Shell {...props} />
        <NamePrompt />
      </ComposerProvider>
    </ReviewProvider>
  );
}

function Shell({
  search,
  navigate,
}: {
  search: ReviewSearch;
  navigate: (search: ReviewSearch) => void;
}) {
  const review = useReview();
  const { decisions, feedback } = review;
  const [pages, setPages] = useState<string[]>([]);
  const [scans, setScans] = useState<Record<string, PageScan>>({});
  const [chrome, setChrome] = useState<Chrome | null>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<string | undefined>();
  const [filter, setFilter] = useState<PageFilter>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  // Focus: hide the page list so the live preview gets the full width (remembered).
  const [focus, setFocusState] = useState(false);
  useEffect(() => {
    setFocusState(window.localStorage.getItem("ras-review-focus") === "1");
  }, []);
  const setFocus = useCallback((value: boolean) => {
    setFocusState(value);
    window.localStorage.setItem("ras-review-focus", value ? "1" : "0");
  }, []);

  // Find every page, then read them a few at a time (the open page first).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const list = await listPages(NOT_FOUND_SAMPLE);
      const ordered = REVIEW_GROUPS.flatMap((group) =>
        list.filter((path) => groupFor(path).id === group.id),
      );
      if (cancelled) return;
      setPages(ordered);
      void scanChrome().then((value) => !cancelled && setChrome(value));
      const queue = [...ordered];
      if (search.page && queue.includes(search.page))
        queue.unshift(...queue.splice(queue.indexOf(search.page), 1));
      const worker = async () => {
        while (queue.length && !cancelled) {
          const path = queue.shift()!;
          try {
            const scan = await scanPage(path);
            if (!cancelled) setScans((current) => ({ ...current, [path]: scan }));
          } catch {
            /* shown as still loading */
          }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read the site once
  }, []);

  const scanList = useMemo(
    () => pages.map((path) => scans[path]).filter((scan): scan is PageScan => Boolean(scan)),
    [pages, scans],
  );
  const loading = !pages.length || scanList.length < pages.length;
  const progress = useMemo(
    () => progressOf(pages, decisions, feedback),
    [pages, decisions, feedback],
  );
  const title = useCallback((path: string) => titleFor(path, scans[path]), [scans]);

  // Tell the dashboard which pages the site has (for its totals), once per visit.
  const reported = useRef(false);
  useEffect(() => {
    if (loading || reported.current) return;
    reported.current = true;
    void saveReviewInventory({
      data: {
        pages: pages.map((path) => ({
          path,
          title: titleFor(path, scans[path]).slice(0, 200),
          facts: 0,
          items: 0,
        })),
        facts: 0,
        items: 0,
      },
    }).catch(() => {
      /* the dashboard falls back to its own counts */
    });
  }, [loading, pages, scans]);

  const mode: ReviewMode = search.mode ?? "pages";
  const go = useCallback(
    (next: ReviewSearch) => {
      setMenuOpen(false);
      navigate(next);
      window.scrollTo({ top: 0 });
    },
    [navigate],
  );
  const openPage = useCallback(
    (path: string) => {
      setFound(undefined);
      setQuery("");
      go({ mode: "pages", page: path });
    },
    [go],
  );

  const matches = (path: string) => {
    const status = decisions.pages[path]?.status;
    if (filter === "todo") return !status;
    if (filter === "changes") return status === "changes";
    if (filter === "approved") return status === "approved";
    return true;
  };
  const counts: Record<PageFilter, number> = {
    all: pages.length,
    todo: progress.pages.todo,
    changes: progress.pages.changes,
    approved: progress.pages.approved,
  };
  const index = search.page ? pages.indexOf(search.page) : -1;
  const nextToReview = (from: number) => {
    for (let step = 1; step <= pages.length; step++) {
      const path = pages[(from + step + pages.length) % pages.length]!;
      if (!decisions.pages[path] && path !== search.page) return path;
    }
    return null;
  };
  const openEdits = (path: string) =>
    feedback.filter((item) => item.path === path && isPending(item)).length;

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2) return [];
    return scanList.flatMap((scan) =>
      scan.sections.flatMap((section) =>
        section.blocks
          .filter((block) => block.text.toLowerCase().includes(term))
          .map((block) => ({ path: scan.path, section: section.label, text: block.text })),
      ),
    );
  }, [query, scanList]);

  const exportReport = () => {
    const lines = [
      "RIGHT ANGLE SOLUTIONS — WEBSITE REVIEW REPORT",
      `Exported ${new Date().toLocaleString("en-US")} by ${review.reviewer || "(no name)"}`,
      `Pages approved: ${progress.pages.approved} of ${progress.pages.total} (${progress.percent}%)`,
      `Needs changes: ${progress.pages.changes} · To review: ${progress.pages.todo}`,
      `Edits: ${progress.edits.open} open, ${progress.edits.resolved} resolved`,
      "",
      "PAGES",
      ...pages.map((path) => {
        const mark = decisions.pages[path];
        return `  ${mark ? (mark.status === "approved" ? "[✓]" : "[!]") : "[ ]"} ${title(path)} (${path})${
          mark
            ? ` — ${mark.status === "approved" ? "approved" : "needs changes"} by ${mark.by}`
            : ""
        }`;
      }),
      "",
      "EDITS",
      ...(feedback.length
        ? feedback.map(
            (item) =>
              `\n${feedbackRef(item.number)} [${item.status.toUpperCase()}] ${
                feedbackKind(item.kind).label
              }${item.shot ? " (marked on the page)" : ""} — ${item.path === "site" ? "Whole website" : `${title(item.path)} (${item.path})`}\n  By ${item.by}, ${new Date(item.at).toLocaleString("en-US")}${
                item.quote ? `\n  About: “${item.quote}”` : ""
              }${item.shot ? `\n  Screenshot: ${window.location.origin}${item.shot}` : ""}\n  ${item.body.replace(/\n/g, "\n  ")}${item.response ? `\n  RAS reply: ${item.response}` : ""}`,
          )
        : ["  (none)"]),
    ];
    download(`RAS website review ${new Date().toISOString().slice(0, 10)}.txt`, lines.join("\n"));
  };

  const downloadText = () => {
    const parts = [
      "RIGHT ANGLE SOLUTIONS — ALL WEBSITE TEXT",
      `Captured ${new Date().toLocaleString("en-US")} from ${window.location.origin}`,
      chrome?.header
        ? `==== SITE HEADER (every page) ====\n\n${sectionsToText(chrome.header.sections)}`
        : "",
      chrome?.footer
        ? `==== SITE FOOTER (every page) ====\n\n${sectionsToText(chrome.footer.sections)}`
        : "",
      ...scanList.map(
        (scan) =>
          `==== ${title(scan.path).toUpperCase()} — ${scan.path} ====\nPage title: ${scan.meta.title}\nDescription: ${scan.meta.description}\n\n${sectionsToText(scan.sections)}`,
      ),
    ];
    download("RAS website text.txt", parts.filter(Boolean).join("\n\n\n"));
  };

  const modes: { id: ReviewMode; label: string; icon: typeof LayoutGrid; badge: string }[] = [
    {
      id: "pages",
      label: "Pages",
      icon: LayoutGrid,
      badge: `${progress.pages.approved}/${progress.pages.total || "…"}`,
    },
    { id: "edits", label: "Edits", icon: MessagesSquare, badge: `${progress.edits.open}` },
  ];

  const pageList = (
    <nav aria-label="Pages" className="space-y-5 text-sm">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search all website text…"
          aria-label="Search all website text"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
        />
      </div>
      <button
        type="button"
        onClick={() => go({})}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-semibold",
          !search.page && !search.view && !query && mode === "pages"
            ? "bg-mist-soft text-brand-ink"
            : "text-slate-700 hover:bg-slate-100",
        )}
      >
        <LayoutGrid className="size-4 text-brand" /> All pages
        <span className="ml-auto text-xs font-medium tabular-nums text-slate-400">
          {progress.pages.approved}/{pages.length || "…"}
        </span>
      </button>
      {REVIEW_GROUPS.map((group) => {
        const items = pages.filter((path) => groupFor(path).id === group.id);
        if (!items.length) return null;
        const done = items.filter((path) => decisions.pages[path]?.status === "approved").length;
        return (
          <div key={group.id}>
            <p className="mb-1 flex items-center justify-between px-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-slate-400">
              {group.label}
              <span className="font-medium tracking-normal tabular-nums">
                {done}/{items.length}
              </span>
            </p>
            <ul className="space-y-px">
              {items.map((path) => {
                const active = search.page === path;
                const edits = openEdits(path);
                return (
                  <li key={path}>
                    <button
                      type="button"
                      onClick={() => openPage(path)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors",
                        active
                          ? "bg-mist-soft font-semibold text-brand-ink before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-brand"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      )}
                    >
                      <StatusDot status={decisions.pages[path]?.status} />
                      <span className="min-w-0 flex-1 truncate">{title(path)}</span>
                      {edits ? (
                        <span
                          className="rounded-full bg-rose-50 px-1.5 text-[0.66rem] font-semibold tabular-nums text-rose-700 ring-1 ring-inset ring-rose-200"
                          title={`${edits} open ${edits === 1 ? "edit" : "edits"}`}
                        >
                          {edits}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      <div>
        <p className="mb-1 px-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Across the site
        </p>
        <ul className="space-y-px">
          {SITE_VIEWS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => go({ mode: "pages", view: item.id })}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left",
                  search.view === item.id
                    ? "bg-mist-soft font-semibold text-brand-ink"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <item.icon className="size-4 shrink-0 text-brand" />
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );

  let content: ReactNode;
  if (mode === "edits") content = <ReviewFeedback titleOf={title} onOpenPage={openPage} />;
  else if (query.trim().length >= 2)
    content = (
      <SearchResults
        query={query.trim()}
        results={results}
        loading={loading}
        titleOf={title}
        onOpen={(path) => {
          const term = query.trim();
          openPage(path);
          setFound(term);
        }}
      />
    );
  else if (search.page)
    content = (
      <ReviewPage
        key={search.page}
        scan={scans[search.page]}
        title={title(search.page)}
        path={search.page}
        onOpenPage={openPage}
        prev={index > 0 ? pages[index - 1]! : null}
        next={index >= 0 && index < pages.length - 1 ? pages[index + 1]! : null}
        nextToReview={nextToReview(index)}
        nextTitle={(() => {
          const target =
            nextToReview(index) ?? (index < pages.length - 1 ? pages[index + 1] : undefined);
          return target ? title(target) : undefined;
        })()}
        position={{ index: index + 1, total: pages.length }}
        approved={progress.pages.approved}
        focus={focus}
        onFocus={setFocus}
        query={found}
      />
    );
  else if (search.view === "chrome")
    content = (
      <div className="space-y-5">
        <ChromeView chrome={chrome} />
        <SiteFeedback />
      </div>
    );
  else if (search.view === "media")
    content = <MediaLibrary scans={scanList} onOpenPage={openPage} />;
  else if (search.view === "links")
    content = <LinksView scans={scanList} pages={pages} onOpenPage={openPage} />;
  else
    content = (
      <Overview
        pages={pages.filter(matches)}
        allPages={pages}
        progress={progress}
        filter={filter}
        onFilter={setFilter}
        counts={counts}
        titleOf={title}
        nextUp={nextToReview(-1)}
        onOpenPage={openPage}
        onEdits={() => go({ mode: "edits" })}
        onDownloadText={downloadText}
        onExport={exportReport}
        loading={loading}
      />
    );

  return (
    <div className="min-h-screen bg-[#f6f7fb] pb-16 md:pb-0">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="flex h-16 items-center gap-3 px-3 sm:px-5">
          {mode === "pages" ? (
            <button
              type="button"
              className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open page list"
            >
              <Menu className="size-5" />
            </button>
          ) : null}
          <button type="button" onClick={() => go({})} className="flex shrink-0 items-center gap-3">
            <img src="/brand/ras-logo.svg" alt="Right Angle Solutions" className="h-9 w-auto" />
            <span className="hidden border-l border-slate-200 pl-3 text-left leading-tight sm:block">
              <span className="block text-[0.82rem] font-semibold text-slate-900">
                Website review
              </span>
              <span className="block text-[0.7rem] text-slate-500">Pre-launch</span>
            </span>
          </button>

          <nav
            aria-label="Review sections"
            className="mx-auto hidden items-center gap-1 rounded-xl bg-slate-100 p-1 md:flex"
          >
            {modes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id === "pages" ? {} : { mode: item.id })}
                aria-current={mode === item.id ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition",
                  mode === item.id
                    ? "bg-white text-brand-ink shadow-[0_1px_3px_rgb(15_23_42/0.12)]"
                    : "text-slate-500 hover:text-slate-900",
                )}
              >
                <item.icon className={cn("size-4", mode === item.id && "text-brand")} />
                {item.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[0.7rem] tabular-nums",
                    item.id === "edits" && progress.edits.open
                      ? "bg-rose-100 text-rose-700"
                      : "bg-slate-200/80 text-slate-600",
                  )}
                >
                  {item.badge}
                </span>
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3 md:ml-0">
            <SyncState />
            <div
              className="hidden items-center gap-2.5 border-l border-slate-200 pl-3 lg:flex"
              title="Pages approved"
            >
              <span className="text-right leading-none">
                <span className="block text-sm font-semibold tabular-nums text-slate-900">
                  {progress.percent}%
                </span>
                <span className="text-[0.66rem] text-slate-500">approved</span>
              </span>
              <SegmentBar progress={progress} className="w-24" />
            </div>
            <button
              type="button"
              onClick={review.changeName}
              className="inline-flex max-w-[12rem] items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-sm font-medium text-slate-700 shadow-sm hover:border-slate-300"
              title="Change reviewer name"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-[0.72rem] font-semibold uppercase text-white">
                {review.reviewer ? (
                  review.reviewer
                    .split(/\s+/)
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                ) : (
                  <UserRound className="size-3.5" />
                )}
              </span>
              <span className="hidden truncate sm:inline md:hidden xl:inline">
                {review.reviewer || "Add your name"}
              </span>
            </button>
          </div>
        </div>
        {review.error ? (
          <div className="flex items-center gap-2 bg-rose-600 px-4 py-2 text-sm text-white">
            <TriangleAlert className="size-4 shrink-0" />
            {review.error}
          </div>
        ) : null}
      </header>

      <div className="flex">
        {mode === "pages" && !(focus && search.page) ? (
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-72 shrink-0 overflow-y-auto border-r border-slate-200/80 bg-white px-3 py-4 lg:block">
            {pageList}
          </aside>
        ) : null}

        {menuOpen ? (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Page list"
          >
            <button
              type="button"
              className="absolute inset-0 bg-navy-deep/40 backdrop-blur-[1px]"
              onClick={() => setMenuOpen(false)}
              aria-label="Close"
            />
            <div className="absolute inset-y-0 left-0 w-[min(20rem,88vw)] overflow-y-auto bg-white px-3 py-4 shadow-xl">
              <div className="mb-3 flex items-center justify-between px-2">
                <p className="text-sm font-semibold text-slate-900">All pages</p>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="grid size-9 place-items-center rounded-lg hover:bg-slate-100"
                  aria-label="Close page list"
                >
                  <X className="size-5" />
                </button>
              </div>
              {pageList}
            </div>
          </div>
        ) : null}

        <main
          id="main"
          className={cn(
            "min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7",
            search.page && "py-4 lg:py-5",
          )}
        >
          <div className={cn(mode !== "pages" && "mx-auto max-w-4xl")}>{content}</div>
        </main>
      </div>

      {/* Phones: the two sections */}
      <nav
        aria-label="Review sections"
        className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-2 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => go(item.id === "pages" ? {} : { mode: item.id })}
            aria-current={mode === item.id ? "page" : undefined}
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 text-[0.72rem] font-semibold",
              mode === item.id ? "text-brand" : "text-slate-500",
            )}
          >
            <item.icon className="size-5" />
            {item.label}
            {item.id === "edits" && progress.edits.open ? (
              <span className="absolute right-[34%] top-2 grid min-w-4 place-items-center rounded-full bg-safety-red px-1 text-[0.6rem] text-white">
                {progress.edits.open}
              </span>
            ) : null}
            {mode === item.id ? (
              <span className="absolute inset-x-10 top-0 h-0.5 rounded-full bg-brand" />
            ) : null}
          </button>
        ))}
      </nav>
    </div>
  );
}

function SyncState() {
  const { saving, loading, data, syncedAt } = useReview();
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((value) => value + 1), 5_000);
    return () => clearInterval(timer);
  }, []);
  const seconds = syncedAt ? Math.max(0, Math.round((Date.now() - syncedAt) / 1000)) : null;
  const stale = seconds !== null && seconds > 30;
  return (
    <span
      className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 sm:inline-flex md:hidden xl:inline-flex"
      title={
        data?.storage === "memory"
          ? "Temporary storage (preview environment)"
          : `Everyone’s edits and approvals sync every few seconds${
              seconds !== null ? ` · updated ${seconds}s ago` : ""
            }`
      }
    >
      {saving || loading ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <span className="relative flex size-2">
          {!stale ? (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
          ) : null}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              stale ? "bg-amber-400" : "bg-emerald-500",
            )}
          />
        </span>
      )}
      {saving ? "Saving…" : loading ? "Loading…" : stale ? "Reconnecting…" : "Live"}
    </span>
  );
}

/** The latest approvals and edits from everyone, newest first. */
function LiveActivity({
  titleOf,
  onOpenPage,
}: {
  titleOf: (path: string) => string;
  onOpenPage: (path: string) => void;
}) {
  const { decisions, feedback } = useReview();
  const events = useMemo(() => {
    const list: { at: string; by: string; path: string; text: string; dot: string }[] = [];
    for (const [path, mark] of Object.entries(decisions.pages))
      list.push({
        at: mark.at,
        by: mark.by,
        path,
        text: mark.status === "approved" ? "approved" : "asked for changes on",
        dot: mark.status === "approved" ? "bg-emerald-500" : "bg-safety-red",
      });
    for (const item of feedback)
      list.push({
        at: item.at,
        by: item.by,
        path: item.path,
        text: `suggested “${feedbackKind(item.kind).label}” on`,
        dot: KIND_STYLE[item.kind].dot,
      });
    return list.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  }, [decisions, feedback]);
  if (!events.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <p className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-slate-500">
          <span className="size-1.5 rounded-full bg-emerald-500" /> Latest activity
        </p>
        <ul className="flex min-w-0 flex-1 flex-wrap gap-x-5 gap-y-1.5">
          {events.map((event, index) => (
            <li key={index} className="min-w-0">
              <button
                type="button"
                onClick={() => event.path !== "site" && onOpenPage(event.path)}
                className="flex max-w-[22rem] items-center gap-2 text-left text-[0.8rem] text-slate-600 hover:text-brand-ink"
              >
                <span className={cn("size-1.5 shrink-0 rounded-full", event.dot)} />
                <span className="truncate">
                  <strong className="font-semibold text-slate-800">{event.by.split(" ")[0]}</strong>{" "}
                  {event.text}{" "}
                  <strong className="font-semibold text-slate-800">
                    {event.path === "site" ? "the whole site" : titleOf(event.path)}
                  </strong>
                </span>
                <span className="shrink-0 text-slate-400">{timeAgo(event.at)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Approved (green), needs changes (red) and still to review (grey), as one bar. */
function SegmentBar({ progress, className }: { progress: Progress; className?: string }) {
  const { total, approved, changes } = progress.pages;
  const pct = (value: number) => (total ? `${(value / total) * 100}%` : "0%");
  return (
    <span
      className={cn("flex h-1.5 overflow-hidden rounded-full bg-slate-200", className)}
      aria-hidden="true"
    >
      <span
        className="bg-emerald-500 transition-[width] duration-500"
        style={{ width: pct(approved) }}
      />
      <span
        className="bg-safety-red transition-[width] duration-500"
        style={{ width: pct(changes) }}
      />
    </span>
  );
}

function FilterBar({
  filter,
  onFilter,
  counts,
}: {
  filter: PageFilter;
  onFilter: (filter: PageFilter) => void;
  counts: Record<PageFilter, number>;
}) {
  const options: [PageFilter, string, string][] = [
    ["all", "All", "bg-slate-400"],
    ["todo", "To review", "bg-slate-300"],
    ["changes", "Needs changes", "bg-safety-red"],
    ["approved", "Approved", "bg-emerald-500"],
  ];
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show pages">
      {options.map(([id, label, dot]) => (
        <button
          key={id}
          type="button"
          onClick={() => onFilter(id)}
          aria-pressed={filter === id}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.8rem] font-semibold transition",
            filter === id
              ? "border-brand-ink bg-brand-ink text-white"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900",
          )}
        >
          {id !== "all" ? <span className={cn("size-1.5 rounded-full", dot)} /> : null}
          {label}
          <span className={cn("tabular-nums", filter === id ? "text-white/70" : "text-slate-400")}>
            {counts[id]}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ Search -- */

function SearchResults({
  query,
  results,
  loading,
  titleOf,
  onOpen,
}: {
  query: string;
  results: { path: string; section: string; text: string }[];
  loading: boolean;
  titleOf: (path: string) => string;
  onOpen: (path: string) => void;
}) {
  const byPage = results.reduce<Record<string, typeof results>>((groups, result) => {
    (groups[result.path] ??= []).push(result);
    return groups;
  }, {});
  const mark = (text: string) => {
    const at = text.toLowerCase().indexOf(query.toLowerCase());
    if (at < 0) return text;
    return (
      <>
        {text.slice(0, at)}
        <mark className="rounded bg-yellow-200 px-0.5">{text.slice(at, at + query.length)}</mark>
        {text.slice(at + query.length)}
      </>
    );
  };
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="font-display text-[1.6rem] font-bold uppercase leading-tight text-brand-ink">
          “{query}”
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Found {results.length} {results.length === 1 ? "time" : "times"} on{" "}
          {Object.keys(byPage).length} {Object.keys(byPage).length === 1 ? "page" : "pages"}
          {loading ? " (still reading some pages…)" : ""}. Header and footer text is under “Header
          &amp; footer”.
        </p>
      </div>
      {Object.entries(byPage).map(([path, items]) => (
        <section key={path} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => onOpen(path)}
            className="flex w-full items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 text-left hover:bg-slate-100"
          >
            <span className="font-semibold text-brand-ink">{titleOf(path)}</span>
            <span className="font-mono text-xs text-brand">{path} →</span>
          </button>
          <ul className="divide-y divide-slate-100">
            {items.slice(0, 12).map((item, index) => (
              <li key={index} className="px-4 py-2.5 text-sm">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {item.section}
                </p>
                <p className="mt-0.5 text-slate-800">{mark(item.text)}</p>
              </li>
            ))}
            {items.length > 12 ? (
              <li className="px-4 py-2 text-xs text-slate-500">+ {items.length - 12} more</li>
            ) : null}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------- Overview -- */

function Overview({
  pages,
  allPages,
  progress,
  filter,
  onFilter,
  counts,
  titleOf,
  nextUp,
  onOpenPage,
  onEdits,
  onDownloadText,
  onExport,
  loading,
}: {
  pages: string[];
  allPages: string[];
  progress: Progress;
  filter: PageFilter;
  onFilter: (filter: PageFilter) => void;
  counts: Record<PageFilter, number>;
  titleOf: (path: string) => string;
  nextUp: string | null;
  onOpenPage: (path: string) => void;
  onEdits: () => void;
  onDownloadText: () => void;
  onExport: () => void;
  loading: boolean;
}) {
  const { decisions, feedback, reviewer } = useReview();
  const started = progress.pages.approved + progress.pages.changes > 0;
  const legend: { label: string; value: number; dot: string; onClick: () => void }[] = [
    {
      label: "Approved",
      value: progress.pages.approved,
      dot: "bg-emerald-500",
      onClick: () => onFilter("approved"),
    },
    {
      label: "Needs changes",
      value: progress.pages.changes,
      dot: "bg-safety-red",
      onClick: () => onFilter("changes"),
    },
    {
      label: "To review",
      value: progress.pages.todo,
      dot: "bg-slate-300",
      onClick: () => onFilter("todo"),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Readiness */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04),0_12px_32px_-24px_rgb(15_23_42/0.25)]">
        <span
          className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,var(--brand)_0%,var(--navy)_60%,var(--safety-red)_100%)]"
          aria-hidden="true"
        />
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-center lg:gap-10">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-brand">
              <span className="size-1.5 rounded-full bg-safety-red" /> Pre-launch review
            </p>
            <h1 className="mt-2 font-display text-[1.9rem] font-bold uppercase leading-[1.02] tracking-[0.01em] text-brand-ink sm:text-[2.25rem]">
              {reviewer ? `Welcome back, ${reviewer.split(" ")[0]}.` : "Review your new website."}
            </h1>
            <p className="mt-2 max-w-xl text-[0.95rem] leading-relaxed text-slate-600">
              Open any page to see it live. Box anything you’d change, remove or add to, then
              approve the page. You can also do it right on the website: press the small{" "}
              <PenLine className="inline size-3.5 align-[-2px] text-brand" /> “Suggest edits” tab on
              the right edge of the screen. Everything reaches Cardinal Consulting, your web
              developer, instantly.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {nextUp ? (
                <button
                  type="button"
                  onClick={() => onOpenPage(nextUp)}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_-10px_rgb(51_74_118/0.9)] transition hover:bg-brand-ink"
                >
                  {started ? "Continue with" : "Start with"} {titleOf(nextUp)}
                  <ArrowRight className="size-4" />
                </button>
              ) : allPages.length ? (
                <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  <CheckCircle2 className="size-4" /> Every page has been reviewed
                </span>
              ) : null}
              <button
                type="button"
                onClick={onExport}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <Download className="size-4" /> Report
              </button>
              <button
                type="button"
                onClick={onDownloadText}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
              >
                <FileText className="size-4" /> All text
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Launch readiness
                </p>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-[2.6rem] font-bold leading-none tabular-nums text-brand-ink">
                    {progress.percent}
                    <span className="text-[1.4rem] text-slate-400">%</span>
                  </span>
                  <span className="text-sm text-slate-500">
                    of {progress.pages.total || "…"} pages approved
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={onEdits}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-2 text-left ring-1 ring-inset transition",
                  progress.edits.open
                    ? "bg-rose-50 ring-rose-200 hover:bg-rose-100"
                    : "bg-white ring-slate-200 hover:bg-slate-50",
                )}
              >
                <span
                  className={cn(
                    "block font-display text-xl font-bold leading-none tabular-nums",
                    progress.edits.open ? "text-rose-700" : "text-brand-ink",
                  )}
                >
                  {progress.edits.open}
                </span>
                <span className="mt-0.5 block text-[0.7rem] font-semibold text-slate-500">
                  open {progress.edits.open === 1 ? "edit" : "edits"}
                </span>
              </button>
            </div>
            <SegmentBar progress={progress} className="mt-3.5 h-2" />
            <ul className="mt-3 flex flex-wrap justify-between gap-x-2 gap-y-1 sm:grid sm:grid-cols-3">
              {legend.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={item.onClick}
                    className="w-full rounded-md px-1 py-0.5 text-left hover:bg-white"
                  >
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-[0.72rem] font-medium text-slate-500">
                      <span className={cn("size-2 shrink-0 rounded-full", item.dot)} />
                      {item.label}
                    </span>
                    <span className="mt-0.5 block pl-3.5 text-sm font-semibold tabular-nums text-slate-900">
                      {item.value}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <LiveActivity titleOf={titleOf} onOpenPage={onOpenPage} />

      {/* Pages */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[1.35rem] font-bold uppercase tracking-[0.01em] text-brand-ink">
            All pages
          </h2>
          <p className="text-sm text-slate-500">
            Live previews of the website as it is right now. Open a page and use{" "}
            <span className="whitespace-nowrap font-semibold text-slate-700">
              <Crop className="inline size-3.5 align-[-2px] text-brand" /> Mark an edit
            </span>{" "}
            to box anything you’d change.
          </p>
        </div>
        <FilterBar filter={filter} onFilter={onFilter} counts={counts} />
      </div>
      {REVIEW_GROUPS.map((group) => {
        const items = pages.filter((path) => groupFor(path).id === group.id);
        if (!items.length) return null;
        return (
          <section key={group.id}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200/80 pb-2">
              <h3 className="text-[0.74rem] font-semibold uppercase tracking-[0.18em] text-slate-700">
                {group.label}
                <span className="ml-2 font-medium tracking-normal text-slate-400">
                  {items.length}
                </span>
              </h3>
              <span className="text-xs text-slate-500">{group.description}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {items.map((path) => {
                const mark = decisions.pages[path];
                const status = mark?.status;
                const open = feedback.filter(
                  (item) => item.path === path && isPending(item),
                ).length;
                return (
                  <button
                    key={path}
                    type="button"
                    onClick={() => onOpenPage(path)}
                    className="group overflow-hidden rounded-xl border border-slate-200/80 bg-white text-left shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_18px_40px_-24px_rgb(15_23_42/0.45)]"
                  >
                    <div className="relative">
                      <LiveThumb path={path} label={titleOf(path)} />
                      {status ? (
                        <span
                          className={cn(
                            "absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-semibold text-white shadow-sm",
                            status === "approved" ? "bg-emerald-600" : "bg-safety-red",
                          )}
                        >
                          {status === "approved" ? "Approved" : "Needs changes"}
                        </span>
                      ) : null}
                      {open ? (
                        <span className="absolute right-2.5 top-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[0.68rem] font-semibold text-rose-700 shadow-sm ring-1 ring-rose-200">
                          {open} {open === 1 ? "edit" : "edits"}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2.5 border-t border-slate-100 px-3.5 py-3">
                      <StatusDot status={status} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.92rem] font-semibold text-slate-900 group-hover:text-brand">
                          {titleOf(path)}
                        </p>
                        <p className="truncate text-[0.72rem] text-slate-500">
                          {mark
                            ? `${mark.status === "approved" ? "Approved" : "Changes requested"} by ${mark.by} · ${timeAgo(mark.at)}`
                            : path}
                        </p>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      {!pages.length && allPages.length ? (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          No pages match this filter.
        </p>
      ) : null}
    </div>
  );
}
