/**
 * "Swap images" in review mode on the live site: every photo on the page
 * gets an outline; click one you don't like and pick what should show
 * instead (the best matches come first, or upload your own). The change is
 * saved to the website's image swaps (the same ones /admin › Images
 * manages), goes live for every visitor within seconds, and is recorded
 * under the reviewer's name in /admin › Images and Launch readiness, where
 * the RAS team can undo it.
 */
import { Check, ImagePlus, Loader2, RotateCcw, Search, Sparkles, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  useAdminImages,
  useImageActions,
  useUploadPhotos,
  type ReplaceInput,
} from "@/components/admin/images-data";
import { srcSetFor } from "@/data/image-catalog";
import { photoPool, suggestReplacements } from "@/lib/images/match";
import {
  EMPTY_SET,
  EMPTY_USAGE,
  actionFor,
  imageName,
  kindOf,
  resolveImage,
} from "@/lib/images/model";
import { cn } from "@/lib/utils";

type Target = { key: string; src: string; x: number; y: number; w: number; h: number };
type Notice = { text: string; undo?: () => void; error?: boolean };

/** The swappable images on screen, in page coordinates. */
function findTargets(): Target[] {
  const seen = new Map<string, number>();
  const targets: Target[] = [];
  for (const image of document.querySelectorAll<HTMLImageElement>("img[data-img]")) {
    if (image.closest("[data-review-skip]")) continue;
    const src = image.getAttribute("data-img") ?? "";
    if (actionFor(kindOf(src)) === "locked") continue;
    const rect = image.getBoundingClientRect();
    if (rect.width < 48 || rect.height < 36) continue;
    const style = getComputedStyle(image);
    if (style.visibility === "hidden" || style.display === "none") continue;
    const count = (seen.get(src) ?? 0) + 1;
    seen.set(src, count);
    targets.push({
      key: `${src}#${count}`,
      src,
      x: rect.left + window.scrollX,
      y: rect.top + window.scrollY,
      w: rect.width,
      h: rect.height,
    });
  }
  return targets;
}

export function ImageSwapLayer({
  name,
  askName,
}: {
  name: string;
  /** Runs `then` with the reviewer's name, asking for it first if needed. */
  askName: (label: string, then: (reviewer: string) => void) => void;
}) {
  const [targets, setTargets] = useState<Target[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const measure = useCallback(() => setTargets(findTargets()), []);
  useEffect(() => {
    measure();
    // Images load, carousels move and layouts shift: keep the outlines in place.
    const timer = window.setInterval(measure, 900);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);
  useEffect(() => {
    if (!notice || notice.undo) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!notice?.undo) return;
    const timer = setTimeout(() => setNotice(null), 9000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <>
      {createPortal(
        <div
          data-review-skip
          className="pointer-events-none absolute left-0 top-0 z-[70] w-full font-sans"
        >
          {targets.map((target) => (
            <button
              key={target.key}
              type="button"
              onClick={() => setOpen(target.src)}
              className="group pointer-events-auto absolute rounded-[4px] outline outline-2 outline-offset-[-2px] outline-white/80 [box-shadow:inset_0_0_0_3px_rgb(51_74_118/0.65)] transition-[background-color,box-shadow] duration-150 hover:bg-navy-deep/25 hover:[box-shadow:inset_0_0_0_4px_rgb(63_92_158)] focus-visible:bg-navy-deep/25"
              style={{ left: target.x, top: target.y, width: target.w, height: target.h }}
              aria-label={`Swap photo: ${imageName(target.src)}`}
            >
              <span className="absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[0.78rem] font-semibold text-navy-deep opacity-90 shadow-lg transition-[opacity,transform] group-hover:scale-105 group-hover:opacity-100">
                <ImagePlus className="size-3.5" aria-hidden="true" />
                {kindOf(target.src) === "logo" ? "Hide logo" : "Swap photo"}
              </span>
            </button>
          ))}
        </div>,
        document.body,
      )}

      {notice ? (
        <div
          data-review-skip
          role="status"
          className={cn(
            "fixed left-1/2 top-[calc(var(--header-h,6rem)+0.75rem)] z-[95] flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 font-sans text-sm font-semibold text-white shadow-lg animate-in fade-in slide-in-from-top-2",
            notice.error ? "bg-rose-600" : "bg-emerald-600",
          )}
        >
          {notice.error ? null : <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
          {notice.text}
          {notice.undo ? (
            <button
              type="button"
              onClick={() => {
                notice.undo?.();
                setNotice(null);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[0.78rem] hover:bg-white/30"
            >
              <Undo2 className="size-3.5" aria-hidden="true" /> Undo
            </button>
          ) : null}
        </div>
      ) : null}

      {open ? (
        <SwapSheet
          key={open}
          src={open}
          name={name}
          askName={askName}
          onNotice={setNotice}
          onClose={() => {
            setOpen(null);
            setTimeout(measure, 300);
          }}
        />
      ) : null}
    </>
  );
}

function Thumb({ src, className }: { src: string; className?: string }) {
  const srcSet = srcSetFor(src);
  return (
    <span className={cn("relative block overflow-hidden bg-slate-100", className)}>
      <img
        src={src}
        {...(srcSet ? { srcSet, sizes: "220px" } : {})}
        alt=""
        loading="lazy"
        className={cn(
          "absolute inset-0 size-full",
          kindOf(src) === "logo" ? "object-contain p-4" : "object-cover",
        )}
      />
    </span>
  );
}

function SwapSheet({
  src,
  name,
  askName,
  onNotice,
  onClose,
}: {
  src: string;
  name: string;
  askName: (label: string, then: (reviewer: string) => void) => void;
  onNotice: (notice: Notice) => void;
  onClose: () => void;
}) {
  const { data, isLoading } = useAdminImages();
  const actions = useImageActions(name, "review");
  const upload = useUploadPhotos();
  const set = data?.set ?? EMPTY_SET;
  const usage = data?.usage ?? EMPTY_USAGE;
  const uploads = useMemo(() => data?.uploads ?? [], [data?.uploads]);
  const override = set.overrides[src];
  const shown = resolveImage(set.overrides, src).src ?? src;
  const isLogo = kindOf(src) === "logo";
  const pages = new Set((usage.uses[src] ?? []).map((use) => use.page));

  const suggestions = useMemo(() => {
    if (isLogo || !data) return [];
    const pool = photoPool(set, uploads);
    const { [src]: _own, ...others } = set.overrides;
    return suggestReplacements(src, {
      alt: pool.alt,
      library: pool.library,
      usage: usage.uses,
      overrides: others,
      limit: 200,
    }).filter((suggestion) => suggestion.src !== shown);
  }, [isLogo, data, set, uploads, src, usage.uses, shown]);

  const [pick, setPick] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [query, setQuery] = useState("");
  const [uploaded, setUploaded] = useState<{ src: string; alt: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const chosen = pick ?? suggestions[0]?.src ?? null;
  const busy = actions.replace.isPending || actions.restore.isPending || upload.isPending;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const list = (more ? suggestions : suggestions.slice(0, 8)).filter((suggestion) =>
    terms.every((term) => imageName(suggestion.src).toLowerCase().includes(term)),
  );
  const selected = suggestions.find((suggestion) => suggestion.src === chosen);
  const where = pages.has("*")
    ? "every page"
    : pages.size
      ? `${pages.size} ${pages.size === 1 ? "page" : "pages"}`
      : "this page";

  const undoTo = (reviewer: string) => () => {
    const back = (message: string) => onNotice({ text: message });
    if (override)
      actions.replace.mutate(
        {
          src,
          replacement: override.replacement,
          mode: override.mode,
          alt: override.alt,
          reason: override.reason,
          actor: reviewer,
        },
        { onSuccess: () => back("Undone") },
      );
    else actions.restore.mutate({ src, actor: reviewer }, { onSuccess: () => back("Undone") });
  };

  const apply = (input: Omit<ReplaceInput, "src" | "actor">, label: string) =>
    askName(label, (reviewer) =>
      actions.replace.mutate(
        { src, ...input, reason: "Swapped in the client review", actor: reviewer },
        {
          onSuccess: () => {
            onNotice({
              text: input.replacement === null ? "Logo hidden" : `Swapped on ${where}`,
              undo: undoTo(reviewer),
            });
            onClose();
          },
          onError: (error) => onNotice({ text: error.message, error: true }),
        },
      ),
    );

  const restore = () =>
    askName("Put the original back", (reviewer) =>
      actions.restore.mutate(
        { src, actor: reviewer },
        {
          onSuccess: () => {
            onNotice({ text: "Original photo is back" });
            onClose();
          },
          onError: (error) => onNotice({ text: error.message, error: true }),
        },
      ),
    );

  const onFile = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    upload.mutate(
      { files: [file] },
      {
        onSuccess: ({ saved }) => {
          if (saved[0]) setUploaded({ src: saved[0].src, alt: "" });
          else
            onNotice({
              text: "That file couldn’t be used. Try a JPG or iPhone photo.",
              error: true,
            });
        },
        onError: () => onNotice({ text: "Couldn’t upload. Try again.", error: true }),
      },
    );
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div
      data-review-skip
      className="fixed inset-0 z-[94] font-sans"
      role="dialog"
      aria-modal="true"
      aria-label="Swap this photo"
    >
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-navy-deep/40 backdrop-blur-[2px] animate-in fade-in"
      />
      <div
        ref={panel}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col overflow-hidden rounded-t-2xl bg-white text-slate-800 shadow-2xl outline-none animate-in slide-in-from-bottom-6 duration-300 sm:inset-y-3 sm:left-auto sm:right-3 sm:max-h-none sm:w-[440px] sm:rounded-2xl sm:slide-in-from-right-6"
      >
        <header className="flex items-start gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5">
          <Thumb
            src={shown}
            className="aspect-[4/3] w-20 shrink-0 rounded-lg ring-1 ring-slate-200"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[1rem] font-semibold leading-tight text-navy-deep">
              {isLogo ? "Hide this logo?" : "Swap this photo"}
            </p>
            <p className="mt-0.5 text-[0.8rem] text-slate-500">
              {isLogo
                ? "It comes off the logo row everywhere it appears."
                : `Shown on ${where}. Pick what should show instead.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {isLoading && !data ? (
            <p className="flex items-center gap-2 py-10 text-sm text-slate-500">
              <Loader2 className="size-4 animate-spin" /> Finding the best matches…
            </p>
          ) : isLogo ? (
            <p className="text-sm text-slate-600">
              You can bring it back any time from this same spot, and the RAS team can restore it
              too.
            </p>
          ) : uploaded ? (
            <div className="space-y-3">
              <Thumb
                src={uploaded.src}
                className="aspect-[4/3] w-full rounded-xl ring-1 ring-slate-200"
              />
              <label className="block">
                <span className="mb-1.5 block text-[0.84rem] font-medium text-slate-700">
                  What does the photo show? <span className="text-rose-600">*</span>
                </span>
                <input
                  value={uploaded.alt}
                  onChange={(event) => setUploaded({ ...uploaded, alt: event.target.value })}
                  maxLength={240}
                  placeholder="e.g. RAS crew setting a pump with a crane"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-[16px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-sm"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  Read aloud to visitors who use screen readers.
                </span>
              </label>
              <button
                type="button"
                onClick={() => setUploaded(null)}
                className="text-[0.82rem] font-medium text-brand hover:underline"
              >
                Choose from the photo library instead
              </button>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[0.84rem] font-semibold text-navy-deep">
                  <Sparkles className="size-4 text-brand" aria-hidden="true" />
                  {more ? "All photos" : "Best matches"}
                </p>
                <button
                  type="button"
                  onClick={() => setMore((value) => !value)}
                  className="text-[0.8rem] font-medium text-brand hover:underline"
                >
                  {more ? "Best matches only" : `See all ${suggestions.length}`}
                </button>
              </div>
              {more ? (
                <label className="relative mb-3 block">
                  <span className="sr-only">Search photos</span>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search: crane, pump, crew…"
                    className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-[16px] outline-none focus:border-brand sm:text-sm"
                  />
                </label>
              ) : null}
              <ul className="grid grid-cols-2 gap-2.5">
                {list.map((suggestion, index) => (
                  <li key={suggestion.src}>
                    <button
                      type="button"
                      onClick={() => setPick(suggestion.src)}
                      aria-pressed={chosen === suggestion.src}
                      className={cn(
                        "relative block w-full overflow-hidden rounded-xl text-left ring-1 transition-shadow",
                        chosen === suggestion.src
                          ? "ring-[3px] ring-brand shadow-lg"
                          : "ring-slate-200 hover:ring-slate-300",
                      )}
                    >
                      <Thumb src={suggestion.src} className="aspect-[4/3]" />
                      {index === 0 && !more ? (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[0.66rem] font-bold text-brand shadow-sm">
                          Best match
                        </span>
                      ) : null}
                      {chosen === suggestion.src ? (
                        <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-brand text-white shadow">
                          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                        </span>
                      ) : null}
                      <span className="flex items-center justify-between gap-2 px-2 py-1.5">
                        <span className="truncate text-[0.74rem] font-medium text-slate-700">
                          {imageName(suggestion.src)}
                        </span>
                        <span className="shrink-0 text-[0.7rem] font-semibold tabular-nums text-brand">
                          {suggestion.match}%
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {selected ? (
                <ul className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-[0.78rem] text-slate-600">
                  {selected.reasons.slice(0, 3).map((reason) => (
                    <li key={reason} className="flex gap-2">
                      <Check
                        className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      {reason}
                    </li>
                  ))}
                  {selected.caution ? (
                    <li className="text-amber-800">• {selected.caution}</li>
                  ) : null}
                </ul>
              ) : null}
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.heic,.heif"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => onFile(event.target.files)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={upload.isPending}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-3 text-[0.84rem] font-medium text-slate-700 hover:border-brand hover:bg-brand/5"
              >
                {upload.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="size-4" aria-hidden="true" />
                )}
                {upload.isPending ? "Uploading…" : "Upload your own photo"}
              </button>
            </>
          )}
        </div>

        <footer className="space-y-2 border-t border-slate-200 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
          <p className="text-[0.72rem] text-slate-500">
            Goes live for every visitor right away. Cardinal Consulting sees every swap and can undo
            it.
          </p>
          <div className="flex gap-2">
            {override ? (
              <button
                type="button"
                onClick={restore}
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="size-4" aria-hidden="true" /> Original
              </button>
            ) : null}
            <button
              type="button"
              disabled={
                busy || (isLogo ? Boolean(override) : uploaded ? !uploaded.alt.trim() : !chosen)
              }
              onClick={() =>
                isLogo
                  ? apply({ replacement: null, mode: "manual" }, "Hide logo")
                  : uploaded
                    ? apply(
                        { replacement: uploaded.src, mode: "upload", alt: uploaded.alt.trim() },
                        "Use your photo",
                      )
                    : chosen &&
                      apply(
                        {
                          replacement: chosen,
                          mode: chosen === suggestions[0]?.src ? "auto" : "manual",
                        },
                        "Swap photo",
                      )
              }
              className="inline-flex flex-[2] items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2.5 text-sm font-semibold text-white shadow hover:bg-brand/90 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" strokeWidth={3} aria-hidden="true" />
              )}
              {isLogo ? "Hide this logo" : uploaded ? "Use my photo" : "Use this photo"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
