/**
 * The RAS Command Center frame: a light sidebar that always shows every
 * section (desktop; collapses to an icon rail), a top bar with breadcrumb,
 * search (⌘K) and Create, a bottom tab bar on phones, keyboard shortcuts
 * (G then a letter, ? for the list), and the notices that apply everywhere
 * (offline, temporary storage). On desktop the frame fills the window and
 * each screen fits it.
 */
import { useIsFetching } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BadgeCheck,
  BarChart3,
  BriefcaseBusiness,
  ClipboardCheck,
  Command,
  CornerDownLeft,
  ExternalLink,
  Keyboard,
  PanelLeftClose,
  PanelLeftOpen,
  WifiOff,
  FileText,
  Globe2,
  Images,
  Inbox,
  Landmark,
  LayoutDashboard,
  MapPin,
  Menu,
  Newspaper,
  PenLine,
  Plus,
  Rocket,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Toaster } from "sonner";

import { INTERNAL_VISITS_KEY } from "@/data/admin";
import { searchItems } from "@/data/site";
import { isPending } from "@/data/site-review";
import { cn } from "@/lib/utils";
import { trapTab } from "./admin-feedback";
import { useAdminData, useAnalytics, useCareers } from "./kit";
import { useLaunchReview } from "./LaunchReviewScreen";
import { usePipeline } from "./BidPipeline";
import { pipelineSummary } from "@/data/pipeline";
import { credentialAlerts, useAdminCredentials } from "./credentials-data";

export type AdminPath =
  | "/admin"
  | "/admin/analytics"
  | "/admin/requests"
  | "/admin/service-requests"
  | "/admin/careers"
  | "/admin/blog"
  | "/admin/website"
  | "/admin/credentials"
  | "/admin/locations"
  | "/admin/images"
  | "/admin/launch-review"
  | "/admin/contracts";

type NavItem = {
  to: AdminPath;
  label: string;
  icon: typeof Inbox;
  hint: string;
  /** Second key of the "G then …" shortcut. */
  key: string;
};

const SECTIONS: { heading: string; items: NavItem[] }[] = [
  {
    heading: "Overview",
    items: [
      {
        to: "/admin",
        key: "d",
        label: "Command center",
        icon: LayoutDashboard,
        hint: "Today at a glance",
      },
      {
        to: "/admin/analytics",
        key: "a",
        label: "Analytics",
        icon: BarChart3,
        hint: "Visitors, pages and behavior",
      },
    ],
  },
  {
    heading: "Pipeline",
    items: [
      {
        to: "/admin/requests",
        key: "l",
        label: "Leads",
        icon: Inbox,
        hint: "Every lead and the sales pipeline: new, contacted, quoted, won",
      },
      {
        to: "/admin/service-requests",
        key: "s",
        label: "Service requests",
        icon: ClipboardCheck,
        hint: "Request Service (Jobber) activity",
      },
      {
        to: "/admin/contracts",
        key: "f",
        label: "Gov contracts",
        icon: Landmark,
        hint: "Open federal bids, recompetes and market intelligence",
      },
      {
        to: "/admin/careers",
        key: "j",
        label: "Careers",
        icon: BriefcaseBusiness,
        hint: "Job listings and applicants",
      },
    ],
  },
  {
    heading: "Website",
    items: [
      {
        to: "/admin/launch-review",
        key: "r",
        label: "Launch readiness",
        icon: Rocket,
        hint: "Suggested edits and page sign-offs before launch",
      },
      {
        to: "/admin/website",
        key: "w",
        label: "Website & SEO",
        icon: Globe2,
        hint: "Search rankings health, page speed and fixes",
      },
      {
        to: "/admin/credentials",
        key: "c",
        label: "Licenses & Credentials",
        icon: BadgeCheck,
        hint: "Licenses, registrations, training and NAICS codes",
      },
      {
        to: "/admin/locations",
        key: "m",
        label: "Locations",
        icon: MapPin,
        hint: "Headquarters, offices and service areas on the maps",
      },
      {
        to: "/admin/images",
        key: "i",
        label: "Images",
        icon: Images,
        hint: "Every image on the website, where it appears, and replacements",
      },
      {
        to: "/admin/blog",
        key: "b",
        label: "Blog",
        icon: Newspaper,
        hint: "Articles that bring in new clients",
      },
    ],
  },
];

const ALL_ITEMS = SECTIONS.flatMap((section) => section.items);
const SECTION_OF = Object.fromEntries(
  SECTIONS.flatMap((section) => section.items.map((item) => [item.to, section.heading])),
) as Record<AdminPath, string>;

const RAIL_KEY = "ras-admin-rail";

/** Desktop sidebar: full, or collapsed to icons (remembered per browser). */
function useRail() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(RAIL_KEY) === "collapsed");
    } catch {
      // Private mode: keep the full sidebar.
    }
  }, []);
  const toggle = () =>
    setCollapsed((value) => {
      try {
        window.localStorage.setItem(RAIL_KEY, value ? "full" : "collapsed");
      } catch {
        // Not remembered; still toggles.
      }
      return !value;
    });
  return [collapsed, toggle] as const;
}

/** Whether the browser has a connection (true while rendering on the server). */
function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

const typing = (target: EventTarget | null) => {
  const element = target as HTMLElement | null;
  return Boolean(
    element && (/^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName) || element.isContentEditable),
  );
};
const TITLES = Object.fromEntries(ALL_ITEMS.map((item) => [item.to, item.label])) as Record<
  AdminPath,
  string
>;

/** Phones: the four places people go most, plus the full menu. */
const TAB_BAR: AdminPath[] = [
  "/admin",
  "/admin/requests",
  "/admin/contracts",
  "/admin/credentials",
];

/**
 * The team's own visits to the website aren't counted in Analytics: opening
 * the dashboard marks this browser as internal. The switch counts it again.
 */
function InternalVisits() {
  const [counted, setCounted] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(INTERNAL_VISITS_KEY);
      if (stored === null) window.localStorage.setItem(INTERNAL_VISITS_KEY, "1");
      setCounted(stored === "0");
    } catch {
      setCounted(null);
    }
  }, []);
  if (counted === null) return null;
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 px-2.5 py-0.5">
      <span>{counted ? "My visits are counted" : "My visits aren’t counted"}</span>
      <input
        type="checkbox"
        role="switch"
        checked={counted}
        aria-label="Count this browser's visits in Analytics"
        title="Your own visits to the website are left out of Analytics. Turn on to count them."
        onChange={(event) => {
          const next = event.target.checked;
          window.localStorage.setItem(INTERNAL_VISITS_KEY, next ? "0" : "1");
          setCounted(next);
        }}
        className="size-4 accent-[var(--lux-accent)]"
      />
    </label>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname =
    useRouterState({ select: (state) => state.location.pathname }).replace(/\/$/, "") || "/admin";
  const { data } = useAdminData();
  const careers = useCareers();
  const today = useAnalytics(1);
  const launch = useLaunchReview();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [collapsed, toggleRail] = useRail();
  const online = useOnline();
  const navigate = useNavigate();
  const main = useRef<HTMLElement>(null);
  // A screen's first load (not background refreshes) shows the bar under the top bar.
  const fetchingFirst = useIsFetching({ predicate: (query) => query.state.data === undefined });
  // Only after hydration: the server never shows it, so the first client render mustn't either.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const loading = mounted && fetchingFirst > 0;
  useEffect(() => {
    setMenuOpen(false);
    main.current?.scrollTo({ top: 0 });
  }, [pathname]);

  // G then a letter jumps to a screen; ? lists the shortcuts; [ folds the sidebar.
  const pendingG = useRef(0);
  const latest = useRef({ navigate, toggleRail });
  latest.current = { navigate, toggleRail };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      if (document.querySelector("[aria-modal='true'], [role='dialog']")) return;
      const key = event.key.toLowerCase();
      if (pendingG.current && Date.now() - pendingG.current < 1200) {
        pendingG.current = 0;
        const item = ALL_ITEMS.find((entry) => entry.key === key);
        if (item) {
          event.preventDefault();
          void latest.current.navigate({ to: item.to });
        }
        return;
      }
      if (key === "g") pendingG.current = Date.now();
      else if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen(true);
      } else if (event.key === "/") {
        event.preventDefault();
        setPaletteOpen(true);
      } else if (event.key === "[") latest.current.toggleRail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ⌘K / Ctrl+K opens search from anywhere in the portal.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const credentials = useAdminCredentials();
  const credentialAlert = (() => {
    const alerts = credentialAlerts(credentials.data?.items ?? []);
    return alerts.expired.length + alerts.expiring.length;
  })();
  const unread = data?.submissions.filter((item) => !item.read && !item.spam).length ?? 0;
  const newApplicants =
    careers.data?.applications.filter((item) => !item.read && !item.spam).length ?? 0;
  const requestsToday = today.data?.current.at(-1)?.events["request_service"] ?? 0;
  const liveNow =
    today.data?.current
      .flatMap((day) => day.recent)
      .filter((entry) => Date.now() - new Date(entry.t).getTime() < 5 * 60_000).length ?? 0;
  const current = ALL_ITEMS.find((item) => item.to === pathname)?.to ?? "/admin";
  const pipeline = usePipeline();
  const bidsDue = pipeline.data ? pipelineSummary(pipeline.data.bids).dueSoon : 0;

  // The browser tab names the screen and shows unread leads.
  useEffect(() => {
    document.title = `${unread ? `(${unread}) ` : ""}${current === "/admin" ? "Overview" : TITLES[current]} · RAS Command Center`;
  }, [current, unread]);

  const counts: Partial<Record<AdminPath, number>> = {
    "/admin/requests": unread,
    "/admin/careers": newApplicants,
    "/admin/credentials": credentialAlert,
    // Tracked bids due within a week and not yet submitted.
    "/admin/contracts": bidsDue,
    "/admin/service-requests": requestsToday,
    "/admin/launch-review": launch.data?.feedback.filter((item) => isPending(item)).length ?? 0,
  };

  const renderNav = (compact: boolean) => (
    <nav aria-label="Command center" className={compact ? "space-y-2" : "space-y-3"}>
      {SECTIONS.map((section) => (
        <div key={section.heading}>
          {compact ? (
            <span
              className="mx-auto mb-1.5 block h-px w-6 bg-[var(--lux-accent-mist)]/70 first:hidden"
              aria-hidden="true"
            />
          ) : (
            <p className="flex items-center gap-2 px-2.5 pb-1.5 text-[0.66rem] font-semibold tracking-[0.08em] text-slate-500">
              {section.heading.charAt(0) + section.heading.slice(1).toLowerCase()}
              <span className="h-px flex-1 bg-gradient-to-r from-[var(--lux-accent-mist)]/60 to-transparent" />
            </p>
          )}
          <ul className="space-y-px">
            {section.items.map((item) => {
              const active = item.to === current;
              const count = counts[item.to] ?? 0;
              const neutral = item.to === "/admin/service-requests";
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    aria-label={compact ? `${item.label}${count ? ` (${count})` : ""}` : undefined}
                    title={`${compact ? `${item.label}: ` : ""}${item.hint} (G then ${item.key.toUpperCase()})`}
                    className={cn(
                      "group relative flex h-9 items-center rounded-lg text-[0.85rem] font-medium transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--lux-accent-bright)]",
                      compact ? "mx-auto w-10 justify-center" : "gap-2.5 px-2.5",
                      active
                        ? "bg-gradient-to-b from-[#f3f5fa] to-[#e9edf6] text-[var(--lux-accent)] shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgb(51_74_118/0.12),0_4px_10px_-6px_rgb(51_74_118/0.35)]"
                        : "text-slate-600 hover:bg-[var(--lux-accent-wash)] hover:text-[var(--lux-ink)]",
                    )}
                  >
                    {active ? (
                      <span
                        className="lux-accent absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full shadow-[0_0_8px_rgb(63_92_158/0.35)]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <item.icon
                      className={cn(
                        "size-4 shrink-0 transition-colors",
                        active
                          ? "text-[var(--lux-accent-bright)]"
                          : "text-slate-400 group-hover:text-[var(--lux-accent)]",
                      )}
                      aria-hidden="true"
                    />
                    {compact ? (
                      count ? (
                        <span
                          className={cn(
                            "absolute right-1 top-1 size-2 rounded-full ring-2 ring-white",
                            neutral ? "bg-[var(--lux-accent-bright)]" : "bg-[#d8392f]",
                          )}
                          aria-hidden="true"
                        />
                      ) : null
                    ) : (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        {count ? (
                          <span
                            className={cn(
                              "grid min-w-5 place-items-center rounded-full px-1.5 text-[0.66rem] font-semibold tabular-nums",
                              neutral
                                ? "bg-[var(--lux-accent-wash)] text-[var(--lux-accent)] ring-1 ring-[var(--lux-accent)]/10"
                                : "bg-gradient-to-b from-[#e04a3f] to-[#b8281f] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(184_40_31/0.35)]",
                            )}
                            title={neutral ? "Opened today" : "Need attention"}
                          >
                            {count}
                          </span>
                        ) : null}
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link to="/admin" className="flex items-center gap-3">
      <img src="/brand/ras-logo.svg" alt="RAS" width={176} height={87} className="h-7 w-auto" />
      <span className="border-l border-[var(--lux-accent-mist)]/70 pl-3">
        <span className="block whitespace-nowrap font-display text-[0.95rem] font-semibold uppercase leading-none tracking-[0.14em] text-[var(--lux-accent)]">
          Command Center
        </span>
        <span className="mt-1 block text-[0.66rem] tracking-wide text-slate-500">
          Right Angle Solutions
        </span>
      </span>
    </Link>
  );

  const storageLabel = !data
    ? "Checking storage…"
    : data.storage === "supabase"
      ? "Database connected"
      : data.storage === "memory"
        ? "Temporary storage"
        : "Netlify storage";

  const sidebarFooter = (
    <div className="space-y-1.5 lux-inset rounded-xl p-2 text-[0.75rem] text-slate-600">
      <p className="flex items-center gap-2 px-2.5">
        <span className="relative flex size-2">
          {liveNow ? (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          ) : null}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              liveNow ? "bg-emerald-500 shadow-[0_0_6px_rgb(16_185_129/0.6)]" : "bg-slate-300",
            )}
          />
        </span>
        {liveNow ? `${liveNow} on the site now` : "No one on the site now"}
      </p>
      <p className="flex items-center gap-2 px-2.5">
        <span
          className={cn(
            "size-2 rounded-full",
            data?.storage === "supabase"
              ? "bg-emerald-500 shadow-[0_0_6px_rgb(16_185_129/0.5)]"
              : data?.storage === "memory"
                ? "bg-amber-400"
                : "bg-sky-400",
          )}
        />
        {storageLabel}
      </p>
      <InternalVisits />
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        className="lux-key mt-1 flex h-8 items-center justify-between rounded-lg px-2.5 font-medium text-[var(--lux-accent)] transition-colors hover:text-[var(--lux-ink)]"
      >
        View website <ExternalLink className="size-3.5" aria-hidden="true" />
      </a>
    </div>
  );

  return (
    <div
      data-admin
      className={cn(
        "lux-canvas min-h-dvh font-sans text-slate-900 antialiased lg:grid lg:h-dvh lg:overflow-hidden lg:transition-[grid-template-columns] lg:duration-300 motion-reduce:transition-none",
        collapsed ? "lg:grid-cols-[4.5rem_minmax(0,1fr)]" : "lg:grid-cols-[16rem_minmax(0,1fr)]",
      )}
    >
      <a
        href="#admin-main"
        className="sr-only z-[80] rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[var(--lux-accent)] shadow-lg focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      {/* Sidebar: never scrolls, every label in view */}
      <aside className="lux-rail relative hidden h-dvh flex-col overflow-hidden px-3 lg:flex">
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-[rgb(13_24_48/0.07)]",
            collapsed ? "justify-center" : "px-1.5",
          )}
        >
          {collapsed ? (
            <Link to="/admin" aria-label="Command center" title="Command center">
              <img
                src="/brand/ras-logo.svg"
                alt="RAS"
                width={176}
                height={87}
                className="h-6 w-auto"
              />
            </Link>
          ) : (
            brand
          )}
        </div>
        {/* Scrolls only on very short screens, so nothing ever overlaps. */}
        <div className="-mx-3 mt-4 min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:none]">
          {renderNav(collapsed)}
        </div>
        <div className="shrink-0 space-y-1.5 pb-3">
          {collapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <span
                className="grid size-9 place-items-center"
                title={liveNow ? `${liveNow} on the site now` : "No one on the site now"}
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    liveNow
                      ? "bg-emerald-500 shadow-[0_0_6px_rgb(16_185_129/0.6)]"
                      : "bg-slate-300",
                  )}
                />
              </span>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                aria-label="View website (opens in a new tab)"
                title="View website"
                className="lux-key grid size-9 place-items-center rounded-lg text-[var(--lux-accent)]"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </div>
          ) : (
            sidebarFooter
          )}
          <div className={cn("flex gap-1", collapsed ? "flex-col items-center" : "px-1")}>
            <RailButton
              onClick={toggleRail}
              label={collapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"}
              text={collapsed ? null : "Collapse"}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </RailButton>
            <RailButton
              onClick={() => setShortcutsOpen(true)}
              label="Keyboard shortcuts (?)"
              text={collapsed ? null : "Shortcuts"}
            >
              <Keyboard className="size-4" />
            </RailButton>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col pb-20 lg:h-dvh lg:pb-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-[rgb(13_24_48/0.07)] bg-white/70 px-4 shadow-[0_1px_0_rgb(255_255_255/0.8),0_10px_30px_-20px_rgb(13_24_48/0.25)] backdrop-blur-xl backdrop-saturate-150 sm:px-5 xl:px-7">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="size-5" />
          </button>
          <img
            src="/brand/ras-logo.svg"
            alt=""
            width={176}
            height={87}
            className="h-6 w-auto sm:hidden"
          />
          <nav
            aria-label="Breadcrumb"
            className="hidden shrink-0 sm:block lg:w-60 lg:shrink xl:w-64"
          >
            <ol className="flex min-w-0 items-center gap-1.5 text-[0.82rem]">
              <li className="hidden shrink-0 text-slate-500 xl:block">
                {current === "/admin" ? "Command center" : SECTION_OF[current]}
              </li>
              <li className="hidden shrink-0 text-slate-300 xl:block" aria-hidden="true">
                /
              </li>
              <li
                aria-current="page"
                className="truncate font-display text-[1rem] font-semibold uppercase tracking-[0.12em] text-[var(--lux-ink)]"
              >
                {current === "/admin" ? "Overview" : TITLES[current]}
              </li>
            </ol>
          </nav>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="lux-inset ml-auto flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm text-slate-500 transition-shadow hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lux-accent-bright)] sm:ml-0 sm:min-w-0 sm:flex-1 sm:max-w-md"
            aria-label="Search (Command K)"
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden flex-1 truncate text-left sm:block">Search or jump to…</span>
            <kbd className="lux-key hidden rounded-md px-1.5 py-0.5 font-sans text-[0.68rem] font-medium text-slate-600 sm:inline">
              ⌘K
            </kbd>
          </button>
          <div className="flex items-center gap-2 sm:ml-auto">
            <span className="lux-key hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-slate-700 md:inline-flex">
              <span className="relative flex size-2">
                {liveNow ? (
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                ) : null}
                <span className="relative size-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgb(16_185_129/0.7)]" />
              </span>
              {liveNow} live
            </span>
            <CreateMenu />
          </div>
          {loading ? (
            <span
              className="admin-progress pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden"
              role="progressbar"
              aria-label="Loading"
            />
          ) : null}
        </header>

        {!online ? (
          <div
            role="status"
            className="flex shrink-0 items-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-[0.8rem] text-rose-900 sm:px-5"
          >
            <WifiOff className="size-4 shrink-0" aria-hidden="true" />
            <p className="min-w-0">
              <strong className="font-semibold">You’re offline.</strong> Changes can’t be saved
              until the connection is back. What’s on screen may be out of date.
            </p>
          </div>
        ) : null}

        {data?.storage === "memory" ? (
          <div className="flex shrink-0 items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-[0.8rem] text-amber-900 sm:px-5">
            <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
            <p className="truncate">
              <strong className="font-semibold">Temporary storage.</strong> Changes reset when this
              preview restarts. The live site saves everything to the database.
            </p>
          </div>
        ) : null}

        <main
          id="admin-main"
          ref={main}
          tabIndex={-1}
          className="mx-auto w-full max-w-[100rem] px-4 py-5 outline-none sm:px-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto xl:px-7 xl:py-6"
        >
          {children}
        </main>
      </div>

      {/* Phone tab bar */}
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[rgb(13_24_48/0.08)] bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_30px_-20px_rgb(13_24_48/0.3)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
      >
        {TAB_BAR.map((path) => {
          const item = ALL_ITEMS.find((entry) => entry.to === path)!;
          const active = current === path;
          const count = path === "/admin/service-requests" ? 0 : (counts[path] ?? 0);
          return (
            <Link
              key={path}
              to={path}
              className={cn(
                "relative flex flex-col items-center gap-0.5 py-2 text-[0.66rem] font-medium",
                active ? "text-[var(--lux-accent)]" : "text-slate-500",
              )}
            >
              {active ? (
                <span
                  className="lux-accent absolute inset-x-[30%] top-0 h-[2px] rounded-b-full"
                  aria-hidden="true"
                />
              ) : null}
              <span className="relative">
                <item.icon
                  className={cn(
                    "size-5",
                    active ? "text-[var(--lux-accent-bright)]" : "text-slate-400",
                  )}
                  aria-hidden="true"
                />
                {count ? (
                  <span className="absolute -right-2 -top-1.5 grid min-w-4 place-items-center rounded-full bg-safety-red px-1 text-[0.6rem] font-semibold text-white">
                    {count}
                  </span>
                ) : null}
              </span>
              {TAB_LABELS[path]}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 py-2 text-[0.66rem] font-medium text-slate-500 [&_svg]:text-slate-400"
        >
          <Menu className="size-5" aria-hidden="true" />
          More
        </button>
      </nav>

      {/* Phone / tablet menu */}
      {menuOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <button
            type="button"
            className="absolute inset-0 bg-[rgb(51_74_118/0.16)] backdrop-blur-[3px]"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            tabIndex={-1}
          />
          <div className="lux-rail absolute inset-y-0 left-0 flex w-[min(18rem,86vw)] flex-col px-3 shadow-2xl animate-in slide-in-from-left-8 duration-200">
            <div className="flex h-14 shrink-0 items-center justify-between px-1.5">
              {brand}
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-[var(--lux-accent-wash)] hover:text-[var(--lux-ink)]"
                aria-label="Close menu"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-2 min-h-0 flex-1 overflow-y-auto">{renderNav(false)}</div>
            <div className="shrink-0 pb-3">{sidebarFooter}</div>
          </div>
        </div>
      ) : null}

      {paletteOpen ? <CommandPalette onClose={() => setPaletteOpen(false)} /> : null}
      {shortcutsOpen ? <ShortcutSheet onClose={() => setShortcutsOpen(false)} /> : null}
      <Toaster
        position="bottom-right"
        offset={24}
        mobileOffset={{ bottom: 92, left: 12, right: 12 }}
        closeButton
        toastOptions={{
          classNames: {
            toast:
              "!rounded-xl !border-0 !bg-white !font-sans !text-[0.86rem] !text-[var(--lux-ink)] !shadow-[0_24px_48px_-18px_rgb(13_24_48/0.4),0_0_0_1px_rgb(13_24_48/0.08)]",
            description: "!text-slate-500",
            error: "[&_[data-icon]]:!text-rose-600",
            success: "[&_[data-icon]]:!text-emerald-600",
          },
        }}
      />
    </div>
  );
}

const TAB_LABELS: Partial<Record<AdminPath, string>> = {
  "/admin": "Home",
  "/admin/requests": "Leads",
  "/admin/contracts": "Contracts",
  "/admin/credentials": "Licenses",
};

/** Quick create: the things people add most, from any screen. */
function CreateMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !ref.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const items: {
    to: AdminPath;
    label: string;
    hint: string;
    icon: typeof Inbox;
    search?: object;
  }[] = [
    {
      to: "/admin/blog",
      label: "Blog article",
      hint: "Write and publish",
      icon: PenLine,
      search: { new: 1 },
    },
    {
      to: "/admin/careers",
      label: "Job opening",
      hint: "Goes live on Careers",
      icon: BriefcaseBusiness,
      search: { new: 1 },
    },
    {
      to: "/admin/credentials",
      label: "License or credential",
      hint: "Shows on the website",
      icon: BadgeCheck,
      search: { new: 1 },
    },
    {
      to: "/admin/locations",
      label: "Office location",
      hint: "Adds a pin to every map",
      icon: MapPin,
      search: { new: "office" },
    },
  ];
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Create"
        className="lux-press inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-medium"
      >
        <Plus className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">Create</span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-[rgb(13_24_48/0.08)] bg-white/95 p-1.5 shadow-[0_24px_48px_-16px_rgb(13_24_48/0.35),inset_0_1px_0_white] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100"
        >
          {items.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              search={item.search as never}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-slate-50"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-brand/[0.07] text-brand">
                <item.icon className="size-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-medium text-slate-900">{item.label}</span>
                <span className="block text-xs text-slate-500">{item.hint}</span>
              </span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------- Command palette -- */

type PaletteItem = {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: typeof Inbox;
  run: () => void;
};

function CommandPalette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (to: AdminPath, search?: Record<string, number | string>) => () => {
      onClose();
      void navigate({ to, ...(search ? { search } : {}) } as never);
    };
    const open = (path: string) => () => {
      onClose();
      window.open(path, "_blank", "noreferrer");
    };
    return [
      {
        id: "new-job",
        group: "Actions",
        label: "Post a new job",
        hint: "Careers",
        icon: Plus,
        run: go("/admin/careers", { new: 1 }),
      },
      {
        id: "new-article",
        group: "Actions",
        label: "Write a blog article",
        hint: "Blog",
        icon: PenLine,
        run: go("/admin/blog", { new: 1 }),
      },
      {
        id: "new-credential",
        group: "Actions",
        label: "Add a license or credential",
        hint: "Licenses & Credentials",
        icon: BadgeCheck,
        run: go("/admin/credentials", { new: 1 }),
      },
      {
        id: "new-office",
        group: "Actions",
        label: "Add an office location",
        hint: "Locations",
        icon: MapPin,
        run: go("/admin/locations", { new: "office" }),
      },
      {
        id: "new-area",
        group: "Actions",
        label: "Add a service area",
        hint: "Locations",
        icon: MapPin,
        run: go("/admin/locations", { new: "area" }),
      },
      ...ALL_ITEMS.map((item) => ({
        id: item.to,
        group: "Command center",
        label: item.label,
        hint: `${item.hint} · G then ${item.key.toUpperCase()}`,
        icon: item.icon,
        run: go(item.to),
      })),
      ...searchItems.map((item) => ({
        id: `site-${item.path}`,
        group: "Website pages",
        label: item.title,
        hint: item.path,
        terms: item.keywords ?? "",
        icon: FileText,
        run: open(item.path),
      })),
    ];
  }, [navigate, onClose]);

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const found = terms.length
      ? items.filter((item) =>
          terms.every((term) =>
            `${item.label} ${item.hint} ${item.group} ${"terms" in item ? item.terms : ""}`
              .toLowerCase()
              .includes(term),
          ),
        )
      : items
          .filter((item) => item.group !== "Website pages")
          .concat(items.filter((item) => item.group === "Website pages").slice(0, 6));
    return found.slice(0, 40);
  }, [items, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  let lastGroup = "";
  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center p-3 pt-[12vh] sm:p-6 sm:pt-[14vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search the command center"
    >
      <button
        type="button"
        className="absolute inset-0 bg-[rgb(51_74_118/0.18)] backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close"
        tabIndex={-1}
      />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4">
          <Search className="size-5 text-slate-400" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onClose();
              else if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) => Math.min(results.length - 1, index + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              } else if (event.key === "Enter") {
                event.preventDefault();
                results[active]?.run();
              }
            }}
            placeholder="Search screens, actions and website pages…"
            aria-label="Search"
            className="h-14 flex-1 bg-transparent text-[0.98rem] text-slate-900 outline-none placeholder:text-slate-400"
          />
          <kbd className="hidden rounded border border-slate-200 px-1.5 py-0.5 text-[0.7rem] text-slate-500 sm:inline">
            Esc
          </kbd>
        </div>
        <ul ref={list} className="max-h-[55vh] overflow-y-auto p-2" role="listbox">
          {results.length ? (
            results.map((item, index) => {
              const header = item.group !== lastGroup ? item.group : null;
              lastGroup = item.group;
              return (
                <li key={item.id} role="none">
                  {header ? (
                    <p className="px-3 pb-1 pt-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-400 first:pt-1">
                      {header}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    data-index={index}
                    onMouseEnter={() => setActive(index)}
                    onClick={item.run}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left",
                      index === active ? "bg-mist-soft/80" : "hover:bg-slate-50",
                    )}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-brand ring-1 ring-slate-200">
                      <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-brand-ink">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs text-slate-500">{item.hint}</span>
                    </span>
                    {index === active ? (
                      <CornerDownLeft className="size-4 text-slate-400" aria-hidden="true" />
                    ) : item.group === "Website pages" ? (
                      <ExternalLink className="size-3.5 text-slate-300" aria-hidden="true" />
                    ) : null}
                  </button>
                </li>
              );
            })
          ) : (
            <li className="px-3 py-10 text-center text-sm text-slate-500">
              Nothing matches “{query}”.
            </li>
          )}
        </ul>
        <p className="flex items-center gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2 text-[0.72rem] text-slate-500">
          <Command className="size-3" aria-hidden="true" /> K or / to open anywhere · ↑↓ to move ·
          Enter to go · ? for every shortcut
        </p>
      </div>
    </div>
  );
}

/** A small sidebar footer control (collapse, shortcuts). */
function RailButton({
  onClick,
  label,
  text,
  children,
}: {
  onClick: () => void;
  label: string;
  text: string | null;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg text-[0.74rem] font-medium text-slate-500 transition-colors hover:bg-[var(--lux-accent-wash)] hover:text-[var(--lux-ink)] focus-visible:outline-2 focus-visible:outline-[var(--lux-accent-bright)]",
        text ? "flex-1 justify-center px-2" : "size-9 justify-center",
      )}
    >
      {children}
      {text}
    </button>
  );
}

const Key = ({ children }: { children: ReactNode }) => (
  <kbd className="lux-key inline-grid min-w-6 place-items-center rounded-md px-1.5 py-0.5 font-sans text-[0.72rem] font-semibold text-slate-700">
    {children}
  </kbd>
);

/** Every keyboard shortcut in the Command Center. */
function ShortcutSheet({ onClose }: { onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      trapTab(event, sheet.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, []);
  const general: [ReactNode, string][] = [
    [
      <>
        <Key>⌘</Key> <Key>K</Key>
      </>,
      "Search and jump anywhere",
    ],
    [<Key key="/">/</Key>, "Search"],
    [<Key key="[">[</Key>, "Collapse or expand the sidebar"],
    [<Key key="?">?</Key>, "This list"],
    [<Key key="esc">Esc</Key>, "Close a panel, drawer or dialog"],
    [
      <>
        <Key>J</Key> <Key>K</Key>
      </>,
      "Next or previous lead (Leads list)",
    ],
  ];
  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-[rgb(51_74_118/0.18)] backdrop-blur-[3px] animate-in fade-in duration-150"
      />
      <div
        ref={sheet}
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-[0_32px_64px_-24px_rgb(13_24_48/0.45),0_0_0_1px_rgb(13_24_48/0.08)] animate-in fade-in zoom-in-95 duration-150"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-[0.95rem] font-semibold text-[var(--lux-ink)]">
            <Keyboard className="size-4 text-[var(--lux-accent-bright)]" aria-hidden="true" />
            Keyboard shortcuts
          </h2>
          <button
            ref={close}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="grid max-h-[70vh] gap-6 overflow-y-auto p-5 sm:grid-cols-2">
          <section>
            <h3 className="mb-2 text-[0.72rem] font-semibold text-slate-500">Go to</h3>
            <ul className="space-y-1.5">
              {ALL_ITEMS.map((item) => (
                <li
                  key={item.to}
                  className="flex items-center justify-between gap-3 text-[0.84rem]"
                >
                  <span className="flex min-w-0 items-center gap-2 text-slate-700">
                    <item.icon className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-[0.7rem] text-slate-400">
                    <Key>G</Key> then <Key>{item.key.toUpperCase()}</Key>
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-2 text-[0.72rem] font-semibold text-slate-500">Anywhere</h3>
            <ul className="space-y-2">
              {general.map(([keys, text]) => (
                <li key={text} className="flex items-center justify-between gap-3 text-[0.84rem]">
                  <span className="text-slate-700">{text}</span>
                  <span className="flex shrink-0 items-center gap-1">{keys}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
