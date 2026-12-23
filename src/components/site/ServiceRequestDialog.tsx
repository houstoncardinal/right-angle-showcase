/**
 * "Request Service" without leaving the website.
 *
 * Every link to the Jobber client hub (header, heroes, footer, cards…) opens
 * this dialog instead of a new tab. It loads Jobber's official embedded
 * request form — the same form, submissions go straight into Jobber — and
 * keeps it mounted after the first open, so a half-filled form survives
 * closing and reopening. Cmd/Ctrl/Shift/middle-click still open the hub in a
 * new tab, and if the form can't load, the dialog offers the hub and phone.
 *
 * The modal behaviour is hand-built (not a dialog library) because the form
 * must stay mounted while closed: page locking — inert background, scroll
 * lock, focus trap — is applied only while open and fully released on close.
 */
import { Loader2, Lock, ShieldCheck, Siren, X } from "lucide-react";
import { ArrowUpRight, Phone } from "@/components/site/icons";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import {
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  OFFICE_PHONE,
  OFFICE_TEL,
  SERVICE_REQUEST_URL,
} from "@/data/site";
import { trackRequest } from "@/lib/analytics";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";
import { PrivacyNotice } from "./PrivacyNotice";
import { QuickRequestForm } from "./QuickRequestForm";

const HUB_ID = "8d2bd3bf-6d2b-4907-80a4-3cd808e2abe4";
const FORM_ID = "61272";
const CONTAINER_ID = `ras-jobber-request-${FORM_ID}`;
const FORM_URL = `https://clienthub.getjobber.com/client_hubs/${HUB_ID}/public/work_request/embedded_work_request_form?form_id=${FORM_ID}`;
const SNIPPET_SRC =
  "https://d3ey4dbjkt2f6s.cloudfront.net/assets/static_link/work_request_embed_snippet.js";
const STYLES_HREF = "https://d3ey4dbjkt2f6s.cloudfront.net/assets/external/work_request_embed.css";

type LoadState = "idle" | "loading" | "slow" | "ready" | "error";

/** Opens the request dialog from code (e.g. a button that isn't a link). */
export function openServiceRequest() {
  window.dispatchEvent(new Event("ras-request-open"));
}

const isJobberLink = (href: string) => href.includes("clienthub.getjobber.com");

export function ServiceRequestDialog({
  initialSource = null,
}: {
  /** Open on mount (the dialog was asked for before its code had loaded). */
  initialSource?: HTMLElement | true | null;
}) {
  const [open, setOpen] = useState(false);
  // Mounted (hidden) from the start so the form can be prepared before anyone clicks.
  const [mounted, setMounted] = useState(false);
  const [warm, setWarm] = useState(false);
  // Our own short form, used when Jobber's is blocked or slow (see QuickRequestForm).
  const [fallback, setFallback] = useState(false);
  useEffect(() => setMounted(true), []);
  const [state, setState] = useState<LoadState>("idle");
  const returnFocus = useRef<HTMLElement | null>(null);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const started = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);

  /*
   * Analytics for the whole journey (see trackRequest): opened (and from
   * where), Jobber's form loaded, sent, or closed without sending. Jobber's
   * form reloads its frame (and asks us to scroll to the top) when a request
   * is sent; the first frame load is the empty form itself.
   */
  const isOpen = useRef(false);
  const frameLoads = useRef(0);
  const sentThisOpen = useRef(false);
  const failedReported = useRef(false);
  const markSent = useCallback(() => {
    if (!isOpen.current || sentThisOpen.current) return;
    sentThisOpen.current = true;
    trackRequest("sent");
  }, []);

  const show = useCallback((value: boolean, source?: HTMLElement | null) => {
    if (value) {
      if (isOpen.current) return;
      window.dispatchEvent(new Event("ras-request-opened"));
      returnFocus.current = document.activeElement as HTMLElement | null;
      isOpen.current = true;
      sentThisOpen.current = false;
      trackRequest("opened", source ?? (document.activeElement as HTMLElement | null));
      // Reopened after the form already loaded: it's ready straight away.
      if (frameLoads.current > 0) trackRequest("loaded");
      setMounted(true);
    } else if (isOpen.current) {
      isOpen.current = false;
      if (!sentThisOpen.current) trackRequest("abandoned");
    }
    setOpen(value);
  }, []);

  // Asked for before this code loaded (see DeferredDialogs in Header).
  const initial = useRef(initialSource);
  useEffect(() => {
    if (initial.current) show(true, initial.current === true ? null : initial.current);
    initial.current = null;
  }, [show]);

  /*
   * Prepare Jobber's form before it's asked for, so it opens ready: as soon
   * as a visitor points at, touches or tabs to a Request Service link, and on
   * a good connection a few seconds after the page settles. The form loads
   * hidden; nothing is shown or tracked until the dialog actually opens.
   */
  useEffect(() => {
    const flag = window as unknown as { rasRequestWarm?: boolean };
    if (flag.rasRequestWarm) setWarm(true);
    const onIntent = (event: Event) => {
      const link = (event.target as HTMLElement | null)?.closest?.("a");
      if (link && isJobberLink(link.getAttribute("href") ?? "")) setWarm(true);
    };
    const onWarm = () => setWarm(true);
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    const goodNetwork =
      !connection || (!connection.saveData && !/2g/.test(connection.effectiveType ?? ""));
    const idle = goodNetwork ? window.setTimeout(() => setWarm(true), 3500) : undefined;
    document.addEventListener("pointerover", onIntent, { passive: true });
    document.addEventListener("touchstart", onIntent, { passive: true });
    document.addEventListener("focusin", onIntent);
    window.addEventListener("ras-request-warm", onWarm);
    return () => {
      window.clearTimeout(idle);
      document.removeEventListener("pointerover", onIntent);
      document.removeEventListener("touchstart", onIntent);
      document.removeEventListener("focusin", onIntent);
      window.removeEventListener("ras-request-warm", onWarm);
    };
  }, []);

  // Turn every Jobber link on the site into a trigger for this dialog.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.location.pathname.startsWith("/admin")) return;
      const link = (event.target as HTMLElement | null)?.closest("a");
      if (!link || link.hasAttribute("data-ras-direct")) return;
      if (!isJobberLink(link.getAttribute("href") ?? "")) return;
      event.preventDefault();
      show(true, link);
    };
    const onOpen = () => show(true);
    document.addEventListener("click", onClick);
    window.addEventListener("ras-request-open", onOpen);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("ras-request-open", onOpen);
    };
  }, [show]);

  // Messages from Jobber's form: scroll to the top after submitting, or close.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!/(^|\.)getjobber\.com$/.test(new URL(event.origin || "http://x").hostname)) return;
      if (event.data === "scrolltop") {
        scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
        markSent();
      } else if (event.data === "close") show(false);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [markSent, show]);

  // While open: make the rest of the page inert, lock scrolling, move focus in
  // and close on Escape. Everything is restored the moment it closes.
  useEffect(() => {
    if (!open) return;
    const portal = panel.current?.closest<HTMLElement>("[data-request-dialog]");
    const siblings = Array.from(document.body.children).filter(
      (element): element is HTMLElement =>
        element instanceof HTMLElement && element !== portal && !element.inert,
    );
    siblings.forEach((element) => {
      element.inert = true;
    });
    lockScroll("request-dialog");
    const focusTimer = window.setTimeout(() => closeButton.current?.focus(), 30);
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") show(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      siblings.forEach((element) => {
        element.inert = false;
      });
      unlockScroll("request-dialog");
      const active = document.activeElement as HTMLElement | null;
      if (active && panel.current?.contains(active)) active.blur();
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      returnFocus.current?.focus?.();
    };
  }, [open]);

  /** Keeps Tab and Shift+Tab inside the dialog. */
  const trapFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !panel.current) return;
    const focusable = Array.from(
      panel.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), iframe, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // Load Jobber's embed once: when it's warmed up or the dialog first opens.
  useEffect(() => {
    if (!(open || warm) || started.current || !host) return;
    started.current = true;
    setState("loading");

    if (!document.getElementById("jobber-embed-styles")) {
      const link = document.createElement("link");
      link.id = "jobber-embed-styles";
      link.rel = "stylesheet";
      link.href = STYLES_HREF;
      document.head.append(link);
    }

    const container = host;
    const observer = new MutationObserver(() => {
      if (container.querySelector(".jobber-flash--error")) {
        setState("error");
        if (!failedReported.current) {
          failedReported.current = true;
          trackRequest("failed");
        }
        return;
      }
      const frame = container.querySelector<HTMLIFrameElement>("iframe.jobber-work-request");
      if (frame && !frame.dataset["rasBound"]) {
        frame.dataset["rasBound"] = "true";
        frame.title = "Right Angle Solutions service request form";
        frame.addEventListener("load", () => {
          frameLoads.current += 1;
          setState("ready");
          if (frameLoads.current === 1) {
            if (isOpen.current) trackRequest("loaded");
          } else markSent();
          // Jobber sizes its frame to the form; make sure it's never collapsed while hidden.
          if (!frame.style.minHeight) frame.style.minHeight = "40rem";
        });
      }
    });
    observer.observe(container, { childList: true, subtree: true });

    const script = document.createElement("script");
    script.src = SNIPPET_SRC;
    script.async = true;
    script.setAttribute("clienthub_id", CONTAINER_ID);
    script.setAttribute("form_url", FORM_URL);
    script.onerror = () => {
      setState("error");
      if (!failedReported.current) {
        failedReported.current = true;
        trackRequest("failed");
      }
    };
    document.body.append(script);

    const slow = window.setTimeout(
      () => setState((current) => (current === "loading" ? "slow" : current)),
      6000,
    );
    return () => window.clearTimeout(slow);
  }, [open, warm, host]);

  const busy = !fallback && (state === "loading" || state === "slow" || state === "idle");

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div data-request-dialog="" className={cn(!open && "hidden")}>
      <div
        className="fixed inset-0 z-[92] bg-navy-deep/60 backdrop-blur-[3px] animate-in fade-in duration-200"
        aria-hidden="true"
        onClick={() => show(false)}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-title"
        aria-describedby="request-desc"
        onKeyDown={trapFocus}
        className="fixed inset-0 z-[93] flex flex-col overflow-hidden bg-tint outline-none animate-in fade-in zoom-in-[0.98] duration-200 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-[min(92dvh,62rem)] sm:w-[min(52rem,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:shadow-[0_40px_90px_-30px_rgb(5_10_25/0.75)]"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-border bg-white px-5 pb-4 pt-4 sm:px-7 sm:pb-5 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="flex items-center gap-2.5 font-display text-[0.78rem] font-semibold uppercase tracking-[0.22em] text-brand">
                <span className="h-0.5 w-6 bg-brand" aria-hidden="true" />
                Service request
              </p>
              <h2
                id="request-title"
                className="mt-1.5 font-display text-[1.45rem] font-semibold uppercase leading-[1.05] text-brand-ink sm:text-[1.9rem]"
              >
                Request Service
              </h2>
              <p
                id="request-desc"
                className="mt-1.5 hidden max-w-xl text-[0.92rem] leading-relaxed text-muted-foreground sm:block"
              >
                Provide your contact details and a description of the work. Your request goes
                directly to the Right Angle Solutions service team, who will follow up with next
                steps.
              </p>
            </div>
            <button
              ref={closeButton}
              type="button"
              onClick={() => show(false)}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-border text-brand-ink transition-colors hover:border-brand hover:bg-brand hover:text-white"
              aria-label="Close the request form"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-4 hidden flex-wrap gap-x-6 gap-y-1.5 text-[0.82rem] font-medium text-brand-ink sm:flex">
            <li className="flex items-center gap-1.5">
              <Lock className="size-3.5 text-brand" aria-hidden="true" /> Secure form
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-brand" aria-hidden="true" /> Goes directly to
              our service team
            </li>
            <li className="flex items-center gap-1.5">
              <Siren className="size-3.5 text-safety-red" aria-hidden="true" /> 24/7 emergency line
              below
            </li>
          </ul>
        </div>

        {/* Form */}
        <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {/* Jobber's script expects this element; kept inert and hidden. */}
          <div className="jobber-dialog-overlay" style={{ display: "none" }} aria-hidden="true" />
          {busy ? (
            <div
              className="absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-3 px-6 pt-16 text-center"
              role="status"
            >
              <Loader2 className="size-8 animate-spin text-brand" aria-hidden="true" />
              <p className="text-[0.95rem] font-medium text-brand-ink">Loading the request form…</p>
              {state === "slow" ? (
                <button
                  type="button"
                  onClick={() => setFallback(true)}
                  className="mt-2 inline-flex min-h-12 items-center justify-center rounded-sm bg-brand px-5 font-display text-sm font-semibold uppercase tracking-[0.14em] text-white hover:bg-primary-hover"
                >
                  Use the quick form instead
                </button>
              ) : null}
              {state === "slow" ? (
                <p className="max-w-sm text-[0.88rem] text-muted-foreground">
                  Or{" "}
                  <a
                    href={SERVICE_REQUEST_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-brand underline-offset-2 hover:underline"
                  >
                    open Jobber in a new tab
                  </a>{" "}
                  or call{" "}
                  <a href={OFFICE_TEL} className="font-semibold text-brand">
                    {OFFICE_PHONE}
                  </a>
                  .
                </p>
              ) : null}
            </div>
          ) : null}

          {fallback || state === "error" ? (
            <div>
              <div className="border-b border-border bg-white px-5 py-3 text-[0.86rem] text-muted-foreground sm:px-7">
                {state === "error"
                  ? "Our scheduling system is busy right now, so send your request here. It goes straight to our service team."
                  : "Send your request here. It goes straight to our service team."}{" "}
                <a
                  href={SERVICE_REQUEST_URL}
                  target="_blank"
                  rel="noreferrer"
                  data-ras-direct=""
                  className="inline-flex items-center gap-1 font-semibold text-brand underline-offset-2 hover:underline"
                >
                  Or open Jobber <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
              <QuickRequestForm onDone={() => show(false)} onSent={markSent} />
            </div>
          ) : null}

          <div
            ref={setHost}
            id={CONTAINER_ID}
            className={cn(
              "jobber-host mx-auto w-full max-w-[47.5rem] px-2 py-3 sm:px-4 sm:py-5",
              (state === "error" || fallback) && "hidden",
            )}
          />
          {state !== "error" ? (
            <PrivacyNotice
              action="submitting a service request"
              extra="Requests are securely processed by Jobber, our scheduling provider."
              className="mx-auto max-w-[47.5rem] px-4 pb-6 sm:px-6"
            />
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border bg-white px-4 py-2.5 sm:px-7 sm:py-3">
          <a
            href={EMERGENCY_TEL}
            className="inline-flex min-h-10 items-center gap-2 font-semibold text-safety-red hover:text-safety-red-hover"
          >
            <span className="grid size-7 place-items-center rounded-full bg-safety-red text-white">
              <Phone className="size-3.5" aria-hidden="true" />
            </span>
            <span className="text-[0.86rem] sm:text-[0.88rem]">
              <span className="hidden sm:inline">Emergency? Call </span>24/7{" "}
              <span className="whitespace-nowrap">{EMERGENCY_PHONE}</span>
            </span>
          </a>
          <a
            href={SERVICE_REQUEST_URL}
            target="_blank"
            rel="noreferrer"
            data-ras-direct=""
            className="inline-flex min-h-10 items-center gap-1.5 text-[0.85rem] font-medium text-muted-foreground hover:text-brand"
          >
            <span className="hidden sm:inline">Open in a new tab</span>
            <span className="sm:hidden">New tab</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
