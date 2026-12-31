/**
 * Review mode tools over the live public site (loaded on demand by
 * ReviewModeButton): mark an area and say what to change, remove or add,
 * approve the page, and manage the edits already made: see exactly where
 * each one is, mark it done or reopen it, and change or withdraw your own.
 * Shares the review store with /site-review, so everything appears there and
 * in /admin instantly.
 *
 * Deep link: any page with ?review&edit=<number> opens review mode with that
 * edit highlighted (used by the admin and the review dashboard).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useRouterState } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Crop,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  MessageSquareText,
  Pencil,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  LIMITS,
  REVIEW_PATH,
  feedbackRef,
  pageNameFrom,
  type FeedbackKind,
  type ReviewFeedback,
  isPending,
} from "@/data/site-review";
import {
  addReviewMarkup,
  editReviewFeedback,
  getReview,
  saveReviewDecisions,
  setReviewFeedbackStatus,
  withdrawReviewFeedback,
  type ReviewChange,
} from "@/lib/review-api";
import { cn } from "@/lib/utils";
import { ImageSwapLayer } from "./ImageSwap";
import { DrawSurface, EditComposer, captureArea, deviceFor, type Capture } from "./ReviewMarkup";
import { collectEditContext } from "./edit-context";
import { KindPicker, KindPill } from "./review-kinds";
import { NAME_KEY } from "./useReview";

const KEY = ["site-review"] as const;
const TIP_KEY = "ras-edit-tip-seen";

const readName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
};
const saveName = (name: string) => {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* storage blocked */
  }
};

const ago = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

type Asking = { label: string; then: (name: string) => void };

export default function SiteEditMode({ onExit }: { onExit: () => void }) {
  const client = useQueryClient();
  const router = useRouter();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const review = useQuery({
    queryKey: KEY,
    queryFn: () => getReview(),
    refetchInterval: 4_000,
    refetchOnWindowFocus: true,
  });
  const [name, setName] = useState("");
  const [marking, setMarking] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [panel, setPanel] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [width, setWidth] = useState(1440);
  const pendingEdit = useRef<number | null>(null);

  useEffect(() => {
    setName(readName());
    setWidth(window.innerWidth);
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    try {
      if (!localStorage.getItem(TIP_KEY)) {
        setPanel(true);
        localStorage.setItem(TIP_KEY, "1");
      }
    } catch {
      /* storage blocked */
    }
    return () => window.removeEventListener("resize", onResize);
  }, []);
  // Leaving a page closes whatever was half done on it, and picks up a
  // ?edit=<number> link to highlight.
  useEffect(() => {
    setMarking(false);
    setCapture(null);
    const url = new URL(window.location.href);
    // ?review&swap opens the page with "Swap images" on (from the review page).
    if (url.searchParams.has("swap")) {
      setSwapping(true);
      setPanel(false);
      url.searchParams.delete("swap");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    const edit = Number(url.searchParams.get("edit"));
    if (edit > 0) {
      pendingEdit.current = edit;
      url.searchParams.delete("edit");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
  }, [path]);
  // E starts marking (when not typing); Esc cancels inside the drawing layer.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "e" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (capture || asking) return;
      event.preventDefault();
      setPanel(false);
      setMarking(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [capture, asking]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!focus) return;
    const timer = setTimeout(() => setFocus(null), 4500);
    return () => clearTimeout(timer);
  }, [focus]);

  const all = useMemo(() => review.data?.feedback ?? [], [review.data]);
  const status = review.data?.decisions.pages[path]?.status;
  const edits = useMemo(
    () => all.filter((item) => item.path === path).sort((a, b) => b.number - a.number),
    [all, path],
  );
  const open = edits.filter((item) => isPending(item)).length;
  const device = deviceFor(width);
  const fits = (item: ReviewFeedback) =>
    Boolean(item.spot) && (item.spot!.device === device || Math.abs(item.spot!.width - width) < 80);
  const pins = edits.filter((item) => item.status !== "dismissed" && fits(item));

  /** Scrolls to an edit (opening its page first if needed) and highlights it. */
  const jump = useCallback(
    (item: ReviewFeedback) => {
      if (item.path !== path && item.path.startsWith("/")) {
        router.history.push(`${item.path}?edit=${item.number}`);
        return;
      }
      setFocus(item.id);
      setExpanded(item.id);
      const section = item.context?.sectionId
        ? document.getElementById(item.context.sectionId)
        : null;
      if (item.spot && (fits(item) || !section))
        window.scrollTo({ top: Math.max(0, item.spot.y - 180), behavior: "smooth" });
      else section?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [path, router, width],
  );

  // Highlight the edit a link pointed to, once the review has loaded.
  useEffect(() => {
    const number = pendingEdit.current;
    if (!number || !review.data) return;
    pendingEdit.current = null;
    const item = review.data.feedback.find((entry) => entry.number === number);
    if (!item) return;
    setPanel(true);
    // Let the page lay out before scrolling to it.
    setTimeout(() => jump(item), 350);
  }, [review.data, jump, path]);

  const refresh = () => client.invalidateQueries({ queryKey: KEY });
  const decide = useMutation({
    mutationFn: (vars: { reviewer: string; changes: ReviewChange[] }) =>
      saveReviewDecisions({ data: vars }),
    onSuccess: refresh,
  });
  const setStatus = useMutation({
    mutationFn: (vars: { id: string; reviewer: string; status: "open" | "resolved" }) =>
      setReviewFeedbackStatus({ data: vars }),
    onSuccess: (_, vars) => {
      void refresh();
      setToast(vars.status === "resolved" ? "Marked done." : "Reopened.");
    },
  });
  const rewrite = useMutation({
    mutationFn: (vars: { id: string; reviewer: string; kind: FeedbackKind; body: string }) =>
      editReviewFeedback({ data: vars }),
    onSuccess: () => {
      void refresh();
      setToast("Edit updated.");
    },
  });
  const withdraw = useMutation({
    mutationFn: (vars: { id: string; reviewer: string }) => withdrawReviewFeedback({ data: vars }),
    onSuccess: () => {
      void refresh();
      setToast("Edit withdrawn.");
    },
  });

  /** Runs an action that needs the reviewer's name, asking for it first if needed. */
  const withName = (label: string, then: (reviewer: string) => void) =>
    name ? then(name) : setAsking({ label, then });

  const approve = (reviewer: string) => {
    decide.mutate(
      { reviewer, changes: [{ type: "page", key: path, status: "approved" }] },
      { onSuccess: () => setToast("Page approved. Thank you!") },
    );
  };

  const finish = async (box: { x: number; y: number; w: number; h: number }) => {
    const spot = {
      device: deviceFor(window.innerWidth),
      width: Math.round(window.innerWidth),
      x: Math.round(window.scrollX + box.x),
      y: Math.round(window.scrollY + box.y),
      w: Math.round(box.w),
      h: Math.round(box.h),
    };
    setBusy(true);
    const context = collectEditContext(window, box);
    const blob = await captureArea(window, box);
    setBusy(false);
    setCapture({ blob, image: blob ? URL.createObjectURL(blob) : null, spot, context });
  };

  const submit = useCallback(
    async ({
      kind,
      body,
      name: typed,
    }: {
      kind: ReviewFeedback["kind"];
      body: string;
      name: string | undefined;
    }) => {
      if (!capture) return false;
      const reviewer = (typed ?? name).trim().slice(0, LIMITS.name);
      if (!reviewer) return false;
      if (typed) {
        saveName(reviewer);
        setName(reviewer);
      }
      const form = new FormData();
      form.set("reviewer", reviewer);
      form.set("path", path);
      form.set("kind", kind);
      form.set("body", body);
      form.set("source", "site");
      form.set("spot", JSON.stringify(capture.spot));
      if (capture.context) form.set("context", JSON.stringify(capture.context));
      if (capture.blob) form.set("shot", capture.blob, "edit.jpg");
      try {
        await addReviewMarkup({ data: form });
        if (kind !== "question" && status !== "changes")
          await saveReviewDecisions({
            data: { reviewer, changes: [{ type: "page", key: path, status: "changes" }] },
          });
        await client.invalidateQueries({ queryKey: KEY });
        setToast("Sent to Cardinal Consulting.");
        return true;
      } catch {
        return false;
      }
    },
    [capture, client, name, path, status],
  );

  return (
    <>
      {/* Edits already marked on this page, pinned where they were drawn. */}
      {swapping ? <ImageSwapLayer name={name} askName={withName} /> : null}

      {!marking && !swapping && pins.length
        ? createPortal(
            <div
              data-review-skip
              className="pointer-events-none absolute left-0 top-0 z-[70] w-full font-sans"
            >
              {pins.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "absolute rounded-[3px] border-2 border-dashed transition-shadow",
                    isPending(item) ? "border-safety-red" : "border-emerald-500",
                    focus === item.id &&
                      "border-solid shadow-[0_0_0_6px_rgb(214_40_40/0.22),0_0_0_9999px_rgb(10_24_48/0.28)]",
                  )}
                  style={{
                    left: item.spot!.x,
                    top: item.spot!.y,
                    width: item.spot!.w,
                    height: item.spot!.h,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setPanel(true);
                      setExpanded(item.id);
                      setFocus(item.id);
                    }}
                    className={cn(
                      "pointer-events-auto absolute -left-2.5 -top-3 rounded-full px-1.5 py-0.5 text-[0.7rem] font-bold text-white shadow transition-transform hover:scale-110",
                      isPending(item) ? "bg-safety-red" : "bg-emerald-600",
                    )}
                    title={item.context?.summary ?? item.body}
                    aria-label={`Edit ${feedbackRef(item.number)}: ${item.body}`}
                  >
                    {feedbackRef(item.number)}
                  </button>
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}

      {marking ? (
        <DrawSurface
          fixed
          busy={busy}
          locked={Boolean(capture)}
          hint="Click anything to mark it, or drag a box around an area"
          onDrawn={(box) => void finish(box)}
          onCancel={() => setMarking(false)}
        />
      ) : null}

      {capture ? (
        <EditComposer
          capture={capture}
          needName={!name}
          onSubmit={submit}
          onClose={(sent) => {
            setCapture(null);
            if (sent) setMarking(false);
          }}
        />
      ) : null}

      {asking ? (
        <NameDialog
          action={asking.label}
          onCancel={() => setAsking(null)}
          onSave={(value) => {
            saveName(value);
            setName(value);
            setAsking(null);
            asking.then(value);
          }}
        />
      ) : null}

      {/* Toolbar */}
      <div
        data-review-skip
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-3 font-sans",
          marking && "hidden",
        )}
      >
        {toast ? (
          <p
            role="status"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg animate-in fade-in slide-in-from-bottom-2"
          >
            <Check className="size-4" strokeWidth={3} /> {toast}
          </p>
        ) : null}

        {panel ? (
          <EditsPanel
            all={all}
            path={path}
            name={name}
            expanded={expanded}
            device={device}
            busy={setStatus.isPending || rewrite.isPending || withdraw.isPending}
            onExpand={setExpanded}
            onClose={() => setPanel(false)}
            onMark={() => {
              setPanel(false);
              setMarking(true);
            }}
            onJump={jump}
            onStatus={(item, next) =>
              withName(next === "resolved" ? "Mark done" : "Reopen", (reviewer) =>
                setStatus.mutate({ id: item.id, reviewer, status: next }),
              )
            }
            onRewrite={(item, kind, body) =>
              rewrite.mutateAsync({ id: item.id, reviewer: name, kind, body }).then(
                () => true,
                () => false,
              )
            }
            onWithdraw={(item) => {
              if (window.confirm(`Withdraw edit ${feedbackRef(item.number)}?`))
                withdraw.mutate({ id: item.id, reviewer: name });
            }}
          />
        ) : null}

        <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl bg-navy-deep/95 p-1.5 text-white shadow-[0_24px_60px_-20px_rgb(0_0_0/0.65)] ring-1 ring-white/10 backdrop-blur [scrollbar-width:none]">
          <span className="hidden items-center gap-2 whitespace-nowrap pl-3 pr-2 text-[0.78rem] font-semibold text-white/80 md:inline-flex">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            Review mode
          </span>
          <span className="mx-1 hidden h-6 w-px bg-white/15 md:block" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              setSwapping(false);
              setMarking(true);
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-deep transition-colors hover:bg-mist"
          >
            <Crop className="size-4" /> Mark an edit
            <kbd className="hidden rounded border border-navy-deep/20 px-1 font-sans text-[0.68rem] font-semibold text-navy-deep/60 lg:inline">
              E
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => {
              setPanel(false);
              setSwapping((value) => !value);
            }}
            aria-pressed={swapping}
            title="Click any photo on the page to swap it"
            className={cn(
              "inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
              swapping ? "bg-mist text-navy-deep" : "text-white hover:bg-white/10",
            )}
          >
            <ImagePlus className="size-4" />
            {swapping ? "Done swapping" : "Swap images"}
          </button>
          {status === "approved" ? (
            <button
              type="button"
              onClick={() =>
                withName("Undo approval", (reviewer) =>
                  decide.mutate({
                    reviewer,
                    changes: [{ type: "page", key: path, status: null }],
                  }),
                )
              }
              className="group inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-300 transition-colors hover:bg-white/10"
              title="Undo approval"
            >
              <Check className="size-4 group-hover:hidden" strokeWidth={3} />
              <Undo2 className="hidden size-4 group-hover:block" />
              Approved
            </button>
          ) : (
            <button
              type="button"
              onClick={() => withName("Approve page", approve)}
              disabled={decide.isPending}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
            >
              {decide.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" strokeWidth={3} />
              )}
              Approve page
            </button>
          )}
          <button
            type="button"
            onClick={() => setPanel((value) => !value)}
            aria-expanded={panel}
            className={cn(
              "inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              panel ? "bg-white/15" : "hover:bg-white/10",
            )}
          >
            <MessageSquareText className="size-4" />
            <span className="hidden sm:inline">Edits</span>
            {open ? (
              <span className="rounded-full bg-safety-red px-1.5 text-[0.72rem] font-bold">
                {open}
              </span>
            ) : null}
          </button>
          <span className="mx-1 h-6 w-px bg-white/15" aria-hidden="true" />
          <button
            type="button"
            onClick={onExit}
            className="grid size-10 shrink-0 place-items-center rounded-xl text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Leave review mode"
            title="Leave review mode"
          >
            <X className="size-4.5" />
          </button>
        </div>
      </div>
    </>
  );
}

/* --------------------------------------------------------- Edits panel -- */

function EditsPanel({
  all,
  path,
  name,
  expanded,
  device,
  busy,
  onExpand,
  onClose,
  onMark,
  onJump,
  onStatus,
  onRewrite,
  onWithdraw,
}: {
  all: ReviewFeedback[];
  path: string;
  name: string;
  expanded: string | null;
  device: string;
  busy: boolean;
  onExpand: (id: string | null) => void;
  onClose: () => void;
  onMark: () => void;
  onJump: (item: ReviewFeedback) => void;
  onStatus: (item: ReviewFeedback, status: "open" | "resolved") => void;
  onRewrite: (item: ReviewFeedback, kind: FeedbackKind, body: string) => Promise<boolean>;
  onWithdraw: (item: ReviewFeedback) => void;
}) {
  const [scope, setScope] = useState<"page" | "site">("page");
  const [show, setShow] = useState<"open" | "done" | "all">("open");
  const listRef = useRef<HTMLUListElement>(null);

  const inScope = all.filter((item) => (scope === "page" ? item.path === path : true));
  const items = inScope
    .filter((item) =>
      show === "all" ? true : show === "open" ? isPending(item) : !isPending(item),
    )
    .sort((a, b) => b.number - a.number);
  const counts = {
    open: inScope.filter((item) => isPending(item)).length,
    done: inScope.filter((item) => !isPending(item)).length,
  };

  // Bring the expanded edit into view (e.g. after clicking its pin).
  useEffect(() => {
    if (!expanded) return;
    listRef.current
      ?.querySelector(`[data-edit="${expanded}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const item = all.find((entry) => entry.id === expanded);
    if (item && !isPending(item) && show === "open") setShow("all");
    if (item && item.path !== path && scope === "page") setScope("site");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

  return (
    <div className="pointer-events-auto flex max-h-[min(70vh,40rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.5)] ring-1 ring-slate-200 animate-in fade-in slide-in-from-bottom-2">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 pb-2 pt-3">
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
          {(
            [
              ["page", "This page"],
              ["site", "All pages"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              aria-pressed={scope === id}
              className={cn(
                "rounded-md px-2.5 py-1.5 transition-colors",
                scope === id
                  ? "bg-white text-brand-ink shadow-sm"
                  : "text-slate-500 hover:text-slate-800",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="flex gap-1 border-b border-slate-100 px-4 py-2 text-xs">
        {(
          [
            ["open", `Open · ${counts.open}`],
            ["done", `Done · ${counts.done}`],
            ["all", "All"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setShow(id)}
            aria-pressed={show === id}
            className={cn(
              "rounded-full px-2.5 py-1 font-semibold transition-colors",
              show === id ? "bg-brand-ink text-white" : "text-slate-500 hover:bg-slate-100",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {items.length ? (
        <ul ref={listRef} className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
          {items.map((item) => (
            <EditRow
              key={item.id}
              item={item}
              mine={Boolean(name) && item.by === name}
              here={item.path === path}
              device={device}
              open={expanded === item.id}
              busy={busy}
              onToggle={() => onExpand(expanded === item.id ? null : item.id)}
              onJump={() => onJump(item)}
              onStatus={(next) => onStatus(item, next)}
              onRewrite={(kind, body) => onRewrite(item, kind, body)}
              onWithdraw={() => onWithdraw(item)}
            />
          ))}
        </ul>
      ) : inScope.length ? (
        <p className="px-4 py-6 text-center text-sm text-slate-500">
          {show === "open"
            ? "Nothing open here. Everything’s been handled."
            : "No edits in this list."}
        </p>
      ) : (
        <div className="space-y-3 px-4 py-4 text-sm text-slate-600">
          <p>
            <strong className="text-brand-ink">How it works:</strong> press{" "}
            <strong>Mark an edit</strong>, drag a box around anything (text, a photo, a whole
            section) and say what to change, remove or add. We record exactly where it is on the
            page. When a page looks right, press <strong>Approve page</strong>.
          </p>
          <button
            type="button"
            onClick={onMark}
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-ink"
          >
            <Crop className="size-4" /> Mark your first edit
          </button>
        </div>
      )}
      <a
        href={`${REVIEW_PATH}?page=${encodeURIComponent(path)}`}
        className="block border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-brand hover:bg-mist-soft"
      >
        Open the full review dashboard
      </a>
    </div>
  );
}

function EditRow({
  item,
  mine,
  here,
  device,
  open,
  busy,
  onToggle,
  onJump,
  onStatus,
  onRewrite,
  onWithdraw,
}: {
  item: ReviewFeedback;
  mine: boolean;
  here: boolean;
  device: string;
  open: boolean;
  busy: boolean;
  onToggle: () => void;
  onJump: () => void;
  onStatus: (status: "open" | "resolved") => void;
  onRewrite: (kind: FeedbackKind, body: string) => Promise<boolean>;
  onWithdraw: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>(item.kind);
  const [body, setBody] = useState(item.body);
  const context = item.context;
  const page = context ? pageNameFrom(context.pageTitle, item.path) : item.path;
  const done = !isPending(item);

  return (
    <li data-edit={item.id} className={cn(open && "bg-slate-50/70")}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50"
      >
        {item.shot ? (
          <img
            src={item.shot}
            alt=""
            loading="lazy"
            className={cn(
              "size-14 shrink-0 rounded-md border border-slate-200 bg-slate-100 object-cover",
              done && "opacity-60",
            )}
          />
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-400">{feedbackRef(item.number)}</span>
            <KindPill kind={item.kind} />
            {done ? (
              <span className="text-[0.72rem] font-semibold text-emerald-600">
                ✓ {item.status === "resolved" ? "Done" : "Closed"}
              </span>
            ) : item.status === "in_progress" ? (
              <span className="text-[0.72rem] font-semibold text-blue-600">In progress</span>
            ) : null}
          </span>
          <span
            className={cn(
              "mt-1 line-clamp-2 block text-sm text-slate-800",
              done && "text-slate-500",
            )}
          >
            {item.body}
          </span>
          <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-400">
            {!here ? (
              <>
                <MapPin className="size-3 shrink-0" /> {page} ·{" "}
              </>
            ) : null}
            {item.by} · {ago(item.at)}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "mt-1 size-4 shrink-0 text-slate-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="space-y-3 px-4 pb-4 text-sm">
          {context ? (
            <dl className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-[0.8rem]">
              <div>
                <dt className="text-[0.7rem] font-semibold text-slate-400">Where</dt>
                <dd className="font-medium text-slate-800">{context.where}</dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold text-slate-400">What to do</dt>
                <dd className="text-slate-700">{context.summary}</dd>
              </div>
              {context.text ? (
                <div>
                  <dt className="text-[0.7rem] font-semibold text-slate-400">Text in the box</dt>
                  <dd className="line-clamp-4 border-l-2 border-slate-200 pl-2 italic text-slate-600">
                    {context.text}
                  </dd>
                </div>
              ) : null}
              <div className="text-[0.72rem] text-slate-400">
                Marked on {item.spot?.device ?? "a screen"} ({context.viewport}) · {context.browser}
                {item.spot && item.spot.device !== device && here
                  ? ". You’re on a different screen size, so the box may sit slightly off."
                  : ""}
              </div>
            </dl>
          ) : null}

          {item.response ? (
            <p className="rounded-lg bg-mist-soft px-3 py-2 text-[0.8rem] text-brand-ink">
              <strong>Cardinal Consulting:</strong> {item.response}
            </p>
          ) : null}

          {editing ? (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!body.trim()) return;
                void onRewrite(kind, body.trim()).then((ok) => ok && setEditing(false));
              }}
            >
              <KindPicker value={kind} onChange={setKind} />
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={LIMITS.body}
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setKind(item.kind);
                    setBody(item.body);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || !body.trim()}
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-ink disabled:opacity-50"
                >
                  Save edit
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              <Action onClick={onJump} icon={LocateFixed}>
                {here ? "Show on page" : `Go to ${page}`}
              </Action>
              {done ? (
                <Action onClick={() => onStatus("open")} icon={RotateCcw} disabled={busy}>
                  Reopen
                </Action>
              ) : (
                <Action
                  onClick={() => onStatus("resolved")}
                  icon={Check}
                  disabled={busy}
                  tone="green"
                >
                  Mark done
                </Action>
              )}
              {mine && !done ? (
                <>
                  <Action onClick={() => setEditing(true)} icon={Pencil}>
                    Edit
                  </Action>
                  <Action onClick={onWithdraw} icon={Trash2} disabled={busy} tone="red">
                    Withdraw
                  </Action>
                </>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </li>
  );
}

function Action({
  onClick,
  icon: Icon,
  children,
  disabled,
  tone = "default",
}: {
  onClick: () => void;
  icon: typeof Check;
  children: React.ReactNode;
  disabled?: boolean;
  tone?: "default" | "green" | "red";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50",
        tone === "green"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          : tone === "red"
            ? "border-red-200 text-safety-red hover:bg-red-50"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      <Icon className="size-3.5" />
      {children}
    </button>
  );
}

/* --------------------------------------------------------- Name dialog -- */

function NameDialog({
  action,
  onSave,
  onCancel,
}: {
  action: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState("");
  return (
    <div
      data-review-skip
      className="fixed inset-0 z-[96] flex items-end justify-center bg-navy-deep/55 font-sans backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-name-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onCancel}
        aria-label="Cancel"
      />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (value.trim()) onSave(value.trim().slice(0, LIMITS.name));
        }}
        className="relative w-full max-w-sm rounded-t-2xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-2xl"
      >
        <h2 id="review-name-title" className="text-base font-semibold">
          Who’s reviewing?
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Your name goes with your approvals and edits so Cardinal Consulting can follow up. You
          only need to enter it once.
        </p>
        <input
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={LIMITS.name}
          autoComplete="name"
          placeholder="Your name"
          className="mt-3 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!value.trim()}
            className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {action}
          </button>
        </div>
      </form>
    </div>
  );
}
