/** Shared pieces of the client website review (/site-review). */
import { Check, Loader2, PencilLine, Undo2, X } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import {
  FEEDBACK_KINDS,
  feedbackKind,
  type FactDecision,
  type FeedbackKind,
  type Mark,
  type PageDecision,
  type ReviewFeedback,
} from "@/data/site-review";
import { cn } from "@/lib/utils";
import { FLAG_CATEGORIES, type Block, type FlagCategory, type Section } from "./review-extract";
import { KindPicker } from "./review-kinds";
import { useReview, type NewFeedback } from "./useReview";

export const timeAgo = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days}d ago` : new Date(iso).toLocaleDateString();
};

/* ------------------------------------------------------------- Status -- */

export function StatusDot({
  status,
  className,
}: {
  status: PageDecision | undefined;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-full border",
        status === "approved"
          ? "border-emerald-500 bg-emerald-500 text-white"
          : status === "changes"
            ? "border-safety-red bg-safety-red text-white"
            : "border-slate-300 bg-white",
        className,
      )}
      role="img"
      aria-label={
        status === "approved" ? "Approved" : status === "changes" ? "Needs changes" : "To review"
      }
    >
      {status === "approved" ? (
        <Check className="size-2.5" strokeWidth={4} />
      ) : status === "changes" ? (
        <PencilLine className="size-2.5" strokeWidth={3} />
      ) : null}
    </span>
  );
}

export function StatusPill({ status }: { status: PageDecision | undefined }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold",
        status === "approved"
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
          : status === "changes"
            ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200"
            : "bg-slate-100 text-slate-600",
      )}
    >
      {status === "approved" ? "Approved" : status === "changes" ? "Needs changes" : "To review"}
    </span>
  );
}

/** Correct / Incorrect buttons for a fact or a confirm item. */
export function ConfirmFlag({
  mark,
  onConfirm,
  onFlag,
  onClear,
  compact = false,
}: {
  mark: Mark<FactDecision> | undefined;
  onConfirm: () => void;
  onFlag: () => void;
  onClear: () => void;
  compact?: boolean;
}) {
  if (mark)
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.75rem] font-semibold",
            mark.status === "confirmed"
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
              : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
          )}
          title={`${mark.status === "confirmed" ? "Confirmed" : "Flagged"} by ${mark.by} · ${timeAgo(mark.at)}`}
        >
          {mark.status === "confirmed" ? (
            <Check className="size-3.5" strokeWidth={3} />
          ) : (
            <X className="size-3.5" strokeWidth={3} />
          )}
          {mark.status === "confirmed" ? "Correct" : "Flagged"}
        </span>
        <button
          type="button"
          onClick={onClear}
          className="grid size-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Undo"
          title="Undo"
        >
          <Undo2 className="size-3.5" />
        </button>
      </span>
    );
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={onConfirm}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white font-semibold text-emerald-700 transition hover:bg-emerald-50",
          compact ? "px-2 py-1 text-[0.75rem]" : "px-2.5 py-1.5 text-[0.8rem]",
        )}
      >
        <Check className="size-3.5" strokeWidth={3} /> Correct
      </button>
      <button
        type="button"
        onClick={onFlag}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white font-semibold text-rose-700 transition hover:bg-rose-50",
          compact ? "px-2 py-1 text-[0.75rem]" : "px-2.5 py-1.5 text-[0.8rem]",
        )}
      >
        <X className="size-3.5" strokeWidth={3} /> Incorrect
      </button>
    </span>
  );
}

/* ------------------------------------------------------- Flag colors -- */

export const FLAG_TONE: Record<FlagCategory, string> = {
  contact: "bg-sky-100 text-sky-900 ring-sky-200",
  address: "bg-teal-100 text-teal-900 ring-teal-200",
  registration: "bg-violet-100 text-violet-900 ring-violet-200",
  credential: "bg-indigo-100 text-indigo-900 ring-indigo-200",
  stat: "bg-amber-100 text-amber-900 ring-amber-200",
  claim: "bg-rose-100 text-rose-900 ring-rose-200",
  reference: "bg-emerald-100 text-emerald-900 ring-emerald-200",
};

export const flagLabel = (id: FlagCategory) =>
  FLAG_CATEGORIES.find((item) => item.id === id)?.label ?? id;

/* --------------------------------------------------------------- Text -- */

export const BLOCK_LABEL: Record<Block["type"], string> = {
  h1: "Main heading",
  h2: "Heading",
  h3: "Subheading",
  h4: "Minor heading",
  p: "Paragraph",
  li: "List item",
  quote: "Quote",
  caption: "Caption",
  label: "Label",
  button: "Button",
  link: "Link",
  field: "Form field",
  options: "Choices",
  cell: "Table",
  text: "Text",
  image: "Image",
};

/** Plain-text version of a page's sections (downloads and copying). */
export function sectionsToText(sections: Section[]) {
  return sections
    .map(
      (section) =>
        `## ${section.label}\n` +
        section.blocks
          .map((block) => {
            if (block.type === "image") return `[Image: ${block.text}]`;
            if (block.type === "li") return `• ${block.text}`;
            if (block.type.startsWith("h")) return `${block.type.toUpperCase()}: ${block.text}`;
            if (block.type === "button" || block.type === "link")
              return `[${BLOCK_LABEL[block.type]}: ${block.text}${block.href ? ` → ${block.href}` : ""}]`;
            return block.text;
          })
          .join("\n"),
    )
    .join("\n\n");
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number | undefined }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist">
      <div className="flex min-w-max gap-1 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={value === tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              "-mb-px inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors",
              value === tab.id
                ? "border-brand text-brand-ink"
                : "border-transparent text-slate-500 hover:text-brand-ink",
            )}
          >
            {tab.label}
            {tab.count !== undefined ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[0.7rem]",
                  value === tab.id ? "bg-brand text-white" : "bg-slate-100 text-slate-500",
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A thin progress bar with a label. */
export function Meter({
  value,
  total,
  tone = "emerald",
  className,
}: {
  value: number;
  total: number;
  tone?: "emerald" | "brand" | "amber";
  className?: string;
}) {
  const percent = total ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div
      className={cn("h-2 overflow-hidden rounded-full bg-slate-100", className)}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500",
          tone === "emerald" ? "bg-emerald-500" : tone === "amber" ? "bg-amber-500" : "bg-brand",
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

/** Circular progress (launch readiness). */
export function Ring({
  percent,
  size = 44,
  dark = false,
}: {
  percent: number;
  size?: number;
  dark?: boolean;
}) {
  const stroke = size > 60 ? 8 : 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        className={dark ? "stroke-white/15" : "stroke-slate-200"}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - percent / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="stroke-emerald-500 transition-[stroke-dashoffset] duration-700"
      />
    </svg>
  );
}

/* ----------------------------------------------------------- Composer -- */

export type ComposerRequest = Omit<NewFeedback, "body"> & {
  title?: string;
  placeholder?: string;
  kinds?: FeedbackKind[];
  onSaved?: (item: ReviewFeedback) => void;
};

const ComposerContext = createContext<(request: ComposerRequest) => void>(() => {});

/** Opens the feedback composer from anywhere in the review. */
export const useComposer = () => useContext(ComposerContext);

export function ComposerProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ComposerRequest | null>(null);
  return (
    <ComposerContext.Provider value={setRequest}>
      {children}
      {request ? <Composer request={request} onClose={() => setRequest(null)} /> : null}
    </ComposerContext.Provider>
  );
}

function Composer({ request, onClose }: { request: ComposerRequest; onClose: () => void }) {
  const { addFeedback, reviewer } = useReview();
  const [name, setName] = useState("");
  const kinds = request.kinds ?? FEEDBACK_KINDS.map((item) => item.id);
  const [kind, setKind] = useState<FeedbackKind>(request.kind);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    field.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = async () => {
    const note = body.trim() || (kind === "remove" ? "Please remove this." : "");
    if (!note || saving || (!reviewer && !name.trim())) return;
    setSaving(true);
    const item = await addFeedback(
      {
        path: request.path,
        kind,
        body: note,
        ...(request.quote ? { quote: request.quote } : {}),
        ...(request.ref ? { ref: request.ref } : {}),
      },
      reviewer ? undefined : name,
    );
    setSaving(false);
    if (item) {
      request.onSaved?.(item);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-navy-deep/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Close"
      />
      <div className="relative w-full max-w-lg rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="composer-title"
            className="font-display text-xl font-bold uppercase text-brand-ink"
          >
            {request.title ?? "Suggest an edit"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>
        {kinds.length > 1 ? (
          <div className="mt-3">
            <KindPicker value={kind} onChange={setKind} kinds={kinds} />
          </div>
        ) : null}
        {request.quote ? (
          <blockquote className="mt-4 max-h-32 overflow-y-auto rounded-lg border-l-4 border-mist bg-slate-50 px-3 py-2 text-sm text-slate-700">
            {request.quote}
          </blockquote>
        ) : null}
        <label className="mt-4 block">
          <span className="text-sm font-semibold text-slate-800">{feedbackKind(kind).prompt}</span>
          <textarea
            ref={field}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void save();
            }}
            rows={4}
            maxLength={4000}
            placeholder={request.placeholder ?? feedbackKind(kind).placeholder}
            className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </label>
        {!reviewer ? (
          <label className="mt-3 block">
            <span className="text-sm font-semibold text-slate-800">Your name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              autoComplete="name"
              placeholder="So Cardinal Consulting knows who to follow up with"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
          </label>
        ) : null}
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Sent to Cardinal Consulting, your web developer. ⌘/Ctrl + Enter to save.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={
                (!body.trim() && kind !== "remove") || saving || (!reviewer && !name.trim())
              }
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-ink disabled:opacity-50 sm:flex-none"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              Send edit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- Name prompt -- */

export function NamePrompt() {
  const { namePrompt, closeNamePrompt, reviewer } = useReview();
  const [name, setName] = useState(reviewer);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (namePrompt) {
      setName(reviewer);
      setTimeout(() => field.current?.focus(), 30);
    }
  }, [namePrompt, reviewer]);
  if (!namePrompt) return null;
  return (
    <div
      className="fixed inset-0 z-[96] grid place-items-center bg-navy-deep/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="name-title"
    >
      <form
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) closeNamePrompt(name);
        }}
      >
        <h2 id="name-title" className="font-display text-xl font-bold uppercase text-brand-ink">
          Who’s reviewing?
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Your name is saved with each approval and comment so Cardinal Consulting knows who to
          follow up with.
        </p>
        <input
          ref={field}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          autoComplete="name"
          placeholder="Your name"
          aria-label="Your name"
          className="mt-4 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
        />
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => closeNamePrompt(null)}
            className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="flex-1 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </form>
    </div>
  );
}

/* --------------------------------------------------------- Live thumb -- */

// At most a few live thumbnails load at once, so scrolling stays smooth.
let active = 0;
const waiting: (() => void)[] = [];
const acquire = () =>
  new Promise<void>((resolve) => {
    if (active < 3) {
      active += 1;
      resolve();
    } else waiting.push(resolve);
  });
const release = () => {
  const next = waiting.shift();
  if (next) next();
  else active = Math.max(0, active - 1);
};

/**
 * A live, always-current thumbnail of a page: the real page in a scaled,
 * non-interactive frame, loaded only while it's on screen.
 */
export function LiveThumb({ path, label }: { path: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      { rootMargin: "200px" },
    );
    const sizer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(node);
    sizer.observe(node);
    return () => {
      observer.disconnect();
      sizer.disconnect();
    };
  }, []);

  // A loading slot is held until the frame has loaded (or gives up after 10s).
  const holding = useRef(false);
  const letGo = () => {
    if (holding.current) {
      holding.current = false;
      release();
    }
  };
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void acquire().then(() => {
      holding.current = true;
      if (cancelled) letGo();
      else {
        setReady(true);
        timer = setTimeout(letGo, 10_000);
      }
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      setReady(false);
      setLoaded(false);
      letGo();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- letGo only touches a ref
  }, [visible]);

  const scale = width / 1440;
  return (
    <div ref={box} className="relative aspect-[16/10] overflow-hidden bg-slate-100">
      <div
        className={cn(
          "absolute inset-0 grid place-items-center bg-slate-100 text-xs font-medium text-slate-400 transition-opacity",
          loaded ? "opacity-0" : "animate-pulse opacity-100",
        )}
      >
        {label}
      </div>
      {ready && width ? (
        <iframe
          src={path}
          title={`Live thumbnail of ${label}`}
          tabIndex={-1}
          aria-hidden="true"
          loading="lazy"
          onLoad={() => {
            setLoaded(true);
            letGo();
          }}
          className={cn(
            "pointer-events-none absolute left-0 top-0 origin-top-left border-0 bg-white transition-opacity duration-300",
            loaded ? "opacity-100" : "opacity-0",
          )}
          style={{ width: 1440, height: 900, transform: `scale(${scale})` }}
        />
      ) : null}
    </div>
  );
}
