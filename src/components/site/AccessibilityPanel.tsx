import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import {
  Brain,
  Contrast,
  Ear,
  Eye,
  EyeOff,
  Focus,
  Hash,
  Heading,
  Keyboard,
  Link2,
  Minus,
  Moon,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Rows3,
  ScanLine,
  Square,
  Type,
  Volume2,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ArrowRight, Plus } from "@/components/site/icons";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import {
  A11Y_PROFILES,
  TEXT_SIZES,
  defaultA11y,
  type A11yProfileId,
  type A11ySettings,
  type A11yToggle,
} from "@/lib/a11y";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { AccessSymbol, useA11ySettings } from "./AccessibilityButton";

export { AccessSymbol, AccessibilityButton, openAccessibilityPanel } from "./AccessibilityButton";

/* ------------------------------------------------------------- State -- */

const profileOn = (settings: A11ySettings, profile: (typeof A11Y_PROFILES)[number]) =>
  (Object.entries(profile.settings) as [keyof A11ySettings, unknown][]).every(
    ([key, value]) => settings[key] === value,
  );

const countActive = (settings: A11ySettings) =>
  (Object.keys(defaultA11y) as (keyof A11ySettings)[]).filter(
    (key) => settings[key] !== defaultA11y[key],
  ).length;

/* ------------------------------------------------------------ Speech -- */

const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

type SpeechStatus = { speaking: boolean; index: number; total: number };

/**
 * Splits text into sentence-sized pieces. Chrome quietly stops long
 * utterances after roughly 15 seconds, so nothing sent to it is long.
 */
function chunkText(text: string, max = 220): string[] {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if ((current + sentence).length > max && current) {
      chunks.push(current.trim());
      current = "";
    }
    if (sentence.length > max) {
      // A run-on sentence: break it at word boundaries.
      for (const word of sentence.split(" ")) {
        if ((current + word).length > max && current) {
          chunks.push(current.trim());
          current = "";
        }
        current += `${word} `;
      }
    } else current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/** Reads text aloud with the browser's built-in voices (no data leaves the device). */
function useSpeech() {
  const [status, setStatus] = useState<SpeechStatus>({ speaking: false, index: 0, total: 0 });
  const marked = useRef<HTMLElement | null>(null);
  const run = useRef(0);
  // Chrome can garbage-collect an utterance mid-queue (its "end" event then
  // never fires and reading silently stops), so keep a live reference.
  const live = useRef<SpeechSynthesisUtterance | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const unmark = () => {
    marked.current?.classList.remove("a11y-speaking");
    marked.current = null;
  };

  const stop = useCallback(() => {
    run.current += 1;
    window.clearTimeout(timer.current);
    live.current = null;
    if (speechSupported()) window.speechSynthesis.cancel();
    unmark();
    setStatus({ speaking: false, index: 0, total: 0 });
  }, []);

  /** Speaks a queue of blocks, highlighting each in turn. */
  const speak = useCallback(
    (queue: { element?: HTMLElement; text: string }[]) => {
      if (!speechSupported() || !queue.length) return;
      const synth = window.speechSynthesis;
      const busy = synth.speaking || synth.pending;
      stop();
      const id = run.current;
      const lang = document.documentElement.lang || "en-US";
      const voice =
        synth.getVoices().find((item) => item.lang === lang && item.localService) ??
        synth.getVoices().find((item) => item.lang.startsWith("en") && item.default) ??
        null;

      // Speak one block, piece by piece, then move to the next block.
      const say = (index: number, pieces: string[], piece: number) => {
        if (id !== run.current) return;
        const text = pieces[piece];
        if (text === undefined) {
          next(index + 1);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        if (voice) utterance.voice = voice;
        utterance.rate = 1;
        utterance.onend = () => say(index, pieces, piece + 1);
        utterance.onerror = (event) => {
          // "interrupted"/"canceled" mean the visitor stopped it — don't continue.
          if (event.error === "interrupted" || event.error === "canceled") return;
          say(index, pieces, piece + 1);
        };
        live.current = utterance;
        synth.resume();
        synth.speak(utterance);
      };

      const next = (index: number) => {
        if (id !== run.current) return;
        const item = queue[index];
        unmark();
        if (!item) {
          live.current = null;
          setStatus({ speaking: false, index: 0, total: 0 });
          return;
        }
        if (item.element) {
          item.element.classList.add("a11y-speaking");
          marked.current = item.element;
          item.element.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
        setStatus({ speaking: true, index: index + 1, total: queue.length });
        say(index, chunkText(item.text), 0);
      };

      // Chrome drops speech queued in the same tick as a cancel.
      timer.current = window.setTimeout(() => next(0), busy ? 120 : 0);
    },
    [stop],
  );

  useEffect(() => stop, [stop]);
  return { status, speak, stop };
}

const READABLE = "p, h1, h2, h3, h4, h5, li, dt, dd, blockquote, figcaption, td, th, label";

/** Visible, readable blocks of the main content, in reading order. */
function pageQueue() {
  const main = document.querySelector("main");
  if (!main) return [];
  return Array.from(main.querySelectorAll<HTMLElement>("h1, h2, h3, p, li"))
    .filter(
      (element) =>
        element.offsetParent !== null &&
        // Skip decorative content — but not the page itself, which an open
        // dialog temporarily marks aria-hidden (with data-aria-hidden).
        !element.closest("[aria-hidden='true']:not([data-aria-hidden])") &&
        // Breadcrumbs and "on this page" menus are navigation, not content.
        !element.closest("nav"),
    )
    .filter((element) => !element.querySelector("p, li, h1, h2, h3"))
    .map((element) => ({ element, text: (element.innerText || "").trim() }))
    .filter((item) => item.text.length > 1);
}

/* ------------------------------------------------------------- Panel -- */

type TabId = "profiles" | "display" | "reading" | "navigation";
const TABS: { id: TabId; label: string }[] = [
  { id: "profiles", label: "Profiles" },
  { id: "display", label: "Display" },
  { id: "reading", label: "Reading" },
  { id: "navigation", label: "Navigation" },
];

const PROFILE_ICONS: Record<A11yProfileId, LucideIcon> = {
  "low-vision": Eye,
  blind: Ear,
  dyslexia: Type,
  seizure: Zap,
  adhd: Focus,
  cognitive: Brain,
  keyboard: Keyboard,
};

type ToggleRow = { key: A11yToggle; label: string; hint: string; icon: LucideIcon };

const DISPLAY: ToggleRow[] = [
  { key: "contrast", label: "High contrast", hint: "Stronger text and edges", icon: Contrast },
  { key: "darkContrast", label: "Dark contrast", hint: "Light text on a dark page", icon: Moon },
  { key: "grayscale", label: "Grayscale", hint: "Removes color and saturation", icon: Eye },
  { key: "hideImages", label: "Hide images", hint: "Text-only reading", icon: EyeOff },
];
const READING: ToggleRow[] = [
  {
    key: "readableFont",
    label: "Readable font",
    hint: "Atkinson Hyperlegible typeface",
    icon: Type,
  },
  { key: "spacing", label: "Text spacing", hint: "Roomier lines, words and letters", icon: Rows3 },
  { key: "highlightLinks", label: "Highlight links", hint: "Underlines every link", icon: Link2 },
  {
    key: "highlightHeadings",
    label: "Highlight headings",
    hint: "Outlines the headings on each page",
    icon: Heading,
  },
  {
    key: "readingGuide",
    label: "Reading mask",
    hint: "Dims everything but the line you’re on",
    icon: ScanLine,
  },
];
const NAVIGATION: ToggleRow[] = [
  {
    key: "stopMotion",
    label: "Stop animations",
    hint: "Pauses motion and the hero video",
    icon: Pause,
  },
  {
    key: "bigCursor",
    label: "Large cursor",
    hint: "A bigger, easier-to-track pointer",
    icon: MousePointer2,
  },
  {
    key: "focusRing",
    label: "Focus outline",
    hint: "A strong outline for keyboard users",
    icon: Keyboard,
  },
];

const SHORTCUTS: [string[], string][] = [
  [["Alt", "A"], "Open or close this panel"],
  [["Tab"], "Move to the next link or control"],
  [["Shift", "Tab"], "Move back"],
  [["Enter"], "Follow a link or press a button"],
  [["Esc"], "Close menus and dialogs"],
  [["/"], "Search this website"],
];

/**
 * The accessibility panel: one-tap profiles plus display, reading and
 * navigation adjustments, read-aloud and a page outline — saved on this
 * device. Opens from the header icon, the footer, or Alt + A anywhere.
 */
export function AccessibilityPanel({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => {
    if (open) trackEvent("accessibility");
  }, [open]);
  const [tab, setTab] = useState<TabId>("profiles");
  const [settings, update] = useA11ySettings();
  const [outline, setOutline] = useState<{ element: HTMLElement; text: string; level: number }[]>(
    [],
  );
  const returnFocus = useRef<HTMLElement | null>(null);
  const { status, speak, stop } = useSpeech();
  const active = countActive(settings);

  const show = useCallback((value: boolean) => {
    if (value) returnFocus.current = document.activeElement as HTMLElement | null;
    setOpen(value);
  }, []);

  useEffect(() => {
    const openPanel = () => show(true);
    window.addEventListener("ras-a11y-open", openPanel);
    return () => window.removeEventListener("ras-a11y-open", openPanel);
  }, [show]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.altKey && !event.metaKey && !event.ctrlKey && event.code === "KeyA") {
        event.preventDefault();
        setOpen((value) => {
          if (!value) returnFocus.current = document.activeElement as HTMLElement | null;
          return !value;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Build the page outline each time the panel opens.
  useEffect(() => {
    if (!open) return;
    setOutline(
      Array.from(document.querySelectorAll<HTMLElement>("main h1, main h2"))
        .filter((element) => element.offsetParent !== null)
        .map((element) => ({
          element,
          text: (element.innerText || "").replace(/\s+/g, " ").trim(),
          level: element.tagName === "H1" ? 1 : 2,
        }))
        .filter((item) => item.text),
    );
  }, [open]);

  // Click to listen: read whichever block of text the visitor clicks.
  useEffect(() => {
    if (!settings.readAloud) {
      stop();
      return;
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.closest(".a11y-panel, [data-a11y-ignore]")) return;
      const block =
        target.closest<HTMLElement>(READABLE) ?? target.closest<HTMLElement>("a, button");
      if (!block || !block.closest("main, footer, header")) return;
      const text = (block.getAttribute("aria-label") || block.innerText || "").trim();
      if (text) speak([{ element: block, text: text.slice(0, 1500) }]);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [settings.readAloud, speak, stop]);

  const set = (patch: Partial<A11ySettings>) => update({ ...settings, ...patch });
  const size = TEXT_SIZES[settings.textSize] ?? 100;

  const toggleProfile = (profile: (typeof A11Y_PROFILES)[number]) => {
    if (profileOn(settings, profile)) {
      const cleared = Object.fromEntries(
        Object.keys(profile.settings).map((key) => [key, defaultA11y[key as keyof A11ySettings]]),
      );
      set(cleared);
    } else set(profile.settings);
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TABS[(index + step + TABS.length) % TABS.length];
    if (!next) return;
    setTab(next.id);
    document.getElementById(`a11y-tab-${next.id}`)?.focus();
  };

  const jumpTo = (element: HTMLElement) => {
    setOpen(false);
    window.setTimeout(() => {
      if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
      element.scrollIntoView({ block: "start", behavior: "smooth" });
      element.focus({ preventScroll: true });
    }, 220);
  };

  const supported = speechSupported();

  return (
    <Dialog.Root open={open} onOpenChange={show}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-navy-deep/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:fade-out" />
        <Dialog.Content
          className="a11y-panel fixed inset-y-0 right-0 z-[91] flex w-full flex-col bg-white shadow-[-24px_0_60px_-20px_rgb(9_15_32/0.45)] outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:duration-300 sm:max-w-[30rem]"
          aria-describedby="a11y-desc"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus.current?.focus();
          }}
        >
          {/* Header */}
          <header className="shrink-0 border-b border-border px-5 pb-4 pt-5 sm:px-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <AccessSymbol className="mt-0.5 size-8 shrink-0 text-brand" />
                <div>
                  <Dialog.Title className="text-[1.35rem] font-semibold leading-tight text-brand-ink">
                    Accessibility
                  </Dialog.Title>
                  <Dialog.Description
                    id="a11y-desc"
                    className="mt-0.5 text-[1rem] leading-snug text-muted-foreground"
                  >
                    Adjust this website to how you see, read and move.
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close
                className="grid size-10 shrink-0 place-items-center rounded-full border border-border text-brand-ink transition-colors hover:border-brand hover:text-brand"
                aria-label="Close accessibility options"
              >
                <X className="size-5" aria-hidden="true" />
              </Dialog.Close>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-tint px-3.5 py-2">
              <p
                className="flex items-center gap-2 text-[0.95rem] font-medium text-brand-ink"
                aria-live="polite"
              >
                <span
                  className={cn("size-2 rounded-full", active ? "bg-emerald-500" : "bg-slate-300")}
                  aria-hidden="true"
                />
                {active ? `${active} adjustment${active === 1 ? "" : "s"} on` : "Default settings"}
              </p>
              <button
                type="button"
                onClick={() => {
                  stop();
                  update(defaultA11y);
                }}
                disabled={!active}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-[0.95rem] font-semibold text-brand transition-colors hover:bg-mist-soft disabled:pointer-events-none disabled:opacity-40"
              >
                <RotateCcw className="size-4" aria-hidden="true" /> Reset all
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Accessibility settings"
              className="mt-4 grid grid-cols-4 gap-1 rounded-lg bg-tint p-1"
            >
              {TABS.map((item, index) => {
                const selected = tab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`a11y-tab-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="a11y-tabpanel"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setTab(item.id)}
                    onKeyDown={(event) => onTabKey(event, index)}
                    className={cn(
                      "min-h-10 rounded-md px-1 text-[0.92rem] font-semibold transition-colors",
                      selected
                        ? "bg-white text-brand shadow-[0_1px_3px_rgb(15_25_55/0.18)]"
                        : "text-muted-foreground hover:text-brand-ink",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Body */}
          <div
            id="a11y-tabpanel"
            role="tabpanel"
            aria-labelledby={`a11y-tab-${tab}`}
            className="flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-5 sm:px-6"
          >
            {tab === "profiles" ? (
              <Section
                title="One-tap profiles"
                hint="Each turns on a set of adjustments. Combine them freely."
              >
                <ul className="grid gap-2.5">
                  {A11Y_PROFILES.map((profile) => {
                    const on = profileOn(settings, profile);
                    return (
                      <li key={profile.id}>
                        <SwitchCard
                          icon={PROFILE_ICONS[profile.id]}
                          label={profile.label}
                          hint={profile.description}
                          on={on}
                          onToggle={() => toggleProfile(profile)}
                        />
                      </li>
                    );
                  })}
                </ul>
              </Section>
            ) : null}

            {tab === "display" ? (
              <>
                <Section title="Text size">
                  <div className="flex items-center gap-3 rounded-xl border border-border p-4">
                    <StepButton
                      label="Decrease text size"
                      disabled={settings.textSize === 0}
                      onClick={() => set({ textSize: Math.max(0, settings.textSize - 1) })}
                    >
                      <Minus className="size-4" aria-hidden="true" />
                    </StepButton>
                    <div className="flex-1 text-center">
                      <p
                        className="text-[1.6rem] font-semibold leading-none tabular-nums text-brand-ink"
                        aria-live="polite"
                      >
                        {size}%
                      </p>
                      <div className="mt-2.5 flex gap-1" aria-hidden="true">
                        {TEXT_SIZES.map((step, index) => (
                          <button
                            key={step}
                            type="button"
                            tabIndex={-1}
                            onClick={() => set({ textSize: index })}
                            className={cn(
                              "h-1.5 flex-1 rounded-full transition-colors",
                              index <= settings.textSize
                                ? "bg-brand"
                                : "bg-border hover:bg-brand/40",
                            )}
                          />
                        ))}
                      </div>
                    </div>
                    <StepButton
                      label="Increase text size"
                      disabled={settings.textSize === TEXT_SIZES.length - 1}
                      onClick={() =>
                        set({ textSize: Math.min(TEXT_SIZES.length - 1, settings.textSize + 1) })
                      }
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </StepButton>
                  </div>
                </Section>
                <Section title="Color & contrast">
                  <Rows rows={DISPLAY} settings={settings} set={set} />
                </Section>
              </>
            ) : null}

            {tab === "reading" ? (
              <>
                <Section title="Listen" hint="Uses your device’s built-in voice.">
                  <div className="space-y-2.5">
                    <SwitchCard
                      icon={Volume2}
                      label="Click to listen"
                      hint={
                        supported
                          ? "Click any text on the page to hear it read aloud"
                          : "Not supported in this browser"
                      }
                      on={settings.readAloud}
                      disabled={!supported}
                      onToggle={() => set({ readAloud: !settings.readAloud })}
                    />
                    <div className="flex items-center gap-3.5 rounded-xl border border-border p-3.5">
                      <IconChip icon={status.speaking ? Square : Play} on={status.speaking} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[1.04rem] font-semibold text-brand-ink">
                          Read this page
                        </p>
                        <p className="text-[0.92rem] text-muted-foreground" aria-live="polite">
                          {!supported
                            ? "Not supported in this browser"
                            : status.speaking
                              ? `Reading ${status.index} of ${status.total}`
                              : "Reads the page aloud from the top"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!supported}
                        onClick={() => {
                          if (status.speaking) {
                            stop();
                            return;
                          }
                          // Close the panel so the page is in view (and no longer
                          // inert), then read it from the top.
                          setOpen(false);
                          window.setTimeout(() => speak(pageQueue()), 320);
                        }}
                        className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-brand px-4 text-[0.95rem] font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
                      >
                        {status.speaking ? (
                          <Square className="size-3.5 fill-current" aria-hidden="true" />
                        ) : (
                          <Play className="size-3.5 fill-current" aria-hidden="true" />
                        )}
                        {status.speaking ? "Stop" : "Play"}
                      </button>
                    </div>
                  </div>
                </Section>
                <Section title="Text & reading">
                  <Rows rows={READING} settings={settings} set={set} />
                </Section>
              </>
            ) : null}

            {tab === "navigation" ? (
              <>
                <Section title="Motion & pointer">
                  <Rows rows={NAVIGATION} settings={settings} set={set} />
                </Section>
                <Section title="Jump to a section" hint="The headings on this page.">
                  {outline.length ? (
                    <ul className="overflow-hidden rounded-xl border border-border">
                      {outline.map((item, index) => (
                        <li
                          key={`${item.text}-${index}`}
                          className="border-b border-border last:border-0"
                        >
                          <button
                            type="button"
                            onClick={() => jumpTo(item.element)}
                            className={cn(
                              "group flex min-h-11 w-full items-center gap-3 px-3.5 py-2 text-left transition-colors hover:bg-mist-soft/50",
                              item.level === 2 && "pl-6",
                            )}
                          >
                            <Hash className="size-3.5 shrink-0 text-brand/50" aria-hidden="true" />
                            <span className="min-w-0 flex-1 text-[1rem] font-medium text-brand-ink group-hover:text-brand">
                              {item.text}
                            </span>
                            <ArrowRight
                              className="size-4 shrink-0 text-brand/40 group-hover:text-brand"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[0.95rem] text-muted-foreground">
                      No headings found on this page.
                    </p>
                  )}
                </Section>
                <Section title="Keyboard shortcuts">
                  <dl className="overflow-hidden rounded-xl border border-border text-[0.95rem]">
                    {SHORTCUTS.map(([keys, label]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2.5 last:border-0"
                      >
                        <dt className="text-brand-ink">{label}</dt>
                        <dd className="flex shrink-0 items-center gap-1">
                          {keys.map((key) => (
                            <kbd
                              key={key}
                              className="rounded-md border border-border bg-tint px-2 py-0.5 font-sans text-xs font-semibold text-brand-ink shadow-[0_1px_0_rgb(15_25_55/0.12)]"
                            >
                              {key}
                            </kbd>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Section>
              </>
            ) : null}
          </div>

          {/* Footer */}
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-tint px-5 py-3 sm:px-6">
            <p className="text-[0.88rem] text-muted-foreground">Saved on this device only.</p>
            <Dialog.Close asChild>
              <Link
                to="/accessibility"
                className="group inline-flex min-h-10 items-center gap-1.5 text-[1rem] font-semibold text-brand"
              >
                Accessibility statement
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Dialog.Close>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>

      {settings.readingGuide ? <ReadingGuide /> : null}
      {status.speaking && !open ? <SpeechBar status={status} onStop={stop} /> : null}
    </Dialog.Root>
  );
}

/* ------------------------------------------------------------ Pieces -- */

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="mt-7 first:mt-0">
      <h3 className="text-[0.86rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {title}
      </h3>
      {hint ? <p className="mt-0.5 text-[0.88rem] text-muted-foreground">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function IconChip({ icon: Icon, on }: { icon: LucideIcon; on: boolean }) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-lg transition-colors",
        on ? "bg-brand text-white" : "bg-mist-soft text-brand",
      )}
    >
      <Icon className="size-5" strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}

/** A full-width switch: icon, label, one-line hint and an on/off track. */
function SwitchCard({
  icon,
  label,
  hint,
  on,
  onToggle,
  disabled = false,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  on: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] disabled:opacity-50",
        on
          ? "border-brand bg-brand/[0.05] shadow-[inset_0_0_0_1px_var(--color-brand)]"
          : "border-border bg-white hover:border-brand/40",
      )}
    >
      <IconChip icon={icon} on={on} />
      <span className="min-w-0 flex-1">
        <span className="block text-[1.04rem] font-semibold leading-snug text-brand-ink">
          {label}
        </span>
        <span className="mt-0.5 block text-[0.92rem] leading-snug text-muted-foreground">
          {hint}
        </span>
      </span>
      <Switch on={on} />
    </button>
  );
}

function Rows({
  rows,
  settings,
  set,
}: {
  rows: ToggleRow[];
  settings: A11ySettings;
  set: (patch: Partial<A11ySettings>) => void;
}) {
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.key}>
          <SwitchCard
            icon={row.icon}
            label={row.label}
            hint={row.hint}
            on={Boolean(settings[row.key])}
            onToggle={() => set({ [row.key]: !settings[row.key] })}
          />
        </li>
      ))}
    </ul>
  );
}

function Switch({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
        on ? "bg-brand" : "bg-slate-300",
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          "inline-block size-5 rounded-full bg-white shadow transition-transform",
          on ? "translate-x-[1.375rem]" : "translate-x-0.5",
        )}
      />
    </span>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-white text-brand-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-35"
    >
      {children}
    </button>
  );
}

/** A floating control while the page is being read aloud. */
function SpeechBar({ status, onStop }: { status: SpeechStatus; onStop: () => void }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      data-a11y-ignore
      role="status"
      className="fixed bottom-4 left-1/2 z-[95] flex -translate-x-1/2 items-center gap-3 rounded-full bg-navy-deep py-2 pl-4 pr-2 text-white shadow-[0_18px_40px_-16px_rgb(5_10_25/0.8)]"
    >
      <Volume2 className="size-4 text-mist" aria-hidden="true" />
      <span className="whitespace-nowrap text-[0.95rem] font-medium">
        Reading aloud{status.total > 1 ? ` · ${status.index} of ${status.total}` : ""}
      </span>
      <button
        type="button"
        onClick={onStop}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[0.92rem] font-semibold text-navy-deep"
      >
        <Square className="size-3 fill-current" aria-hidden="true" /> Stop
      </button>
    </div>,
    document.body,
  );
}

/** A band that follows the pointer and dims the rest of the page. */
function ReadingGuide() {
  const [y, setY] = useState<number | null>(null);
  useEffect(() => {
    const move = (event: PointerEvent) => setY(event.clientY);
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  if (y === null || typeof document === "undefined") return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[85]" aria-hidden="true">
      <div
        className="absolute inset-x-0 top-0 bg-navy-deep/45"
        style={{ height: Math.max(y - 44, 0) }}
      />
      <div
        className="absolute inset-x-0 border-y-2 border-safety-red/80"
        style={{ top: y - 44, height: 88 }}
      />
      <div className="absolute inset-x-0 bottom-0 bg-navy-deep/45" style={{ top: y + 44 }} />
    </div>,
    document.body,
  );
}
