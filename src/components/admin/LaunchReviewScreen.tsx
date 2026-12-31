/**
 * /admin › Launch readiness: what clients do on the website review page
 * (/site-review). Pending edits (boxed screenshots plus a note), page
 * approvals and recent activity, so the team can work through it before launch.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Check,
  CircleDot,
  Crop,
  Download,
  ExternalLink,
  Hourglass,
  ImageOff,
  LayoutGrid,
  Loader2,
  LocateFixed,
  MapPin,
  MessagesSquare,
  PenLine,
  Monitor,
  Reply,
  Rocket,
  Search,
  Smartphone,
  StickyNote,
  Tablet,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  FEEDBACK_KINDS,
  REVIEW_PATH,
  editLink,
  feedbackRef,
  type FeedbackStatus,
  type ReviewFeedback,
  isPending,
} from "@/data/site-review";
import {
  deleteReviewFeedback,
  getReviewAdmin,
  resetReview,
  setReviewPageStatus,
  updateReviewFeedback,
} from "@/lib/review-api";
import { getPublicSettings, setReviewMode } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { useEditorName } from "./credentials-data";
import { Columns, Gauge, SegmentBar, TileMap } from "./charts";
import { VIZ, countByDay, dayLabel, lastDays } from "./chart-utils";
import {
  Button,
  CopyButton,
  Empty,
  Fill,
  Loading,
  PageHeader,
  Panel,
  Screen,
  Pill,
  Segmented,
  Tabs,
  inputClass,
  pageLabel,
  timeAgo,
  type PillTone,
} from "./kit";
import { saveFailed } from "./admin-feedback";
import { ReviewImageSwaps, useReviewSwapCount } from "./ReviewImageSwaps";

type ReviewData = Awaited<ReturnType<typeof getReviewAdmin>>;
const KEY = ["site-review-admin"] as const;

export function useLaunchReview() {
  return useQuery({ queryKey: KEY, queryFn: () => getReviewAdmin(), refetchInterval: 20_000 });
}

type Tab = "edits" | "pages" | "images" | "activity";

const isMarked = (item: ReviewFeedback) => Boolean(item.shot || item.spot);
const kindLabel = (item: ReviewFeedback) =>
  FEEDBACK_KINDS.find((kind) => kind.id === item.kind)?.label ?? "Edit";
const KIND_TONE: Record<ReviewFeedback["kind"], PillTone> = {
  change: "brand",
  fact: "amber",
  remove: "red",
  add: "green",
  question: "blue",
};
const kindTone = (item: ReviewFeedback): PillTone => KIND_TONE[item.kind] ?? "slate";
const DEVICE_LABEL: Record<string, string> = {
  desktop: "Desktop",
  laptop: "Laptop",
  tablet: "Tablet",
  phone: "Phone",
};
const reviewLink = (path: string) => `${REVIEW_PATH}?page=${encodeURIComponent(path)}`;

export function LaunchReviewScreen() {
  const { data, isLoading } = useLaunchReview();
  const [tab, setTab] = useState<Tab>("edits");
  if (isLoading || !data) return <Loading label="Loading launch readiness…" />;
  return <Readiness data={data} tab={tab} onTab={setTab} />;
}

/** Page review statuses, as the team and reviewers see them. */
const PAGE_STATES = [
  { value: "todo", label: "To review", color: VIZ.slate },
  { value: "changes", label: "Needs changes", color: VIZ.critical },
  { value: "approved", label: "Approved", color: VIZ.good },
] as const;
type PageState = (typeof PAGE_STATES)[number]["value"];
const pageState = (mark: { status: string } | undefined): PageState =>
  mark?.status === "approved" ? "approved" : mark?.status === "changes" ? "changes" : "todo";

/** Sets one or more pages' review status; the screen updates at once. */
function useSetPageStatus() {
  const client = useQueryClient();
  const [actor] = useEditorName();
  return useMutation({
    mutationFn: (vars: { paths: string[]; state: PageState }) =>
      setReviewPageStatus({
        data: {
          paths: vars.paths,
          status: vars.state === "todo" ? null : vars.state,
          by: actor && actor !== "Admin" ? actor : "Cardinal Consulting",
        },
      }),
    onMutate: async (vars) => {
      await client.cancelQueries({ queryKey: KEY });
      const before = client.getQueryData<ReviewData>(KEY);
      if (before) {
        const pages = { ...before.decisions.pages };
        const at = new Date().toISOString();
        for (const path of vars.paths) {
          if (vars.state === "todo") delete pages[path];
          else pages[path] = { status: vars.state, by: actor || "You", at };
        }
        client.setQueryData<ReviewData>(KEY, {
          ...before,
          decisions: { ...before.decisions, pages },
        });
      }
      return { before };
    },
    onError: (error, _vars, context) => {
      if (context?.before) client.setQueryData(KEY, context.before);
      saveFailed(error);
    },
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

function Readiness({
  data,
  tab,
  onTab,
}: {
  data: ReviewData;
  tab: Tab;
  onTab: (tab: Tab) => void;
}) {
  const { decisions, feedback, inventory } = data;
  const [editPage, setEditPage] = useState("all");
  const setPages = useSetPageStatus();
  const swaps = useReviewSwapCount();
  const titleOf = (path: string) =>
    path === "site"
      ? "Whole website"
      : (inventory?.pages.find((page) => page.path === path)?.title ?? pageLabel(path));

  const pagePaths = inventory?.pages.map((page) => page.path) ?? Object.keys(decisions.pages);
  const total = pagePaths.length;
  const approved = pagePaths.filter((path) => decisions.pages[path]?.status === "approved").length;
  const changes = pagePaths.filter((path) => decisions.pages[path]?.status === "changes").length;
  const todo = Math.max(0, total - approved - changes);
  const open = feedback.filter((item) => isPending(item));
  const resolved = feedback.filter((item) => item.status === "resolved").length;
  const percent = total ? Math.round((approved / total) * 100) : 0;
  const latest = [
    ...Object.values(decisions.pages).map((mark) => mark.at),
    ...feedback.map((item) => item.resolvedAt || item.at),
  ]
    .sort()
    .at(-1);

  // Pages still flagged "Needs changes" although every change on them is finished.
  const stale = pagePaths.filter(
    (path) =>
      decisions.pages[path]?.status === "changes" &&
      !feedback.some((item) => item.path === path && item.kind !== "question" && isPending(item)),
  );
  const showEdits = (path: string) => {
    setEditPage(path);
    onTab("edits");
  };

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const link = `${origin}${REVIEW_PATH}`;

  const exportReport = () => {
    const lines = [
      "RIGHT ANGLE SOLUTIONS — LAUNCH READINESS",
      `Exported ${new Date().toLocaleString("en-US")}`,
      `Pages: ${approved} of ${total} approved (${percent}%), ${changes} need changes, ${todo} to review`,
      `Edits: ${open.length} to do (${feedback.filter((item) => item.status === "in_progress").length} in progress), ${resolved} done, ${feedback.length - open.length - resolved} won’t change`,
      "",
      "EDITS",
      ...feedback.map((item) => {
        const where = item.spot
          ? `\n  Where: ${DEVICE_LABEL[item.spot.device] ?? item.spot.device} (${item.spot.width}px), ${Math.round(item.spot.y)}px down the page`
          : "";
        return `\n${feedbackRef(item.number)} [${statusLabel(item.status).toUpperCase()}] ${kindLabel(item)} — ${titleOf(
          item.path,
        )}${item.path !== "site" ? ` (${item.path})` : ""}\n  ${item.by}, ${new Date(
          item.at,
        ).toLocaleString(
          "en-US",
        )}${where}${item.shot ? `\n  Screenshot: ${origin}${item.shot}` : ""}${
          item.quote ? `\n  About: “${item.quote}”` : ""
        }${item.context ? `\n  Where: ${item.context.where}\n  To do: ${item.context.summary}` : ""}\n  Note: ${item.body.replace(/\n/g, "\n  ")}${item.response ? `\n  Reply: ${item.response}` : ""}`;
      }),
      "",
      "PAGES",
      ...(inventory?.pages ?? []).map((page) => {
        const mark = decisions.pages[page.path];
        return `  ${mark ? (mark.status === "approved" ? "[✓]" : "[!]") : "[ ]"} ${page.title} (${page.path})${
          mark ? ` — ${mark.by}` : ""
        }`;
      }),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `RAS launch readiness ${new Date().toISOString().slice(0, 10)}.txt`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <Screen>
      <PageHeader
        title="Launch readiness"
        description="Your team’s pre-launch review of the website: every requested edit (a marked screenshot with a note) and every page sign-off, in one place."
        actions={
          <>
            <CopyButton value={link} label="Copy review link" />
            <a
              href={REVIEW_PATH}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="size-4" /> Review page
            </a>
            <Button onClick={exportReport}>
              <Download className="size-4" /> Export
            </Button>
          </>
        }
      />

      {data.storage === "memory" ? (
        <p className="flex shrink-0 items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[0.8rem] text-amber-900">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          Temporary storage: review activity is kept until the server restarts.
        </p>
      ) : null}

      {/* Readiness at a glance */}
      <section
        aria-label="Readiness overview"
        className="grid shrink-0 gap-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1.25fr)_minmax(0,1fr)]"
      >
        <div className="lux-card flex flex-col items-center justify-center gap-3 px-4 py-4">
          <Gauge
            value={total ? approved / total : 0}
            label="Pages signed off"
            detail={
              total
                ? `${approved} of ${total} approved`
                : "Page list builds on the first review visit"
            }
            size={128}
            color={VIZ.good}
          />
          <p className="text-center text-[0.72rem] text-slate-500">
            {latest ? `Last activity ${timeAgo(latest)}` : "No activity yet"}
          </p>
        </div>

        <div className="lux-card min-w-0 px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[0.92rem] font-semibold text-slate-900">Every page</h2>
            <button
              type="button"
              onClick={() => onTab("pages")}
              className="text-[0.78rem] font-medium text-brand hover:underline"
            >
              Manage pages
            </button>
          </div>
          <p className="text-[0.75rem] text-slate-500">
            One tile per page. Click a tile to see its edits.
          </p>
          <SegmentBar
            className="mt-3"
            label="Page sign-off"
            legend={false}
            parts={[
              { label: "Approved", value: approved, color: VIZ.good },
              { label: "Needs changes", value: changes, color: VIZ.critical },
              { label: "To review", value: todo, color: VIZ.slate },
            ]}
          />
          <TileMap
            className="mt-3"
            label="Pages by review status"
            tiles={pagePaths.map((path) => {
              const state = PAGE_STATES.find(
                (entry) => entry.value === pageState(decisions.pages[path]),
              )!;
              const pending = feedback.filter(
                (item) => item.path === path && isPending(item),
              ).length;
              return {
                key: path,
                title: titleOf(path),
                state: state.label,
                color: state.color,
                detail: pending ? `· ${pending} open edit${pending === 1 ? "" : "s"}` : path,
                onClick: () => showEdits(path),
              };
            })}
            legend={[
              { label: "approved", color: VIZ.good, value: approved },
              { label: "need changes", color: VIZ.critical, value: changes },
              { label: "to review", color: VIZ.slate, value: todo },
            ]}
          />
        </div>

        <div className="lux-card flex min-w-0 flex-col px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[0.92rem] font-semibold text-slate-900">Edits, last 14 days</h2>
            <span className="text-[0.75rem] text-slate-500">
              <span className="font-semibold text-slate-900 tabular-nums">{open.length}</span> open
              · <span className="font-semibold text-slate-900 tabular-nums">{resolved}</span> done
            </span>
          </div>
          <EditTrend feedback={feedback} />
          <div className="mt-auto border-t border-slate-100 pt-3">
            <ReviewModeSwitch />
          </div>
        </div>
      </section>

      {stale.length ? (
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-gradient-to-b from-amber-50 to-[#fdf3dc] px-4 py-3 shadow-[0_0_0_1px_rgb(217_119_6/0.18),inset_0_1px_0_white]">
          <TriangleAlert className="size-4 shrink-0 text-amber-700" />
          <p className="min-w-0 flex-1 text-[0.85rem] text-amber-950">
            <span className="font-semibold">
              {stale.length === 1
                ? `${titleOf(stale[0]!)} is still marked “Needs changes”`
                : `${stale.length} pages are still marked “Needs changes”`}
            </span>{" "}
            but {stale.length === 1 ? "it has" : "they have"} no open edits. Move{" "}
            {stale.length === 1 ? "it" : "them"} back to review, or approve.
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={setPages.isPending}
              onClick={() => setPages.mutate({ paths: stale, state: "todo" })}
            >
              Move to “To review”
            </Button>
            <Button
              size="sm"
              disabled={setPages.isPending}
              onClick={() => setPages.mutate({ paths: stale, state: "approved" })}
            >
              <Check className="size-4" /> Approve
            </Button>
          </div>
        </div>
      ) : null}

      <Tabs
        label="Launch readiness"
        value={tab}
        onChange={onTab}
        tabs={[
          { value: "edits", label: "Suggested edits", count: open.length },
          { value: "pages", label: "Pages", count: todo + changes },
          { value: "images", label: "Image swaps", count: swaps },
          { value: "activity", label: "Activity" },
        ]}
      />

      <Fill className="flex flex-col">
        {tab === "edits" ? (
          <EditsTab feedback={feedback} titleOf={titleOf} page={editPage} onPage={setEditPage} />
        ) : null}
        {tab === "pages" ? (
          <PagesTab data={data} titleOf={titleOf} onShowEdits={showEdits} />
        ) : null}
        {tab === "images" ? <ReviewImageSwaps /> : null}
        {tab === "activity" ? <ActivityTab data={data} titleOf={titleOf} /> : null}
      </Fill>
    </Screen>
  );
}

/** Edits submitted and finished per day, as two series on one scale. */
function EditTrend({ feedback }: { feedback: ReviewFeedback[] }) {
  const days = useMemo(() => lastDays(14), []);
  const added = countByDay(feedback, (item) => item.at, days);
  const done = countByDay(
    feedback.filter((item) => item.status === "resolved" || item.status === "dismissed"),
    (item) => item.resolvedAt,
    days,
  );
  return (
    <Columns
      className="mt-2"
      height={150}
      label="Edits submitted and finished per day, last 14 days"
      series={[
        { name: "Submitted", color: VIZ.brand },
        { name: "Finished", color: VIZ.teal },
      ]}
      data={days.map((day, index) => ({
        label: dayLabel(day),
        values: [added[index] ?? 0, done[index] ?? 0],
      }))}
    />
  );
}

/* ----------------------------------------------------------- Feedback -- */

type FeedbackPatch = {
  id: string;
  status?: FeedbackStatus;
  response?: string;
  note?: string;
};

/** Saves a status, reply or private note. The list updates at once and rolls back on failure. */
function useUpdateFeedback() {
  const client = useQueryClient();
  const [actor] = useEditorName();
  return useMutation({
    mutationFn: (vars: FeedbackPatch) =>
      updateReviewFeedback({
        data: { ...vars, by: actor && actor !== "Admin" ? actor : "Cardinal Consulting" },
      }),
    onMutate: async (vars) => {
      await client.cancelQueries({ queryKey: KEY });
      const before = client.getQueryData<ReviewData>(KEY);
      if (before)
        client.setQueryData<ReviewData>(KEY, {
          ...before,
          feedback: before.feedback.map((entry) =>
            entry.id === vars.id
              ? {
                  ...entry,
                  ...(vars.status ? { status: vars.status } : {}),
                  ...(vars.response !== undefined ? { response: vars.response } : {}),
                  ...(vars.note !== undefined ? { note: vars.note } : {}),
                }
              : entry,
          ),
        });
      return { before };
    },
    onError: (error, _vars, context) => {
      if (context?.before) client.setQueryData(KEY, context.before);
      saveFailed(error);
    },
    onSuccess: (item) => {
      const current = client.getQueryData<ReviewData>(KEY);
      if (current)
        client.setQueryData<ReviewData>(KEY, {
          ...current,
          feedback: current.feedback.map((entry) => (entry.id === item.id ? item : entry)),
        });
    },
    // A finished or reopened edit can change its page's status.
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

function useDeleteFeedback() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteReviewFeedback({ data: { id } }),
    onMutate: (id) => {
      const current = client.getQueryData<ReviewData>(KEY);
      if (current)
        client.setQueryData<ReviewData>(KEY, {
          ...current,
          feedback: current.feedback.filter((entry) => entry.id !== id),
        });
      return { before: current };
    },
    onError: (error, _id, context) => {
      if (context?.before) client.setQueryData(KEY, context.before);
      saveFailed(error);
    },
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

/** The four statuses, in the order work moves through them. */
const STATUS_OPTIONS: {
  value: FeedbackStatus;
  label: string;
  hint: string;
  icon: typeof Check;
  on: string;
}[] = [
  {
    value: "open",
    label: "New",
    hint: "Not started",
    icon: CircleDot,
    on: "bg-amber-50 text-amber-900 ring-amber-300",
  },
  {
    value: "in_progress",
    label: "In progress",
    hint: "Being worked on",
    icon: Hourglass,
    on: "bg-blue-50 text-blue-900 ring-blue-300",
  },
  {
    value: "resolved",
    label: "Done",
    hint: "Change made",
    icon: Check,
    on: "bg-emerald-50 text-emerald-900 ring-emerald-300",
  },
  {
    value: "dismissed",
    label: "Won’t change",
    hint: "Closed without a change",
    icon: Ban,
    on: "bg-slate-100 text-slate-800 ring-slate-300",
  },
];
const statusLabel = (status: FeedbackStatus) =>
  STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;

type StatusFilter = "todo" | FeedbackStatus | "all";
type SortOrder = "newest" | "oldest" | "page";

function EditsTab({
  feedback,
  titleOf,
  page,
  onPage: setPage,
}: {
  feedback: ReviewFeedback[];
  titleOf: (path: string) => string;
  page: string;
  onPage: (path: string) => void;
}) {
  // Opening a page's edits shows all of them, not only the open ones.
  const [filter, setFilter] = useState<StatusFilter>(page === "all" ? "todo" : "all");
  const [kind, setKind] = useState<"all" | ReviewFeedback["kind"]>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOrder>("newest");
  const pages = [...new Set(feedback.map((item) => item.path))];
  const count = (status: StatusFilter) =>
    status === "all"
      ? feedback.length
      : status === "todo"
        ? feedback.filter(isPending).length
        : feedback.filter((item) => item.status === status).length;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = feedback
    .filter(
      (item) =>
        (filter === "all" || (filter === "todo" ? isPending(item) : item.status === filter)) &&
        (page === "all" || item.path === page) &&
        (kind === "all" || item.kind === kind) &&
        terms.every((term) =>
          [
            feedbackRef(item.number),
            item.body,
            item.quote,
            item.by,
            item.path,
            item.response,
            item.note ?? "",
            item.context?.summary ?? "",
            item.context?.where ?? "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(term),
        ),
    )
    .sort((a, b) =>
      sort === "oldest"
        ? a.at.localeCompare(b.at)
        : sort === "page"
          ? titleOf(a.path).localeCompare(titleOf(b.path)) || a.number - b.number
          : b.at.localeCompare(a.at),
    );

  const filters: { value: StatusFilter; label: string }[] = [
    { value: "todo", label: "To do" },
    { value: "open", label: "New" },
    { value: "in_progress", label: "In progress" },
    { value: "resolved", label: "Done" },
    { value: "dismissed", label: "Won’t change" },
    { value: "all", label: "All" },
  ];

  return (
    <Panel
      fill
      title="Suggested edits"
      subtitle="Every edit submitted from the review page or the live site. Set a status as you work; it saves instantly."
      flush
    >
      <div className="sticky top-0 z-[1] space-y-2 border-b border-slate-100 bg-white px-4 py-2.5 sm:px-5">
        <div
          className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:thin]"
          role="tablist"
          aria-label="Edit status"
        >
          {filters.map((option) => {
            const on = filter === option.value;
            const n = count(option.value);
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(option.value)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[0.8rem] font-medium ring-1 ring-inset transition-colors",
                  on
                    ? "bg-[var(--lux-accent-wash)] font-semibold text-[var(--lux-accent)] ring-[var(--lux-accent)]/30"
                    : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                {option.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[0.7rem] tabular-nums",
                    on ? "bg-white/15" : "bg-slate-100 text-slate-500",
                  )}
                >
                  {n}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[12rem] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <input
              className={cn(inputClass, "h-9 min-h-9 py-1 pl-8 text-sm")}
              placeholder="Search notes, pages, names or #number"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search edits"
            />
          </label>
          <select
            value={page}
            onChange={(event) => setPage(event.target.value)}
            aria-label="Filter by page"
            className={cn(inputClass, "h-9 min-h-9 w-auto max-w-[14rem] py-1 text-sm")}
          >
            <option value="all">All pages</option>
            {pages.map((path) => (
              <option key={path} value={path}>
                {titleOf(path)}
              </option>
            ))}
          </select>
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as typeof kind)}
            aria-label="Filter by kind of edit"
            className={cn(inputClass, "h-9 min-h-9 w-auto py-1 text-sm")}
          >
            <option value="all">All kinds</option>
            {FEEDBACK_KINDS.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOrder)}
            aria-label="Sort edits"
            className={cn(inputClass, "h-9 min-h-9 w-auto py-1 text-sm")}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="page">By page</option>
          </select>
        </div>
      </div>
      {shown.length ? (
        <ul className="divide-y divide-slate-100">
          {shown.map((item) => (
            <EditRow key={item.id} item={item} title={titleOf(item.path)} />
          ))}
        </ul>
      ) : (
        <div className="p-6">
          <Empty
            title={
              terms.length || page !== "all" || kind !== "all"
                ? "No edits match"
                : filter === "todo"
                  ? "Nothing to do"
                  : "Nothing here yet"
            }
            icon={<Crop className="size-5" />}
          >
            {terms.length || page !== "all" || kind !== "all"
              ? "Try another search or filter."
              : filter === "todo"
                ? "When someone marks part of a page and leaves a note, it appears here with the screenshot."
                : "Edits move here as you set their status."}
          </Empty>
        </div>
      )}
    </Panel>
  );
}

/** One-click status: New → In progress → Done, or Won't change. */
function StatusControl({
  value,
  onChange,
  disabled,
}: {
  value: FeedbackStatus;
  onChange: (status: FeedbackStatus) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Status"
      className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100/80 p-1 sm:inline-grid sm:grid-cols-4"
    >
      {STATUS_OPTIONS.map((option) => {
        const on = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            title={option.hint}
            disabled={disabled}
            onClick={() => !on && onChange(option.value)}
            className={cn(
              "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[0.78rem] font-medium transition-colors disabled:opacity-60",
              on
                ? cn("shadow-sm ring-1 ring-inset", option.on)
                : "text-slate-600 hover:bg-white/70 hover:text-slate-900",
            )}
          >
            <Icon className="size-3.5" /> {option.label}
          </button>
        );
      })}
    </div>
  );
}

function EditRow({ item, title }: { item: ReviewFeedback; title: string }) {
  const update = useUpdateFeedback();
  const remove = useDeleteFeedback();
  const [panel, setPanel] = useState<"reply" | "note" | null>(null);
  const [reply, setReply] = useState(item.response);
  const [note, setNote] = useState(item.note ?? "");
  const spot = item.spot;
  const context = item.context;
  const DeviceIcon =
    spot?.device === "phone" ? Smartphone : spot?.device === "tablet" ? Tablet : Monitor;
  const history = item.log ?? [];
  const setStatus = (status: FeedbackStatus) => update.mutate({ id: item.id, status });

  return (
    <li
      className={cn(
        "grid gap-4 px-4 py-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:px-5 lg:grid-cols-[17rem_minmax(0,1fr)]",
        !isPending(item) && "bg-slate-50/50",
      )}
    >
      {item.shot ? (
        <a
          href={item.shot}
          target="_blank"
          rel="noreferrer"
          className="group relative block h-40 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:h-44"
          title="Open the full screenshot"
        >
          <img
            src={item.shot}
            alt={`Area marked on ${title}`}
            loading="lazy"
            className="size-full object-contain transition group-hover:scale-[1.02]"
          />
          <span className="absolute bottom-2 right-2 rounded-md bg-white/95 px-1.5 py-0.5 text-[0.65rem] font-semibold text-[var(--lux-accent)] shadow-sm opacity-0 transition group-hover:opacity-100">
            Full size
          </span>
        </a>
      ) : (
        <div className="grid h-24 place-items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400 sm:h-40 lg:h-44">
          <span className="flex flex-col items-center gap-1.5">
            {isMarked(item) ? (
              <ImageOff className="size-5" />
            ) : (
              <MessagesSquare className="size-5" />
            )}
            {isMarked(item) ? "No screenshot" : "Written note"}
          </span>
        </div>
      )}
      <div className="min-w-0 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">{feedbackRef(item.number)}</span>
          <Pill tone={kindTone(item)}>{kindLabel(item)}</Pill>
          {item.source === "site" ? <Pill tone="slate">From the live site</Pill> : null}
          <span className="ml-auto text-xs text-slate-500">
            {item.by} · {timeAgo(item.at)}
          </span>
        </div>
        {context ? (
          <p className="text-[0.95rem] font-semibold leading-snug text-brand-ink">
            {context.summary}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
            <MapPin className="size-3.5 text-slate-400" />
            {context?.where ?? title}
          </span>
          {item.path !== "site" ? (
            <span className="font-mono text-xs text-slate-400">{item.path}</span>
          ) : null}
          {spot ? (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <DeviceIcon className="size-3.5" />
              {DEVICE_LABEL[spot.device] ?? spot.device} · {context?.viewport ?? `${spot.width}px`}{" "}
              · {Math.round(spot.y).toLocaleString()}px down
              {context?.browser ? ` · ${context.browser}` : ""}
            </span>
          ) : null}
        </div>
        {item.quote ? (
          <blockquote className="border-l-4 border-mist pl-3 text-sm italic text-slate-600">
            <span className="mb-0.5 block text-[0.7rem] font-semibold not-italic text-slate-400">
              Text in the box
            </span>
            <span className="line-clamp-4">{item.quote}</span>
          </blockquote>
        ) : null}
        <div>
          <p className="text-[0.7rem] font-semibold text-slate-400">{item.by}’s note</p>
          <p className="whitespace-pre-line text-[0.95rem] leading-relaxed text-slate-900">
            {item.body}
          </p>
        </div>
        {context ? <TechnicalDetails context={context} /> : null}

        {/* Status, saved on click */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-100 pt-3">
          <StatusControl value={item.status} onChange={setStatus} disabled={update.isPending} />
          <span className="text-[0.74rem] text-slate-500">
            {update.isPending ? (
              <span className="inline-flex items-center gap-1">
                <Loader2 className="size-3 animate-spin" /> Saving…
              </span>
            ) : update.isError ? (
              <span className="font-medium text-rose-700">
                Couldn’t save. {update.error instanceof Error ? update.error.message : ""}
              </span>
            ) : history.length ? (
              `${statusLabel(history.at(-1)!.status)} · ${history.at(-1)!.by}, ${timeAgo(history.at(-1)!.at)}`
            ) : item.resolvedAt ? (
              `${statusLabel(item.status)} · ${item.resolvedBy}, ${timeAgo(item.resolvedAt)}`
            ) : (
              "Saved automatically"
            )}
          </span>
        </div>

        {item.response && panel !== "reply" ? (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            <span className="font-semibold">Reply to {item.by}:</span> {item.response}
          </p>
        ) : null}
        {item.note && panel !== "note" ? (
          <p className="rounded-lg bg-amber-50/70 px-3 py-2 text-sm text-amber-950 ring-1 ring-inset ring-amber-100">
            <span className="font-semibold">Developer note:</span> {item.note}
          </p>
        ) : null}

        {panel ? (
          <div className="space-y-2">
            <textarea
              value={panel === "reply" ? reply : note}
              onChange={(event) =>
                panel === "reply" ? setReply(event.target.value) : setNote(event.target.value)
              }
              rows={2}
              placeholder={
                panel === "reply"
                  ? "Shown to the reviewer on the site, e.g. “Swapped the photo.”"
                  : "Never shown to reviewers, e.g. “Waiting on a new photo.”"
              }
              className={inputClass}
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  update.mutate(
                    panel === "reply"
                      ? { id: item.id, response: reply.trim() }
                      : { id: item.id, note: note.trim() },
                  );
                  setPanel(null);
                }}
              >
                <Check className="size-4" /> {panel === "reply" ? "Save reply" : "Save note"}
              </Button>
              {panel === "reply" && isPending(item) ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    update.mutate({ id: item.id, response: reply.trim(), status: "resolved" });
                    setPanel(null);
                  }}
                >
                  Save and mark done
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setReply(item.response);
                  setNote(item.note ?? "");
                  setPanel(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setPanel("reply")}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <Reply className="size-4" /> {item.response ? "Edit reply" : "Reply"}
            </button>
            <button
              type="button"
              onClick={() => setPanel("note")}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <StickyNote className="size-4" /> {item.note ? "Edit note" : "Private note"}
            </button>
            {item.path !== "site" ? (
              <>
                <a
                  href={editLink(item)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand hover:bg-mist-soft"
                  title="Opens the page with this edit highlighted"
                >
                  <LocateFixed className="size-4" /> Show on live site
                </a>
                <a
                  href={reviewLink(item.path)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  <ExternalLink className="size-4" /> Review dashboard
                </a>
              </>
            ) : null}
            <button
              type="button"
              onClick={() =>
                window.confirm(
                  `Delete ${feedbackRef(item.number)} and its screenshot permanently?`,
                ) && remove.mutate(item.id)
              }
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50 sm:ml-auto"
            >
              <Trash2 className="size-4" /> Delete
            </button>
          </div>
        )}

        {history.length ? (
          <details className="text-xs text-slate-500">
            <summary className="cursor-pointer select-none font-medium hover:text-slate-800">
              Status history ({history.length})
            </summary>
            <ol className="mt-1.5 space-y-1 border-l border-slate-200 pl-3">
              {[...history].reverse().map((entry) => (
                <li key={`${entry.at}-${entry.status}`}>
                  <span className="font-medium text-slate-700">{statusLabel(entry.status)}</span> ·{" "}
                  {entry.by} ·{" "}
                  <time dateTime={entry.at} title={new Date(entry.at).toLocaleString()}>
                    {timeAgo(entry.at)}
                  </time>
                </li>
              ))}
            </ol>
          </details>
        ) : null}
      </div>
    </li>
  );
}

/** Exact location details, for whoever makes the change. */
function TechnicalDetails({ context }: { context: NonNullable<ReviewFeedback["context"]> }) {
  const rows: [string, string][] = [
    ["Page", context.pageTitle],
    ["Address", context.url],
    [
      "Section",
      context.section
        ? `${context.section}${context.sectionId ? ` (#${context.sectionId})` : ""}`
        : "",
    ],
    ["Nearest heading", context.heading],
    ["Element", context.element],
    ["CSS path", context.selector],
    ...context.images.map((image, index): [string, string] => [
      `Image ${index + 1}`,
      [image.alt && `“${image.alt}”`, image.src].filter(Boolean).join(" · "),
    ]),
    ...context.links.map((link, index): [string, string] => [
      `Link ${index + 1}`,
      [link.text, link.href].filter(Boolean).join(" → "),
    ]),
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return (
    <details className="group rounded-lg border border-slate-200 bg-slate-50/60 text-xs">
      <summary className="cursor-pointer select-none px-3 py-2 font-medium text-slate-600 hover:text-slate-900">
        Location details
      </summary>
      <dl className="grid gap-x-4 gap-y-1.5 border-t border-slate-200 px-3 py-2.5 sm:grid-cols-[8rem_minmax(0,1fr)]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-slate-400">{label}</dt>
            <dd className="break-words font-mono text-[0.72rem] text-slate-700">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex justify-end border-t border-slate-200 px-3 py-2">
        <CopyButton
          value={`${context.summary}\nWhere: ${context.where}\n${rows.map(([label, value]) => `${label}: ${value}`).join("\n")}`}
          label="Copy details"
        />
      </div>
    </details>
  );
}

/* -------------------------------------------------------------- Pages -- */

/** To review / Needs changes / Approved, saved on click. */
function PageStatusControl({
  value,
  onChange,
  disabled,
  title,
}: {
  value: PageState;
  onChange: (state: PageState) => void;
  disabled?: boolean;
  title: string;
}) {
  const on: Record<PageState, string> = {
    todo: "bg-white text-slate-800 ring-slate-300",
    changes: "bg-rose-50 text-rose-800 ring-rose-300",
    approved: "bg-emerald-50 text-emerald-800 ring-emerald-300",
  };
  return (
    <div
      role="radiogroup"
      aria-label={`Review status for ${title}`}
      className="lux-inset inline-grid grid-cols-3 gap-0.5 rounded-lg p-0.5"
    >
      {PAGE_STATES.map((state) => {
        const active = state.value === value;
        return (
          <button
            key={state.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => !active && onChange(state.value)}
            className={cn(
              "inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[0.74rem] font-medium transition-colors disabled:opacity-60",
              active
                ? cn("shadow-sm ring-1 ring-inset", on[state.value])
                : "text-slate-500 hover:bg-white/70 hover:text-slate-900",
            )}
          >
            <span className="size-1.5 rounded-full" style={{ background: state.color }} />
            {state.label}
          </button>
        );
      })}
    </div>
  );
}

function PagesTab({
  data,
  titleOf,
  onShowEdits,
}: {
  data: ReviewData;
  titleOf: (path: string) => string;
  onShowEdits: (path: string) => void;
}) {
  const { decisions, feedback, inventory } = data;
  const setPages = useSetPageStatus();
  const [filter, setFilter] = useState<"all" | PageState>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const pages = inventory?.pages ?? [];
  const counts = (state: "all" | PageState) =>
    state === "all"
      ? pages.length
      : pages.filter((page) => pageState(decisions.pages[page.path]) === state).length;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = pages.filter(
    (page) =>
      (filter === "all" || pageState(decisions.pages[page.path]) === filter) &&
      terms.every((term) => `${page.title} ${page.path}`.toLowerCase().includes(term)),
  );
  const allShown = rows.length > 0 && rows.every((page) => selected.has(page.path));
  const toggle = (path: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  const apply = (paths: string[], state: PageState) => {
    setPages.mutate({ paths, state });
    setSelected(new Set());
  };

  return (
    <Panel
      fill
      title="Pages"
      subtitle="Set any page’s status here; reviewers see it on the review page at once. “Needs changes” clears by itself when a page’s last edit is done."
      flush
    >
      <div className="sticky top-0 z-[1] space-y-2 border-b border-slate-100 bg-white px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Page filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `All ${counts("all")}` },
              { value: "todo", label: `To review ${counts("todo")}` },
              { value: "changes", label: `Needs changes ${counts("changes")}` },
              { value: "approved", label: `Approved ${counts("approved")}` },
            ]}
          />
          <label className="relative min-w-[12rem] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <input
              className={cn(inputClass, "h-9 min-h-9 py-1 pl-8 text-sm")}
              placeholder="Find a page"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Find a page"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[0.8rem]">
          <label className="inline-flex items-center gap-2 font-medium text-slate-600">
            <input
              type="checkbox"
              className="size-4 rounded border-slate-300 accent-[#22325a]"
              checked={allShown}
              onChange={() =>
                setSelected(allShown ? new Set() : new Set(rows.map((page) => page.path)))
              }
            />
            {selected.size ? `${selected.size} selected` : "Select all shown"}
          </label>
          {selected.size ? (
            <div className="flex flex-wrap gap-1.5">
              {PAGE_STATES.map((state) => (
                <button
                  key={state.value}
                  type="button"
                  disabled={setPages.isPending}
                  onClick={() => apply([...selected], state.value)}
                  className="lux-press-light inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[0.78rem] font-medium disabled:opacity-60"
                >
                  <span className="size-1.5 rounded-full" style={{ background: state.color }} />
                  Mark {state.label.toLowerCase()}
                </button>
              ))}
            </div>
          ) : null}
          {setPages.isError ? (
            <span className="font-medium text-rose-700">Couldn’t save. Try again.</span>
          ) : null}
        </div>
      </div>
      {inventory ? (
        rows.length ? (
          <ul className="divide-y divide-slate-100">
            {rows.map((page) => {
              const mark = decisions.pages[page.path];
              const edits = feedback.filter((item) => item.path === page.path);
              const open = edits.filter(isPending).length;
              return (
                <li
                  key={page.path}
                  className={cn(
                    "flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-5",
                    selected.has(page.path) && "bg-mist-soft/40",
                  )}
                >
                  <input
                    type="checkbox"
                    aria-label={`Select ${page.title}`}
                    className="size-4 shrink-0 rounded border-slate-300 accent-[#22325a]"
                    checked={selected.has(page.path)}
                    onChange={() => toggle(page.path)}
                  />
                  <div className="min-w-0 flex-1 basis-52">
                    <p className="truncate font-medium text-brand-ink">{titleOf(page.path)}</p>
                    <p className="truncate font-mono text-[0.7rem] text-slate-400">{page.path}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onShowEdits(page.path)}
                    disabled={!edits.length}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[0.74rem] font-medium ring-1 ring-inset transition",
                      open
                        ? "bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100"
                        : edits.length
                          ? "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
                          : "text-slate-400 ring-transparent",
                    )}
                  >
                    <Crop className="size-3.5" />
                    {open
                      ? `${open} open edit${open === 1 ? "" : "s"}`
                      : edits.length
                        ? `${edits.length} finished`
                        : "No edits"}
                  </button>
                  <PageStatusControl
                    title={page.title}
                    value={pageState(mark)}
                    disabled={setPages.isPending}
                    onChange={(state) => apply([page.path], state)}
                  />
                  <span className="hidden w-36 text-right text-[0.72rem] text-slate-500 xl:block">
                    {mark ? `${mark.by} · ${timeAgo(mark.at)}` : "Not reviewed yet"}
                  </span>
                  <a
                    href={reviewLink(page.path)}
                    target="_blank"
                    rel="noreferrer"
                    className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-brand"
                    aria-label={`Open ${page.title} in the review`}
                  >
                    <ExternalLink className="size-4" />
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-6">
            <Empty title="No pages match" icon={<LayoutGrid className="size-5" />}>
              Try another filter or search.
            </Empty>
          </div>
        )
      ) : (
        <div className="p-6">
          <Empty title="No page list yet" icon={<LayoutGrid className="size-5" />}>
            Open the website review once and it will list every page here.
          </Empty>
        </div>
      )}
    </Panel>
  );
}

/* ----------------------------------------------------------- Activity -- */

function ActivityTab({ data, titleOf }: { data: ReviewData; titleOf: (path: string) => string }) {
  const events = useMemo(() => {
    const list: { at: string; by: string; text: string; tone: PillTone; label: string }[] = [];
    for (const [path, mark] of Object.entries(data.decisions.pages))
      list.push({
        at: mark.at,
        by: mark.by,
        text: titleOf(path),
        tone: mark.status === "approved" ? "green" : "red",
        label: mark.status === "approved" ? "Approved page" : "Needs changes",
      });
    for (const item of data.feedback) {
      list.push({
        at: item.at,
        by: item.by,
        text: `${titleOf(item.path)}: ${item.body}`,
        tone: kindTone(item),
        label: kindLabel(item),
      });
      if (item.resolvedAt)
        list.push({
          at: item.resolvedAt,
          by: item.resolvedBy,
          text: `${feedbackRef(item.number)} ${item.response || ""}`,
          tone: "brand",
          label: item.status === "resolved" ? "Done" : "Won’t change",
        });
    }
    return list.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 150);
  }, [data, titleOf]);
  return (
    <Panel
      fill
      title="Recent activity"
      subtitle="The latest 150 actions in the review."
      flush
      action={<ResetButton />}
    >
      {events.length ? (
        <ul className="divide-y divide-slate-100">
          {events.map((event, index) => (
            <li key={index} className="flex items-center gap-3 px-4 py-2.5 text-sm sm:px-5">
              <Pill tone={event.tone}>{event.label}</Pill>
              <span className="min-w-0 flex-1 truncate text-slate-700">{event.text}</span>
              <span className="shrink-0 text-xs text-slate-500">
                {event.by} · {timeAgo(event.at)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="p-6">
          <Empty title="No activity yet" icon={<Rocket className="size-5" />}>
            Share the review link with your team to get started.
          </Empty>
        </div>
      )}
    </Panel>
  );
}

/* -------------------------------------------------------- Review mode -- */

/** The "Suggest edits" button on the public site: on for pre-launch review, off at launch. */
function ReviewModeSwitch() {
  const client = useQueryClient();
  const settings = useQuery({
    queryKey: ["public-settings"],
    queryFn: () => getPublicSettings(),
  });
  const toggle = useMutation({
    mutationFn: (enabled: boolean) => setReviewMode({ data: { enabled } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["public-settings"] }),
  });
  const on = settings.data?.reviewMode ?? false;
  return (
    <div className="flex items-center gap-3 border-slate-100 lg:border-l lg:pl-6">
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
          <PenLine className="size-3.5 text-slate-400" /> “Suggest edits” tab on the website
        </span>
        <span className="block text-[0.72rem] text-slate-500">
          {settings.isLoading
            ? "Checking…"
            : on
              ? "Anyone can mark edits. Turn off before launch."
              : "Only people with the review link see it."}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Show the Suggest edits tab to everyone"
        disabled={toggle.isPending || settings.isLoading}
        onClick={() => toggle.mutate(!on)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50",
          on ? "bg-brand" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "absolute left-0 top-0.5 size-5 rounded-full bg-white shadow transition-transform",
            on ? "translate-x-[1.375rem]" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------- Reset -- */

function ResetButton() {
  const client = useQueryClient();
  const reset = useMutation({
    mutationFn: () => resetReview({ data: { confirm: "RESET" } }),
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={reset.isPending}
      onClick={() => {
        const typed = window.prompt(
          "This clears every approval, edit and screenshot. Type RESET to start the review over.",
        );
        if (typed === "RESET") reset.mutate();
      }}
    >
      <Trash2 className="size-4" /> Start over
    </Button>
  );
}
