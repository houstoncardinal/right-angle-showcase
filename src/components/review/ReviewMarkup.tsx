/**
 * "Mark an edit": the reviewer drags a box around anything on a page, we
 * capture that area as an image, and they say what kind of edit it is and add
 * a note. The edit (note + screenshot + where it is) goes to /admin › Launch
 * readiness › Pending edits.
 *
 * Used in two places: over the live preview in /site-review (a same-origin
 * iframe) and directly on the public site in review mode. The capture redraws
 * the area from the page itself, so no screen-sharing permission is needed;
 * if a browser can't capture, the note still goes through with the position.
 */
import { Crop, Loader2, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

import { LIMITS, feedbackKind, type FeedbackKind, type ReviewSpot } from "@/data/site-review";
import { cn } from "@/lib/utils";
import { KindPicker } from "./review-kinds";
import { useReview } from "./useReview";
import { collectEditContext } from "./edit-context";

export type Box = { x: number; y: number; w: number; h: number };

/** Screen-size bucket for a page width (matches the preview's device toggle). */
export const deviceFor = (width: number) =>
  width < 640 ? "phone" : width < 1024 ? "tablet" : width < 1360 ? "laptop" : "desktop";

/* ------------------------------------------------------------ Capture -- */

let fontCss: Promise<string> | null = null;

const toDataUrl = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

/**
 * Every @font-face on the page with its font files inlined, so the capture
 * uses the site's real typefaces (an image can't load fonts on its own).
 */
async function embedFonts(doc: Document) {
  const rules: { css: string; base: string }[] = [];
  for (const sheet of Array.from(doc.styleSheets)) {
    let list: CSSRuleList;
    try {
      list = sheet.cssRules;
    } catch {
      continue; // another site's stylesheet
    }
    for (const rule of Array.from(list))
      if (rule.cssText.startsWith("@font-face"))
        rules.push({ css: rule.cssText, base: sheet.href ?? doc.baseURI });
  }
  const inlined = await Promise.all(
    rules.map(async ({ css, base }) => {
      let out = css;
      for (const match of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
        const src = match[1]!;
        if (src.startsWith("data:")) continue;
        try {
          out = out.replace(match[0], `url("${await toDataUrl(new URL(src, base).href)}")`);
        } catch {
          /* that weight falls back */
        }
      }
      return out;
    }),
  );
  return inlined.join("\n");
}

/**
 * Captures part of a window's visible page (the preview iframe's, or the
 * site's own). `area` is in that window's CSS pixels, relative to its viewport.
 */
export async function captureArea(win: Window | null | undefined, area: Box): Promise<Blob | null> {
  const doc = win?.document;
  if (!win || !doc?.body) return null;
  try {
    const { toCanvas } = await import("html-to-image");
    fontCss ??= embedFonts(doc).catch(() => "");
    const body = doc.body;
    const ratio = win.innerWidth < 800 ? 2 : Math.min(2, Math.max(1, 1600 / area.w));
    const left = win.scrollX + area.x;
    const top = win.scrollY + area.y;
    const work = toCanvas(body, {
      width: Math.round(area.w),
      height: Math.round(area.h),
      pixelRatio: ratio,
      backgroundColor: "#ffffff",
      fontEmbedCSS: await fontCss,
      // Keep the page laid out at its real width; shift it so the box is at 0,0.
      style: {
        width: `${body.clientWidth}px`,
        height: `${body.scrollHeight}px`,
        margin: "0",
        transform: `translate(${-left}px, ${-top}px)`,
        transformOrigin: "0 0",
      },
      filter: (node) => !(node instanceof HTMLElement && node.dataset["reviewSkip"] !== undefined),
      imagePlaceholder:
        "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
    });
    const canvas = await Promise.race([
      work,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 20_000)),
    ]);
    if (!canvas) return null;
    return await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.86),
    );
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------ Drawing -- */

/**
 * A crosshair surface for marking edits. Reports the box in its own pixels.
 *
 * `fixed` covers the viewport (live site): hovering highlights the element
 * under the pointer and a click marks it; dragging draws a custom box. The
 * page keeps scrolling natively underneath (the wheel is never intercepted).
 * Otherwise it fills its parent (the dashboard preview) and reports wheel
 * movement so the caller can scroll the preview.
 */
export function DrawSurface({
  fixed = false,
  busy,
  locked,
  hint,
  onDrawn,
  onCancel,
  onWheel,
}: {
  fixed?: boolean;
  busy: boolean;
  /** A box is waiting in the composer: stop drawing. */
  locked: boolean;
  hint: ReactNode;
  onDrawn: (box: Box) => void;
  onCancel: () => void;
  onWheel?: (deltaY: number) => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const frame = useRef(0);
  const [box, setBoxState] = useState<Box | null>(null);
  const [hover, setHover] = useState<Box | null>(null);
  // The latest box, for the pointer handlers (state may lag a frame behind).
  const current = useRef<Box | null>(null);
  const setBox = (next: Box | null) => {
    current.current = next;
    setBoxState(next);
  };
  useEffect(() => {
    if (!locked && !busy) setBox(null);
  }, [locked, busy]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !locked) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked, onCancel]);
  // The highlighted element moves when the page scrolls: drop it.
  useEffect(() => {
    if (!fixed) return;
    const clear = () => setHover(null);
    window.addEventListener("scroll", clear, { passive: true });
    return () => {
      window.removeEventListener("scroll", clear);
      cancelAnimationFrame(frame.current);
    };
  }, [fixed]);

  const point = (event: ReactPointerEvent) => {
    const rect = layer.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)),
    };
  };

  return (
    <div
      ref={layer}
      data-review-skip
      className={cn(
        "select-none",
        // Touch: dragging draws, so the page can't be panned while marking.
        "touch-none",
        fixed ? "fixed inset-0 z-[88]" : "absolute inset-0 z-10",
        busy ? "cursor-wait" : "cursor-crosshair",
      )}
      onPointerDown={(event) => {
        if (busy || locked) return;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* drawing still works without capture */
        }
        start.current = point(event);
        dragging.current = false;
      }}
      onPointerMove={(event) => {
        if (busy || locked) return;
        if (!start.current) {
          if (!fixed || event.pointerType === "touch") return;
          const { clientX, clientY } = event;
          cancelAnimationFrame(frame.current);
          frame.current = requestAnimationFrame(() => setHover(elementBoxAt(clientX, clientY)));
          return;
        }
        const here = point(event);
        if (
          !dragging.current &&
          Math.abs(here.x - start.current.x) < 6 &&
          Math.abs(here.y - start.current.y) < 6
        )
          return;
        dragging.current = true;
        setHover(null);
        setBox({
          x: Math.min(start.current.x, here.x),
          y: Math.min(start.current.y, here.y),
          w: Math.abs(here.x - start.current.x),
          h: Math.abs(here.y - start.current.y),
        });
      }}
      onPointerUp={(event) => {
        if (!start.current) return;
        start.current = null;
        if (dragging.current) {
          dragging.current = false;
          const drawn = current.current;
          if (!drawn || drawn.w < 10 || drawn.h < 10) {
            setBox(null);
            return;
          }
          onDrawn(drawn);
          return;
        }
        // A click (or tap) marks the element under it.
        const picked = fixed ? elementBoxAt(event.clientX, event.clientY) : null;
        if (picked) {
          setHover(null);
          setBox(picked);
          onDrawn(picked);
        }
      }}
      onPointerLeave={() => setHover(null)}
      onWheel={(event) => {
        if (!locked && onWheel) onWheel(event.deltaY);
      }}
    >
      {box && box.w > 0 ? (
        <div
          className="pointer-events-none absolute rounded-[3px] border-2 border-safety-red shadow-[0_0_0_9999px_rgb(15_24_48/0.45)]"
          style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
        >
          {busy ? (
            <span className="absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-ink shadow-lg">
              <Loader2 className="size-3.5 animate-spin" /> Capturing…
            </span>
          ) : null}
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-brand/60" />
      )}
      {hover && !box ? (
        <div
          className="pointer-events-none absolute rounded-[3px] border-2 border-brand bg-brand/[0.08] transition-[left,top,width,height] duration-75"
          style={{ left: hover.x, top: hover.y, width: hover.w, height: hover.h }}
        >
          <span className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-brand px-2 py-1 text-[0.7rem] font-semibold text-white shadow">
            Click to mark this
          </span>
        </div>
      ) : null}
      {!box ? (
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 flex justify-center px-3",
            fixed ? "top-4" : "top-3",
          )}
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-navy-deep px-4 py-2 text-[0.8rem] font-semibold text-white shadow-lg">
            <Crop className="size-4" /> {hint}
            <span className="hidden text-white/60 sm:inline">· Esc to cancel</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}

const MARKABLE =
  "img,picture,video,svg,h1,h2,h3,h4,h5,h6,p,li,a,button,blockquote,figure,table,form,label,dt,dd,td,th,input,textarea,select";

/**
 * The box (viewport pixels, padded a little) of the meaningful element under
 * a point on the live page, skipping review tools. Null when nothing fits.
 */
function elementBoxAt(clientX: number, clientY: number): Box | null {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const tooBig = (rect: DOMRect) => rect.width * rect.height > width * height * 0.6;
  for (const element of document.elementsFromPoint(clientX, clientY)) {
    if (element.closest("[data-review-skip]")) continue;
    let target: Element | null = element.closest(MARKABLE);
    if (target && tooBig(target.getBoundingClientRect())) target = null;
    if (!target) {
      // The smallest sensibly sized block around the point.
      let node: Element | null = element;
      while (node && node !== document.body && node !== document.documentElement) {
        const rect = node.getBoundingClientRect();
        if (rect.width >= 24 && rect.height >= 16 && !tooBig(rect)) {
          target = node;
          break;
        }
        node = node.parentElement;
      }
    }
    if (!target) return null;
    const rect = target.getBoundingClientRect();
    const pad = 4;
    const x = Math.max(0, rect.left - pad);
    const y = Math.max(0, rect.top - pad);
    const w = Math.min(width, rect.right + pad) - x;
    const h = Math.min(height, rect.bottom + pad) - y;
    return w >= 10 && h >= 10 ? { x, y, w, h } : null;
  }
  return null;
}

/* ------------------------------------------- Preview layer (dashboard) -- */

/**
 * Sits over the scaled preview iframe while marking. Drag to draw a box; the
 * wheel still scrolls the page underneath. `scale` is the preview's zoom.
 */
export function MarkupLayer({
  frame,
  scale,
  device,
  path,
  onDone,
}: {
  frame: HTMLIFrameElement | null;
  scale: number;
  device: string;
  path: string;
  /** Called when the reviewer cancels or the edit has been sent. */
  onDone: (sent: boolean) => void;
}) {
  const { addMarkup, decide, decisions, reviewer } = useReview();
  const [capture, setCapture] = useState<Capture | null>(null);
  const [busy, setBusy] = useState(false);

  const finish = async (drawn: Box) => {
    const win = frame?.contentWindow;
    if (!win) return;
    // From preview pixels to the page's own pixels.
    const area = { x: drawn.x / scale, y: drawn.y / scale, w: drawn.w / scale, h: drawn.h / scale };
    const spot: ReviewSpot = {
      device,
      width: Math.round(win.innerWidth),
      x: Math.round(win.scrollX + area.x),
      y: Math.round(win.scrollY + area.y),
      w: Math.round(area.w),
      h: Math.round(area.h),
    };
    setBusy(true);
    const context = collectEditContext(win, area);
    const blob = await captureArea(win, area);
    setBusy(false);
    setCapture({ blob, image: blob ? URL.createObjectURL(blob) : null, spot, context });
  };

  return (
    <>
      <DrawSurface
        busy={busy}
        locked={Boolean(capture)}
        hint="Drag a box around anything you’d change, remove or add to"
        onDrawn={(box) => void finish(box)}
        onCancel={() => onDone(false)}
        onWheel={(delta) => frame?.contentWindow?.scrollBy(0, delta / scale)}
      />
      {capture ? (
        <EditComposer
          capture={capture}
          needName={!reviewer}
          onSubmit={async ({ kind, body, name }) => {
            const item = await addMarkup(
              {
                path,
                kind,
                body,
                spot: capture.spot,
                shot: capture.blob,
                context: capture.context,
              },
              name,
            );
            if (!item) return false;
            if (kind !== "question" && decisions.pages[path]?.status !== "changes")
              decide([{ type: "page", key: path, status: "changes" }]);
            return true;
          }}
          onClose={(sent) => {
            setCapture(null);
            if (sent) onDone(true);
          }}
        />
      ) : null}
    </>
  );
}

/* ----------------------------------------------------------- Composer -- */

export type Capture = {
  image: string | null;
  blob: Blob | null;
  spot: ReviewSpot;
  /** What's under the box (section, heading, text…), read from the page. */
  context: ReturnType<typeof collectEditContext> | null;
};

/** The screenshot, the kind of edit and the note. Shared by both places. */
export function EditComposer({
  capture,
  needName,
  initialKind = "change",
  onSubmit,
  onClose,
}: {
  capture: Capture;
  needName: boolean;
  initialKind?: FeedbackKind;
  /** Resolves true once saved. */
  onSubmit: (input: {
    kind: FeedbackKind;
    body: string;
    name: string | undefined;
  }) => Promise<boolean>;
  onClose: (sent: boolean) => void;
}) {
  const [kind, setKind] = useState<FeedbackKind>(initialKind);
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const info = feedbackKind(kind);
  useEffect(() => {
    field.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(
    () => () => {
      if (capture.image) URL.revokeObjectURL(capture.image);
    },
    [capture],
  );

  // "Remove this" can go without a note.
  const note = body.trim() || (kind === "remove" ? "Please remove this." : "");
  const ready = Boolean(note) && (!needName || name.trim()) && !saving;
  const save = async () => {
    if (!ready) return;
    setSaving(true);
    setFailed(false);
    const ok = await onSubmit({
      kind,
      body: note,
      name: needName ? name.trim().slice(0, LIMITS.name) : undefined,
    });
    setSaving(false);
    if (ok) onClose(true);
    else setFailed(true);
  };

  return (
    <div
      data-review-skip
      className="fixed inset-0 z-[96] flex items-end justify-center bg-navy-deep/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="markup-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={() => onClose(false)}
        aria-label="Cancel"
      />
      <div className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white font-sans text-slate-900 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-3.5">
          <h2 id="markup-title" className="text-base font-semibold text-slate-900">
            Suggest an edit
          </h2>
          <button
            type="button"
            onClick={() => onClose(false)}
            className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Cancel"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            {capture.image ? (
              <img
                src={capture.image}
                alt="The area you marked"
                className="mx-auto max-h-[32vh] w-auto object-contain"
              />
            ) : (
              <p className="px-4 py-6 text-center text-sm text-slate-500">
                We couldn’t capture a picture in this browser, but we’ve saved exactly where you
                marked. Describe what you saw below.
              </p>
            )}
          </div>
          <KindPicker value={kind} onChange={setKind} />
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">{info.prompt}</span>
            <textarea
              ref={field}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void save();
              }}
              rows={3}
              maxLength={LIMITS.body}
              placeholder={info.placeholder}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
          </label>
          {needName ? (
            <label className="block">
              <span className="text-sm font-semibold text-slate-800">Your name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={LIMITS.name}
                autoComplete="name"
                placeholder="So Cardinal Consulting knows who to follow up with"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
            </label>
          ) : null}
          {failed ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
              That didn’t send. Check your connection and try again.
            </p>
          ) : null}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Sent to Cardinal Consulting, your web developer. ⌘/Ctrl + Enter
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onClose(false)}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!ready}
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
