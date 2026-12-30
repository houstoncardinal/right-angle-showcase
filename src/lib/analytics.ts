/**
 * First-party, cookie-free site analytics, sent to the `track` server function:
 *
 * - one page view per route (the first marks the start of a visit, with its
 *   source and campaign);
 * - engagement per page: time on the page and how far down it people got,
 *   and whether the visit ended there;
 * - conversions: calls, emails, directions, Request Service opens, Indeed;
 * - the whole Request Service journey in the Jobber pop-up: where it was
 *   opened from, whether Jobber's form loaded, was sent or was abandoned;
 * - site searches, file downloads, outbound links, the accessibility panel,
 *   form starts and missing pages.
 *
 * Calls, emails, map clicks and Request Service opens carry context so the
 * dashboard can show exactly where they come from: the page, where on the
 * page (header, footer, a named section), the link's text, scroll depth, time
 * on page, the visit's landing page and source, viewport and input type.
 *
 * Nothing is stored in the browser and no IP address or identity is kept
 * (see admin-api.ts). Do Not Track and Global Privacy Control turn it all off.
 */
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { INTERNAL_VISITS_KEY, type EventName, type InteractionName } from "@/data/admin";
import { PHONES } from "@/data/contact";
import { REVIEW_PATH } from "@/data/site-review";
import { track } from "./admin-api";

type Payload = Parameters<typeof track>[0]["data"];

const disabled = () =>
  typeof navigator !== "undefined" &&
  (navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);

/** The team's own browsers (see INTERNAL_VISITS_KEY). */
const internal = () => {
  try {
    return window.localStorage.getItem(INTERNAL_VISITS_KEY) === "1";
  } catch {
    return false;
  }
};

/** Not counted: the dashboard, the client website review, and pages previewed inside it. */
const onAdmin = () => {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname;
  if (path.startsWith("/admin") || path.startsWith(REVIEW_PATH)) return true;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

const send = (payload: Payload) => {
  if (disabled() || onAdmin() || internal()) return;
  track({ data: payload }).catch(() => {
    /* analytics must never affect the visitor */
  });
};

/* This visit, kept in memory only (resets when the tab is closed). */
const visit = {
  landing: "",
  source: "",
  campaign: "",
  pages: 0,
  pageStart: 0,
  /** The page being measured, its deepest scroll (0–100) and whether it was reported. */
  path: "",
  maxScroll: 0,
  reported: false,
};

/**
 * This visit so far, attached to form submissions (no cookies, nothing
 * stored). Visitors with Do Not Track or Global Privacy Control on send none.
 */
export function visitContext() {
  if (disabled()) return {};
  return {
    source: visit.source || "Direct",
    campaign: visit.campaign,
    landing: visit.landing,
    pages: visit.pages,
    language: clean(typeof navigator === "undefined" ? "" : navigator.language, 20),
    viewport: typeof window === "undefined" ? "" : `${window.innerWidth}×${window.innerHeight}`,
  };
}

/** Records one interaction or conversion from anywhere in the app. */
export function trackEvent(name: EventName | InteractionName, value?: string) {
  if (typeof window === "undefined") return;
  send({
    kind: "event",
    path: window.location.pathname,
    event: name,
    referrer: "",
    source: "",
    ...(value ? { value: clean(value, 200) } : {}),
  });
}

/* ------------------------------------------------- Request Service -- */

/** The element that opened the Request Service pop-up, kept until it closes. */
let requestSource: HTMLElement | null = null;

/**
 * The Request Service (Jobber) pop-up reports each stage of its journey here.
 * "opened" and "sent" are logged with where on the site they started.
 */
export function trackRequest(
  stage: "opened" | "loaded" | "sent" | "abandoned" | "failed",
  source?: HTMLElement | null,
) {
  if (typeof window === "undefined") return;
  if (stage === "opened") requestSource = source ?? null;
  const name = (
    {
      opened: "request_service",
      loaded: "request_loaded",
      sent: "request_sent",
      abandoned: "request_abandoned",
      failed: "request_failed",
    } as const
  )[stage];
  const element = requestSource && requestSource.isConnected ? requestSource : null;
  send({
    kind: "event",
    path: window.location.pathname,
    event: name,
    referrer: "",
    source: "",
    ...(stage === "opened" || stage === "sent"
      ? {
          detail: element
            ? contactDetail(element, "", "request")
            : // Opened without a visible trigger (e.g. a deep link).
              { ...contactDetail(document.body, "", "request"), placement: "Page", label: "" },
        }
      : {}),
  });
}

const digits = (value: string) => value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
const EMERGENCY_DIGITS = digits(PHONES.emergency.tel);

const isJobber = (href: string) => href.includes("clienthub.getjobber.com");
const DOWNLOAD = /\.(pdf|docx?|xlsx?|pptx?|zip|csv)(\?|#|$)/i;

/** Maps a clicked link to a conversion event, if it is one. */
function eventFor(href: string): { name: EventName; kind?: "call" | "email" | "map" } | null {
  const value = href.toLowerCase();
  if (value.startsWith("tel:"))
    return {
      name: digits(value) === EMERGENCY_DIGITS ? "call_emergency" : "call_office",
      kind: "call",
    };
  if (value.startsWith("mailto:")) return { name: "email", kind: "email" };
  if (/google\.[a-z.]+\/maps|maps\.google\.|maps\.apple\.com/.test(value))
    return { name: "directions", kind: "map" };
  if (value.includes("indeed.com")) return { name: "careers" };
  return null;
}

const clean = (value: string | null | undefined, max = 120) =>
  (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** A readable label for a landmark or section. */
function regionLabel(element: Element): string {
  const labelled = element.getAttribute("aria-labelledby");
  if (labelled) {
    const text = labelled
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
    if (clean(text)) return clean(text, 80);
  }
  const aria = element.getAttribute("aria-label");
  if (aria) return clean(aria, 80);
  const heading = element.querySelector("h1, h2, h3");
  if (heading) return clean(heading.textContent, 80);
  return element.id ? element.id.replace(/-/g, " ") : "";
}

/** Where on the page a link sits, e.g. "Header · Emergency bar". */
function placementOf(link: HTMLElement) {
  const explicit = link.closest("[data-placement]")?.getAttribute("data-placement");
  const area = link.closest(".emergency-bar")
    ? "Header · Emergency bar"
    : link.closest('[role="dialog"]')
      ? `Overlay · ${regionLabel(link.closest('[role="dialog"]')!) || "Dialog"}`
      : link.closest("header")
        ? "Header"
        : link.closest("footer")
          ? "Footer"
          : link.closest("main")
            ? "Page content"
            : "Page";
  const region = link.closest("section, article, aside, nav, [role='region'], address");
  const section = region && !region.matches("header *, footer > *") ? regionLabel(region) : "";
  return {
    placement: clean(
      explicit || (section && area === "Page content" ? `Page · ${section}` : area),
      100,
    ),
    section: clean(section, 100),
  };
}

type DetailKind = "call" | "email" | "map" | "request";

function lineOf(href: string, kind: DetailKind, link: HTMLElement) {
  if (kind === "request") return "Request Service";
  if (kind === "call") {
    const number = digits(href);
    if (number === EMERGENCY_DIGITS) return PHONES.emergency.label;
    if (number === digits(PHONES.office.tel)) return PHONES.office.label;
    return number;
  }
  if (kind === "email") return href.replace(/^mailto:/i, "").split("?")[0] ?? "";
  return clean(link.textContent, 80) || "Map";
}

function contactDetail(link: HTMLElement, href: string, kind: DetailKind) {
  const { placement, section } = placementOf(link);
  const doc = document.documentElement;
  const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
  return {
    kind,
    target:
      kind === "call"
        ? `+1${digits(href)}`
        : kind === "email"
          ? lineOf(href, kind, link)
          : kind === "request"
            ? "jobber"
            : "map",
    line: lineOf(href, kind, link),
    title: clean(document.title, 150),
    placement,
    section,
    label: clean(
      link.getAttribute("aria-label") || link.textContent || link.getAttribute("title"),
      120,
    ),
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    scroll: Math.min(100, Math.round((window.scrollY / scrollable) * 100)),
    seconds: Math.max(0, Math.round((Date.now() - visit.pageStart) / 1000)),
    pages: visit.pages,
    landing: visit.landing,
    visitSource: visit.source,
    campaign: visit.campaign,
    language: clean(navigator.language, 20),
    input: (window.matchMedia("(pointer: coarse)").matches ? "touch" : "mouse") as
      "touch" | "mouse",
  };
}

/** How far down the current page the visitor has scrolled (0–100). */
function scrollPercent() {
  const doc = document.documentElement;
  const scrollable = doc.scrollHeight - window.innerHeight;
  if (scrollable <= 0) return 100;
  return Math.min(100, Math.round((window.scrollY / scrollable) * 100));
}

/** Reports time and scroll depth for the page being left. */
function reportEngagement(exit: boolean) {
  if (!visit.path || visit.reported || !visit.pageStart) return;
  visit.reported = true;
  send({
    kind: "engage",
    path: visit.path,
    referrer: "",
    source: "",
    seconds: Math.max(0, Math.round((Date.now() - visit.pageStart) / 1000)),
    scroll: Math.max(visit.maxScroll, scrollPercent()),
    exit,
  });
}

export function useSiteAnalytics() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const first = useRef(true);

  useEffect(() => {
    if (onAdmin()) return;
    // The page being left (in-app navigation) — the visit continues.
    reportEngagement(false);

    const params = new URLSearchParams(window.location.search);
    const entry = first.current;
    if (entry) {
      visit.landing = pathname;
      const utm = params.get("utm_source") ?? "";
      let referrerHost = "";
      try {
        referrerHost = document.referrer ? new URL(document.referrer).hostname : "";
      } catch {
        /* malformed referrer */
      }
      visit.source =
        utm ||
        (referrerHost && referrerHost !== window.location.hostname ? referrerHost : "Direct");
      visit.campaign = params.get("utm_campaign") ?? "";
    }
    visit.pages += 1;
    visit.pageStart = Date.now();
    visit.path = pathname;
    visit.maxScroll = 0;
    visit.reported = false;
    send({
      kind: "view",
      path: pathname,
      // The external referrer only applies to the first page of a visit.
      referrer: entry ? document.referrer : "",
      source: entry ? (params.get("utm_source") ?? "") : "",
      ...(entry ? { entry: true } : {}),
      ...(entry && visit.campaign ? { campaign: visit.campaign } : {}),
    });
    first.current = false;
  }, [pathname]);

  // Deepest scroll on the page, and the end of a visit (tab hidden or closed).
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        visit.maxScroll = Math.max(visit.maxScroll, scrollPercent());
      });
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") reportEngagement(true);
      else if (visit.reported) {
        // Back to the tab: keep measuring this page as a fresh stretch.
        visit.reported = false;
        visit.pageStart = Date.now();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onHide);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (onAdmin()) return;
      const link = (event.target as HTMLElement | null)?.closest("a");
      if (!link) return;
      const href = link.getAttribute("href") ?? "";

      if (isJobber(href)) {
        // A plain click opens the pop-up, which reports itself (trackRequest).
        // Modifier clicks and direct links open Jobber in a new tab instead.
        const newTab =
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          link.hasAttribute("data-ras-direct");
        if (newTab)
          send({
            kind: "event",
            path: window.location.pathname,
            event: "request_new_tab",
            referrer: "",
            source: "",
            detail: contactDetail(link, href, "request"),
          });
        return;
      }

      const match = eventFor(href);
      if (match) {
        send({
          kind: "event",
          path: window.location.pathname,
          event: match.name,
          referrer: "",
          source: "",
          ...(match.kind ? { detail: contactDetail(link, href, match.kind) } : {}),
        });
        return;
      }

      if (DOWNLOAD.test(href)) {
        trackEvent("download", decodeURIComponent(href.split(/[?#]/)[0]!.split("/").pop() ?? href));
        return;
      }

      try {
        const url = new URL(href, window.location.href);
        if (/^https?:$/.test(url.protocol) && url.hostname !== window.location.hostname)
          trackEvent("outbound", url.hostname.replace(/^www\./, ""));
      } catch {
        /* not a URL */
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
}
