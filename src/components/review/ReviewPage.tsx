/**
 * One page in the client website review: the live page, full width, at any
 * screen size. "Mark an edit" boxes anything on it and leaves a note (sent
 * with a screenshot); the bar along the bottom approves the page and moves to
 * the next one, so a reviewer can work through every page in one sitting.
 */
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crop,
  ExternalLink,
  Laptop,
  ListChecks,
  LocateFixed,
  MapPin,
  MessageSquarePlus,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCw,
  SkipForward,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  editLink,
  feedbackRef,
  groupFor,
  type ReviewFeedback,
  isPending,
} from "@/data/site-review";
import { cn } from "@/lib/utils";
import type { PageScan } from "./review-extract";
import { MarkupLayer } from "./ReviewMarkup";
import { KindPill } from "./review-kinds";
import { StatusPill, timeAgo, useComposer } from "./ReviewParts";
import { useReview } from "./useReview";

const DEVICES = [
  { id: "desktop", label: "Desktop", width: 1440, icon: Monitor },
  { id: "laptop", label: "Laptop", width: 1280, icon: Laptop },
  { id: "tablet", label: "Tablet", width: 820, icon: Tablet },
  { id: "phone", label: "Phone", width: 390, icon: Smartphone },
] as const;
type Device = (typeof DEVICES)[number]["id"];

const SITE = "rightanglesolutionsinc.com";

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function ReviewPage({
  scan,
  title,
  path,
  onOpenPage,
  prev,
  next,
  nextToReview,
  nextTitle,
  position,
  approved,
  focus,
  onFocus,
  query,
}: {
  scan: PageScan | undefined;
  title: string;
  path: string;
  onOpenPage: (path: string) => void;
  prev: string | null;
  next: string | null;
  /** The next page nobody has decided on yet. */
  nextToReview: string | null;
  /** Title of the page "Approve & next" goes to. */
  nextTitle?: string | undefined;
  /** This page's place in the list (1-based) and the total. */
  position: { index: number; total: number };
  /** Pages approved so far, site-wide. */
  approved: number;
  /** Page list hidden, so the preview gets the whole width. */
  focus: boolean;
  onFocus: (focus: boolean) => void;
  /** Text to find and highlight on the page (from the text search). */
  query?: string | undefined;
}) {
  const { decisions, feedback, decide } = useReview();
  const compose = useComposer();
  const group = groupFor(path);
  const status = decisions.pages[path]?.status;
  const pageFeedback = useMemo(
    () => feedback.filter((item) => item.path === path),
    [feedback, path],
  );
  const open = pageFeedback.filter((item) => isPending(item)).length;
  const [marking, setMarking] = useState(false);
  const [editsOpen, setEditsOpen] = useState(false);
  const target = nextToReview ?? next;

  const approve = () => {
    decide([{ type: "page", key: path, status: "approved" }]);
    if (target) onOpenPage(target);
  };
  const mark = () => {
    setEditsOpen(false);
    setMarking((value) => !value);
  };
  const note = () => compose({ path, kind: "change", title: "Add a note" });

  // Keyboard: A approve & next, E mark an edit, N add a note, ← → pages, Esc closes.
  const actions = useRef({ approve, mark, note, prev, next });
  actions.current = { approve, mark, note, prev, next };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const { approve, mark, note, prev, next } = actions.current;
      const key = event.key.toLowerCase();
      if (key === "a") approve();
      else if (key === "e") mark();
      else if (key === "n") note();
      else if (event.key === "Escape") {
        setMarking(false);
        setEditsOpen(false);
      } else if (event.key === "ArrowLeft" && prev) onOpenPage(prev);
      else if (event.key === "ArrowRight" && next) onOpenPage(next);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenPage]);

  const percent = position.total ? Math.round((approved / position.total) * 100) : 0;
  const navButton =
    "grid size-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-brand-ink disabled:opacity-40 sm:size-10";

  return (
    <div className="flex flex-col gap-3 pb-24">
      {/* Page header: one compact row */}
      <div className="flex items-start justify-between gap-3 sm:items-center">
        <div className="min-w-0">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-brand">
            {group.label}
            <span className="ml-2 font-medium normal-case tracking-normal text-slate-400">
              Page {position.index} of {position.total}
            </span>
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="font-display text-[1.4rem] font-bold uppercase leading-tight tracking-[0.01em] text-brand-ink sm:text-[1.6rem]">
              {scan ? title : "Loading…"}
            </h1>
            <StatusPill status={status} />
            {open ? (
              <button
                type="button"
                onClick={() => setEditsOpen(true)}
                className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[0.75rem] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100"
              >
                {open} open {open === 1 ? "edit" : "edits"}
              </button>
            ) : null}
          </div>
          <a
            href={path}
            target="_blank"
            rel="noreferrer"
            className="mt-0.5 inline-flex min-w-0 items-center gap-1.5 break-all font-mono text-[0.74rem] text-slate-500 hover:text-brand"
          >
            {SITE}
            {path === "/" ? "" : path}
            <ExternalLink className="size-3 shrink-0" />
          </a>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onFocus(!focus)}
            className="hidden h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[0.8rem] font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-brand-ink lg:inline-flex"
            title={focus ? "Show the page list" : "Hide the page list for a wider preview"}
            aria-pressed={focus}
          >
            {focus ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {focus ? "Page list" : "Focus"}
          </button>
          <button
            type="button"
            disabled={!prev}
            onClick={() => prev && onOpenPage(prev)}
            className={navButton}
            aria-label="Previous page"
            title="Previous page (←)"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            disabled={!next}
            onClick={() => next && onOpenPage(next)}
            className={navButton}
            aria-label="Next page"
            title="Next page (→)"
          >
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>

      <Preview
        path={path}
        marking={marking}
        onMarking={setMarking}
        feedback={pageFeedback}
        highlight={query}
        editsOpen={editsOpen}
        onEditsOpen={(value) => {
          if (value) setMarking(false);
          setEditsOpen(value);
        }}
        onNote={note}
        openCount={open}
      />

      {/* Decision bar */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-10px_30px_-20px_rgb(15_23_42/0.35)] backdrop-blur md:bottom-0",
          focus ? "lg:left-0" : "lg:left-72",
        )}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-2.5 sm:gap-3">
          <div className="hidden min-w-0 flex-1 items-center gap-3 text-sm text-slate-600 sm:flex">
            <StatusPill status={status} />
            {status ? (
              <button
                type="button"
                onClick={() => decide([{ type: "page", key: path, status: null }])}
                className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-brand hover:underline"
                title="Set this page back to “To review”"
              >
                Reset
              </button>
            ) : null}
            <span
              className="hidden items-center gap-2 md:flex"
              title={`${percent}% of pages approved`}
            >
              <span className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                <span
                  className="block h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                  style={{ width: `${percent}%` }}
                />
              </span>
              <span className="whitespace-nowrap text-xs font-medium tabular-nums text-slate-500">
                {approved} of {position.total} approved
              </span>
            </span>
            <span className="hidden truncate text-xs text-slate-400 xl:inline">
              <kbd className="font-semibold text-slate-500">E</kbd> mark ·{" "}
              <kbd className="font-semibold text-slate-500">N</kbd> note ·{" "}
              <kbd className="font-semibold text-slate-500">A</kbd> approve ·{" "}
              <kbd className="font-semibold text-slate-500">← →</kbd> pages
            </span>
          </div>
          <button
            type="button"
            disabled={!next}
            onClick={() => next && onOpenPage(next)}
            className="hidden items-center gap-1.5 rounded-lg px-3 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 md:inline-flex"
            title="Next page without deciding (→)"
          >
            <SkipForward className="size-4" /> Skip
          </button>
          <button
            type="button"
            onClick={mark}
            aria-pressed={marking}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition sm:flex-none",
              marking
                ? "bg-navy-deep text-white"
                : "border border-slate-300 bg-white text-brand-ink hover:border-brand hover:text-brand",
            )}
          >
            <Crop className="size-4 shrink-0" />
            <span className="whitespace-nowrap">{marking ? "Cancel marking" : "Mark an edit"}</span>
          </button>
          <button
            type="button"
            onClick={approve}
            title={target && nextTitle ? `Approve, then open ${nextTitle}` : "Approve this page"}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white transition sm:flex-none",
              status === "approved" ? "bg-emerald-700" : "bg-emerald-600 hover:bg-emerald-700",
            )}
          >
            <Check className="size-4" strokeWidth={3} />
            <span className="whitespace-nowrap">
              {status === "approved" ? "Approved" : "Approve"}
              <span className="max-[400px]:hidden">
                {target ? (status === "approved" ? " · next" : " & next") : ""}
              </span>
            </span>
            {target ? <ArrowRight className="size-4 shrink-0" /> : null}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Feedback on a page (or site-wide), with a button to add more. */
export function FeedbackList({
  path,
  feedback,
  title = "Feedback on this page",
  bare = false,
}: {
  path: string;
  feedback: ReviewFeedback[];
  title?: string;
  /** No card or heading (inside the preview's edits drawer). */
  bare?: boolean;
}) {
  const { reviewer, withdraw } = useReview();
  const compose = useComposer();
  return (
    <section
      className={cn(!bare && "overflow-hidden rounded-2xl border border-slate-200 bg-white")}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5",
          bare && "hidden",
        )}
      >
        <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-slate-700">
          {title} <span className="text-slate-400">({feedback.length})</span>
        </h2>
        <button
          type="button"
          onClick={() => compose({ path, kind: "change" })}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[0.8rem] font-semibold text-brand hover:bg-mist-soft"
        >
          <MessageSquarePlus className="size-4" /> Add
        </button>
      </div>
      {feedback.length ? (
        <ul className="divide-y divide-slate-100">
          {feedback.map((item) => (
            <FeedbackCard
              key={item.id}
              item={item}
              canWithdraw={item.status === "open" && item.by === reviewer}
              onWithdraw={() => window.confirm("Withdraw this feedback?") && withdraw(item.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-4 text-sm text-slate-500">
          Nothing yet. Use <strong className="text-slate-700">Mark an edit</strong> to box anything
          on the page, or add a note.
        </p>
      )}
      {bare ? (
        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={() => compose({ path, kind: "change" })}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-brand hover:bg-mist-soft"
          >
            <MessageSquarePlus className="size-4" /> Add a note
          </button>
        </div>
      ) : null}
    </section>
  );
}

export function FeedbackCard({
  item,
  canWithdraw,
  onWithdraw,
  showPage,
  onOpenPage,
}: {
  item: ReviewFeedback;
  canWithdraw?: boolean;
  onWithdraw?: () => void;
  showPage?: string | undefined;
  onOpenPage?: (() => void) | undefined;
}) {
  return (
    <li className="space-y-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2 text-[0.75rem]">
        <span className="font-semibold text-slate-500">{feedbackRef(item.number)}</span>
        <KindPill kind={item.kind} />
        <span
          className={cn(
            "rounded-full px-2 py-0.5 font-semibold",
            item.status === "in_progress"
              ? "bg-blue-50 text-blue-700"
              : isPending(item)
                ? "bg-slate-100 text-slate-600"
                : "bg-emerald-50 text-emerald-700",
          )}
        >
          {item.status === "in_progress"
            ? "In progress"
            : isPending(item)
              ? "Open"
              : item.status === "resolved"
                ? "Resolved"
                : "Closed"}
        </span>
        {showPage ? (
          <button
            type="button"
            onClick={onOpenPage}
            className="truncate font-semibold text-brand hover:underline"
          >
            {showPage}
          </button>
        ) : null}
        <span className="ml-auto text-slate-400">
          {item.by} · {timeAgo(item.at)}
        </span>
      </div>
      {item.shot ? (
        <a
          href={item.shot}
          target="_blank"
          rel="noreferrer"
          className="block overflow-hidden rounded-lg border border-slate-200 bg-slate-50 transition hover:border-brand/40"
          title="Open the full screenshot"
        >
          <img
            src={item.shot}
            alt="The area marked on the page"
            loading="lazy"
            className="max-h-44 w-full object-contain"
          />
        </a>
      ) : null}
      {item.context ? (
        <p className="flex items-start gap-1.5 text-[0.75rem] font-medium text-slate-500">
          <MapPin className="mt-px size-3.5 shrink-0 text-slate-400" />
          {item.context.where}
        </p>
      ) : null}
      {item.quote ? (
        <blockquote className="line-clamp-3 border-l-4 border-mist pl-3 text-[0.82rem] italic text-slate-600">
          {item.quote}
        </blockquote>
      ) : null}
      <p className="whitespace-pre-line text-sm text-slate-800">{item.body}</p>
      {!isPending(item) ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[0.82rem] text-emerald-900">
          <span className="font-semibold">
            ✓ {item.status === "resolved" ? "Resolved" : "Closed"} by {item.resolvedBy || "RAS"}
          </span>
          {item.response ? `: ${item.response}` : ""}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {item.spot && item.path.startsWith("/") ? (
          <a
            href={editLink(item)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-brand hover:underline"
          >
            <LocateFixed className="size-3.5" /> Show on live site
          </a>
        ) : null}
        {canWithdraw ? (
          <button
            type="button"
            onClick={onWithdraw}
            className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-slate-400 hover:text-rose-700"
          >
            <Trash2 className="size-3.5" /> Withdraw
          </button>
        ) : null}
      </div>
    </li>
  );
}

/* ------------------------------------------------------------ Preview -- */

/** Wraps the first match of `term` on the page in a highlight and scrolls to it. */
function highlightIn(doc: Document, term: string) {
  const needle = term.trim().toLowerCase();
  if (needle.length < 2 || !doc.body) return;
  doc.querySelectorAll("mark[data-review-find]").forEach((mark) => {
    mark.replaceWith(doc.createTextNode(mark.textContent ?? ""));
  });
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    const at = text.toLowerCase().indexOf(needle);
    if (at < 0 || !(node.parentElement?.offsetParent ?? node.parentElement?.closest("body")))
      continue;
    const range = doc.createRange();
    range.setStart(node, at);
    range.setEnd(node, at + needle.length);
    const mark = doc.createElement("mark");
    mark.dataset["reviewFind"] = "";
    mark.style.cssText =
      "background:#fde047;color:inherit;border-radius:2px;box-shadow:0 0 0 3px #facc15;scroll-margin:40vh";
    range.surroundContents(mark);
    mark.scrollIntoView({ block: "center" });
    return;
  }
}

function Preview({
  path,
  marking,
  onMarking,
  feedback,
  highlight,
  editsOpen,
  onEditsOpen,
  onNote,
  openCount,
}: {
  path: string;
  marking: boolean;
  onMarking: (value: boolean) => void;
  feedback: ReviewFeedback[];
  highlight?: string | undefined;
  editsOpen: boolean;
  onEditsOpen: (value: boolean) => void;
  onNote: () => void;
  openCount: number;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const [key, setKey] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [boxWidth, setBoxWidth] = useState(1000);
  const [height, setHeight] = useState(720);
  const [scrollY, setScrollY] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (window.innerWidth < 640) setDevice("phone");
  }, []);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setBoxWidth(entry?.contentRect.width ?? 1000));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // Fill the screen down to the decision bar, so the page reads like the real thing.
  useEffect(() => {
    const fit = () => {
      const node = box.current;
      if (!node) return;
      const top = node.getBoundingClientRect().top + window.scrollY;
      const bar = window.innerWidth < 768 ? 140 : 84;
      setHeight(Math.max(420, Math.round(window.innerHeight - Math.min(top, 240) - bar)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const width = DEVICES.find((item) => item.id === device)!.width;
  const scale = Math.min(1, boxWidth / width);

  // Follow the page's scroll so marked edits stay pinned where they were drawn.
  const onLoad = useCallback(() => {
    setLoaded(true);
    const win = frame.current?.contentWindow;
    if (!win) return;
    setScrollY(win.scrollY);
    win.addEventListener("scroll", () => setScrollY(win.scrollY), { passive: true });
    if (highlight)
      window.setTimeout(() => win.document && highlightIn(win.document, highlight), 600);
  }, [highlight]);
  // The frame can finish loading before React hydrates and misses onLoad.
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (doc?.readyState === "complete" && doc.URL !== "about:blank") onLoad();
  }, [onLoad, device, key, path]);
  const pins = feedback.filter((item) => item.spot && item.spot.width === width);
  const tool =
    "inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[0.8rem] font-semibold transition sm:px-2.5";

  return (
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-2.5 py-2 sm:px-3">
        <div
          className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          role="group"
          aria-label="Screen size"
        >
          {DEVICES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onMarking(false);
                setLoaded(false);
                setDevice(item.id);
              }}
              aria-pressed={device === item.id}
              title={`${item.label} (${item.width}px)`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[0.8rem] font-semibold sm:px-2.5",
                item.id === "laptop" && "max-sm:hidden",
                device === item.id
                  ? "bg-white text-brand-ink shadow-sm"
                  : "text-slate-500 hover:text-brand-ink",
              )}
            >
              <item.icon className="size-3.5" />
              <span className="hidden md:inline">{item.label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-0.5 text-slate-500">
          <span className="hidden px-1.5 text-xs tabular-nums xl:inline">
            {width}px{scale < 1 ? ` · ${Math.round(scale * 100)}%` : ""}
          </span>
          <button
            type="button"
            onClick={() => onMarking(!marking)}
            aria-pressed={marking}
            className={cn(
              tool,
              marking ? "bg-navy-deep text-white" : "text-brand hover:bg-mist-soft",
            )}
            title="Box anything on the page and add a note (E)"
          >
            <Crop className="size-3.5" />
            <span className="hidden sm:inline">{marking ? "Cancel" : "Mark an edit"}</span>
          </button>
          <button
            type="button"
            onClick={onNote}
            className={cn(tool, "text-slate-600 hover:bg-slate-100")}
            title="Add a note about this page (N)"
          >
            <MessageSquarePlus className="size-3.5" />
            <span className="hidden sm:inline">Note</span>
          </button>
          <button
            type="button"
            onClick={() => onEditsOpen(!editsOpen)}
            aria-pressed={editsOpen}
            className={cn(
              tool,
              editsOpen ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100",
            )}
            title="Edits marked on this page"
          >
            <ListChecks className="size-3.5" />
            <span className="hidden sm:inline">Edits</span>
            <span
              className={cn(
                "rounded-full px-1.5 text-[0.68rem] tabular-nums",
                openCount ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-500",
                editsOpen && !openCount && "bg-white/20 text-white",
              )}
            >
              {feedback.length}
            </span>
          </button>
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              setLoaded(false);
              setKey((value) => value + 1);
            }}
            className={cn(tool, "px-2 text-slate-600 hover:bg-slate-100 max-sm:hidden")}
            title="Reload"
            aria-label="Reload"
          >
            <RotateCw className="size-3.5" />
          </button>
          <a
            href={path}
            target="_blank"
            rel="noreferrer"
            className={cn(tool, "px-2 text-slate-600 hover:bg-slate-100")}
            title="Open in a new tab"
            aria-label="Open in a new tab"
          >
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>
      <div ref={box} className="relative bg-[linear-gradient(180deg,#eef1f7,#e6eaf3)]">
        <div
          className="relative mx-auto overflow-hidden bg-white"
          style={{ width: width * scale, height }}
        >
          <iframe
            ref={frame}
            key={`${path}-${device}-${key}`}
            src={path}
            title={`Live preview of ${path}`}
            onLoad={onLoad}
            className="origin-top-left border-0 bg-white"
            style={{ width, height: height / scale, transform: `scale(${scale})` }}
          />
          {!loaded ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-brand/10">
              <span className="block h-full w-1/3 animate-[review-load_1.1s_ease-in-out_infinite] bg-brand" />
            </div>
          ) : null}
          {/* Edits already marked here (at this screen size). */}
          {loaded && !marking
            ? pins.map((item) => {
                const spot = item.spot!;
                const top = (spot.y - scrollY) * scale;
                const boxHeight = spot.h * scale;
                if (top + boxHeight < 0 || top > height) return null;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "pointer-events-none absolute rounded-[3px] border-2 border-dashed",
                      isPending(item) ? "border-safety-red" : "border-emerald-500",
                    )}
                    style={{
                      left: spot.x * scale,
                      top,
                      width: spot.w * scale,
                      height: boxHeight,
                    }}
                  >
                    <span
                      className={cn(
                        "absolute -left-2 -top-2.5 rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold text-white shadow",
                        isPending(item) ? "bg-safety-red" : "bg-emerald-600",
                      )}
                    >
                      {feedbackRef(item.number)}
                    </span>
                  </div>
                );
              })
            : null}
          {marking ? (
            <MarkupLayer
              frame={frame.current}
              scale={scale}
              device={device}
              path={path}
              onDone={() => onMarking(false)}
            />
          ) : null}
        </div>

        {/* Edits on this page: slides over the preview instead of taking its width. */}
        {editsOpen ? (
          <div className="absolute inset-y-0 right-0 z-10 flex w-[min(24rem,100%)] flex-col border-l border-slate-200 bg-white shadow-[-20px_0_40px_-24px_rgb(15_23_42/0.45)] animate-in slide-in-from-right-4 fade-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <p className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-slate-700">
                Edits on this page <span className="text-slate-400">({feedback.length})</span>
              </p>
              <button
                type="button"
                onClick={() => onEditsOpen(false)}
                className="grid size-8 place-items-center rounded-md text-slate-500 hover:bg-slate-100"
                aria-label="Close edits"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <FeedbackList path={path} feedback={feedback} bare />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- Media -- */

export function ImageGrid({
  images,
  path,
}: {
  images: { src: string; alt: string; kind: string; context?: string; pages?: string[] }[];
  /** Where feedback on an image is filed ("site" for the media library). */
  path: string;
}) {
  const compose = useComposer();
  const [open, setOpen] = useState<string | null>(null);
  const current = images.find((image) => image.src === open);
  const fileOf = (src: string) => src.split("/").pop()?.split("?")[0] ?? src;
  const comment = (image: { src: string; alt: string }) =>
    compose({
      path,
      kind: "change",
      quote: `Image: ${fileOf(image.src)}${image.alt ? ` (“${image.alt}”)` : ""}`,
      placeholder: "e.g. Use a different photo here, or update the description.",
    });
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {images.map((image, index) => (
          <figure
            key={`${image.src}-${index}`}
            className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <button
              type="button"
              onClick={() => setOpen(image.src)}
              className={cn(
                "block w-full",
                image.kind === "photo"
                  ? "bg-slate-100"
                  : "bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:16px_16px]",
              )}
              aria-label={`Enlarge ${image.alt || fileOf(image.src)}`}
            >
              <img
                src={image.src}
                alt=""
                loading="lazy"
                className={cn(
                  "aspect-[4/3] w-full",
                  image.kind === "photo" ? "object-cover" : "object-contain p-4",
                )}
              />
            </button>
            <figcaption className="flex flex-1 flex-col gap-1 px-3 py-2.5">
              <p
                className={cn(
                  "text-[0.8rem] leading-snug",
                  image.alt ? "text-slate-700" : "italic text-slate-400",
                )}
              >
                {image.alt || (image.kind === "photo" ? "No description (alt text)" : "Decorative")}
              </p>
              <p className="truncate font-mono text-[0.68rem] text-slate-400" title={image.src}>
                {fileOf(image.src)}
              </p>
              {image.pages ? (
                <p className="text-[0.7rem] text-slate-500">
                  Used on {image.pages.length} {image.pages.length === 1 ? "page" : "pages"}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => comment(image)}
                className="mt-auto inline-flex items-center gap-1 self-start pt-1 text-[0.75rem] font-semibold text-brand hover:underline"
              >
                <MessageSquarePlus className="size-3.5" /> Comment
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
      {current ? (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-navy-deep/85 p-4 backdrop-blur-sm"
          onClick={() => setOpen(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Image"
        >
          <figure
            className="max-h-full max-w-5xl overflow-auto rounded-xl bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={current.src}
              alt={current.alt}
              className="max-h-[75vh] w-auto object-contain"
            />
            <figcaption className="space-y-1 p-4 text-sm">
              <p className="text-slate-800">{current.alt || "No description (alt text)"}</p>
              <p className="font-mono text-xs text-slate-500">{current.src}</p>
              {current.pages ? (
                <p className="text-xs text-slate-500">Used on: {current.pages.join(", ")}</p>
              ) : null}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(null);
                    comment(current);
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-brand"
                >
                  Comment on this image
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(null)}
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </figcaption>
          </figure>
        </div>
      ) : null}
    </>
  );
}
