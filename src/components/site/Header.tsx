import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { ArrowRight, ArrowUpRight, ChevronDown, Mail, Phone } from "@/components/site/icons";

import {
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  SERVICE_REQUEST_URL,
  INFO_EMAIL,
  OFFICE_PHONE,
  OFFICE_TEL,
  divisions,
  searchItems,
  type SitePath,
} from "@/data/site";
import { cn } from "@/lib/utils";
import { markets } from "@/data/markets";
import { serviceLineDescription, serviceLineKeywords, serviceLines } from "@/data/service-lines";
import { coreCapabilities } from "@/data/company";
import { pillars } from "./pillars";
import { AccessibilityButton } from "./AccessibilityButton";
import { ReviewModeHost } from "@/components/review/ReviewModeButton";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { EmergencyBanner } from "./Shared";
import { getPublicSettings } from "@/lib/admin-api";
import { inPlacement } from "@/lib/credentials/model";
import { useCredentials } from "./credentials/context";
import { trackEvent } from "@/lib/analytics";
import { useQuery } from "@tanstack/react-query";

/** Top-level nav link; styles live in styles.css (.nav-link). */
const navLinkClass = "nav-link";
const activeNavClass = "text-brand after:scale-x-100";

type MenuId = "about" | "divisions" | "markets" | "capabilities";

type DialogModules = {
  panel: typeof import("./AccessibilityPanel");
  request: typeof import("./ServiceRequestDialog");
};
let dialogModules: Promise<DialogModules> | null = null;
const loadDialogs = () =>
  (dialogModules ??= Promise.all([
    import("./AccessibilityPanel"),
    import("./ServiceRequestDialog"),
  ]).then(([panel, request]) => ({ panel, request })));

/**
 * The accessibility panel and the Service Request dialog, loaded off the
 * critical path: once the page is idle, or immediately when a visitor asks
 * for one first (a Jobber link, the accessibility button, Alt + A). That
 * early request is remembered and the dialog opens as soon as it arrives.
 */
function DeferredDialogs() {
  const [modules, setModules] = useState<DialogModules | null>(null);
  const [wanted, setWanted] = useState<{
    a11y: boolean;
    request: HTMLElement | true | null;
  }>({ a11y: false, request: null });

  useEffect(() => {
    if (modules) return;
    let cancelled = false;
    const load = () =>
      void loadDialogs().then((loaded) => {
        if (!cancelled) setModules(loaded);
      });
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.location.pathname.startsWith("/admin")) return;
      const link = (event.target as HTMLElement | null)?.closest("a");
      if (!link || link.hasAttribute("data-ras-direct")) return;
      if (!(link.getAttribute("href") ?? "").includes("clienthub.getjobber.com")) return;
      event.preventDefault();
      setWanted((current) => ({ ...current, request: link }));
      load();
    };
    const onRequest = () => {
      setWanted((current) => ({ ...current, request: true }));
      load();
    };
    // Pointing at or touching a Request Service link: load the dialog and
    // have it prepare Jobber's form right away (see ServiceRequestDialog).
    const onIntent = (event: Event) => {
      const link = (event.target as HTMLElement | null)?.closest?.("a");
      if (!link || !(link.getAttribute("href") ?? "").includes("clienthub.getjobber.com")) return;
      (window as unknown as { rasRequestWarm?: boolean }).rasRequestWarm = true;
      load();
    };
    const onA11y = () => {
      setWanted((current) => ({ ...current, a11y: true }));
      load();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey && !event.metaKey && !event.ctrlKey && event.code === "KeyA") {
        event.preventDefault();
        onA11y();
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", onIntent, { passive: true });
    document.addEventListener("touchstart", onIntent, { passive: true });
    document.addEventListener("focusin", onIntent);
    window.addEventListener("ras-request-open", onRequest);
    window.addEventListener("ras-a11y-open", onA11y);
    window.addEventListener("keydown", onKey);
    const hasIdle = typeof window.requestIdleCallback === "function";
    const idle = hasIdle
      ? window.requestIdleCallback(load, { timeout: 4000 })
      : window.setTimeout(load, 2500);
    return () => {
      cancelled = true;
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerover", onIntent);
      document.removeEventListener("touchstart", onIntent);
      document.removeEventListener("focusin", onIntent);
      window.removeEventListener("ras-request-open", onRequest);
      window.removeEventListener("ras-a11y-open", onA11y);
      window.removeEventListener("keydown", onKey);
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [modules]);

  if (!modules) return null;
  const { AccessibilityPanel } = modules.panel;
  const { ServiceRequestDialog } = modules.request;
  return (
    <>
      <AccessibilityPanel defaultOpen={wanted.a11y} />
      <ServiceRequestDialog initialSource={wanted.request} />
    </>
  );
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const headerRef = useRef<HTMLElement>(null);

  // Publish the sticky header's height so in-page navigation can dock beneath it.
  useEffect(() => {
    const node = headerRef.current;
    if (!node) return;
    const publish = () =>
      document.documentElement.style.setProperty(
        "--header-h",
        `${Math.round(node.getBoundingClientRect().height)}px`,
      );
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Close every overlay whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
    setOpenMenu(null);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Global shortcuts: Escape closes overlays, ⌘K / Ctrl+K or "/" opens search.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMenuOpen(false);
        setOpenMenu(null);
        return;
      }
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable=true]");
      if (
        (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" && !typing)
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [openMenu]);

  // Lock page scrolling while the mobile menu or search is open (shared lock).
  useEffect(() => {
    if (menuOpen) lockScroll("mobile-menu");
    else unlockScroll("mobile-menu");
    return () => unlockScroll("mobile-menu");
  }, [menuOpen]);
  useEffect(() => {
    if (searchOpen) lockScroll("search");
    else unlockScroll("search");
    return () => unlockScroll("search");
  }, [searchOpen]);

  // Opening Request Service closes every header overlay first.
  useEffect(() => {
    const closeAll = () => {
      setMenuOpen(false);
      setSearchOpen(false);
      setOpenMenu(null);
    };
    window.addEventListener("ras-request-opened", closeAll);
    return () => window.removeEventListener("ras-request-opened", closeAll);
  }, []);

  const hover = (id: MenuId) => ({
    onMouseEnter: () => {
      window.clearTimeout(closeTimer.current);
      setOpenMenu(id);
    },
    onMouseLeave: () => {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(() => setOpenMenu(null), 160);
    },
  });

  const aboutActive = pathname === "/about-us" || pathname === "/why-choose-us";
  const divisionsActive = pathname.startsWith("/divisions");

  return (
    <>
      <ReviewModeHost />
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-50 border-b bg-white transition-shadow duration-300",
          scrolled ? "border-border shadow-header" : "border-transparent",
        )}
      >
        <EmergencyBanner />
        <DeferredDialogs />
        <AnnouncementBar />
        <div
          className={cn(
            // A fixed height: the header never resizes on scroll, so the page
            // underneath never shifts.
            "header-main site-container grid h-[4.5rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 lg:h-20 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-8",
          )}
        >
          <Link to="/" aria-label="Right Angle Solutions home" className="shrink-0">
            <img
              src="/brand/ras-logo.svg"
              alt="RAS — Right Angle Solutions"
              width={176}
              height={87}
              className="h-11 w-auto lg:h-[3.4rem]"
            />
          </Link>

          <nav
            ref={navRef}
            aria-label="Main navigation"
            className="hidden items-center justify-center gap-6 lg:flex xl:gap-7 min-[90rem]:gap-8"
          >
            <NavDropdown
              id="about"
              label="About"
              to="/about-us"
              open={openMenu === "about"}
              active={aboutActive}
              onToggle={() => setOpenMenu((current) => (current === "about" ? null : "about"))}
              hover={hover("about")}
              onClose={() => setOpenMenu(null)}
            >
              <MegaMenu
                group="About RAS"
                columns={2}
                pathname={pathname}
                items={[
                  {
                    to: "/about-us",
                    title: "Who We Are",
                    text: "Our story, mission, values and leadership—and the long-term partner we’ve become.",
                  },
                  {
                    to: "/why-choose-us",
                    title: "Why Choose Us",
                    text: "Safety, credentials, client testimonials and the coverage behind every project.",
                  },
                ]}
                quick={{
                  label: "Quick links",
                  columns: 2,
                  links: [
                    { to: "/about-us", hash: "values", label: "Our values" },
                    { to: "/about-us", hash: "leadership", label: "Leadership" },
                    { to: "/why-choose-us", hash: "testimonials", label: "Client testimonials" },
                    { to: "/careers", label: "Careers" },
                  ],
                }}
                summary="More than a contractor—a long-term partner for the most demanding organizations."
                all={{ to: "/about-us", label: "About RAS" }}
              />
            </NavDropdown>

            <NavDropdown
              id="divisions"
              label="Divisions"
              to="/divisions"
              open={openMenu === "divisions"}
              active={divisionsActive}
              onToggle={() =>
                setOpenMenu((current) => (current === "divisions" ? null : "divisions"))
              }
              hover={hover("divisions")}
              onClose={() => setOpenMenu(null)}
            >
              <MegaMenu
                group="Our divisions"
                columns={3}
                pathname={pathname}
                items={pillars.map((pillar) => ({
                  to: pillar.path,
                  title: pillar.title,
                  text: pillar.lines.join(" "),
                }))}
                quick={{
                  label: "Explore",
                  links: [
                    {
                      to: "/divisions",
                      hash: "one-partner",
                      label: "How our divisions work together",
                    },
                    { to: "/divisions", hash: "division-detail", label: "Compare divisions" },
                    { to: "/divisions", hash: "markets", label: "Markets each division serves" },
                    { to: "/capabilities", label: "Core capabilities" },
                  ],
                }}
                summary="Six divisions. One accountable partner—built to solve complex challenges."
                all={{ to: "/divisions", label: "All divisions" }}
              />
            </NavDropdown>

            <NavDropdown
              id="markets"
              label="Markets"
              to="/markets"
              open={openMenu === "markets"}
              active={pathname.startsWith("/markets")}
              onToggle={() => setOpenMenu((current) => (current === "markets" ? null : "markets"))}
              hover={hover("markets")}
              onClose={() => setOpenMenu(null)}
            >
              <MegaMenu
                group="Markets we serve"
                columns={2}
                pathname={pathname}
                items={markets.map((market) => ({
                  to: market.path,
                  title: market.title,
                  text: market.card.summary,
                  meta: market.tagline.replace(/\.$/, ""),
                }))}
                quick={{
                  label: "Explore",
                  links: [
                    { to: "/markets", hash: "industries", label: "Industries we serve" },
                    { to: "/markets", hash: "proven-results", label: "Proven results" },
                    { to: "/contact", hash: "offices", label: "Nationwide coverage" },
                    {
                      to: "/capabilities",
                      hash: "company-information",
                      label: "Government contracting",
                    },
                  ],
                }}
                summary="Solutions for a more resilient tomorrow—from federal installations to active plants."
                all={{ to: "/markets", label: "All markets" }}
              />
            </NavDropdown>

            <NavDropdown
              id="capabilities"
              label="Capabilities"
              to="/capabilities"
              open={openMenu === "capabilities"}
              active={pathname.startsWith("/capabilities")}
              onToggle={() =>
                setOpenMenu((current) => (current === "capabilities" ? null : "capabilities"))
              }
              hover={hover("capabilities")}
              onClose={() => setOpenMenu(null)}
            >
              <MegaMenu
                group="Core capabilities"
                columns={2}
                pathname={pathname}
                items={coreCapabilities.map((capability) => ({
                  to: capability.path,
                  title: capability.title,
                  text: capability.summary,
                }))}
                quick={{
                  label: "Contracting",
                  links: [
                    {
                      to: "/capabilities",
                      hash: "company-information",
                      label: "Company information",
                    },
                    {
                      to: "/why-choose-us",
                      hash: "credentials",
                      label: "Licenses, registrations & NAICS",
                    },
                    { to: "/capabilities", hash: "past-performance", label: "Past performance" },
                    {
                      to: "/capabilities",
                      hash: "core-capabilities",
                      label: "All eight capabilities",
                    },
                    { href: SERVICE_REQUEST_URL, label: "Request service" },
                  ],
                }}
                summary="Self-performed services, contract-ready for active operational environments."
                all={{ to: "/capabilities", label: "All capabilities" }}
              />
            </NavDropdown>
            <Link
              to="/careers"
              className={navLinkClass}
              activeProps={{ className: activeNavClass }}
            >
              Careers
            </Link>
            <Link
              to="/contact"
              className={navLinkClass}
              activeProps={{ className: activeNavClass }}
            >
              Contact
            </Link>
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <Link
              to="/why-choose-us"
              className="mr-3 hidden border-l-2 border-brand/70 py-1 pl-5 font-display text-[0.86rem] font-semibold uppercase leading-[1.3] tracking-[0.06em] text-foreground transition-colors hover:text-brand 2xl:block"
            >
              People.
              <br />
              Solutions.
              <br />A stronger tomorrow.
            </Link>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search this website (⌘K)"
              title="Search (⌘K)"
              className="grid size-11 place-items-center rounded-full text-foreground transition-colors hover:bg-mist-soft hover:text-brand"
            >
              <Search className="size-[1.35rem]" strokeWidth={2.2} aria-hidden="true" />
            </button>
            <AccessibilityButton className="size-11 text-brand-ink transition-colors hover:text-brand" />
            <a
              href={SERVICE_REQUEST_URL}
              target="_blank"
              rel="noreferrer"
              className="group ml-2 hidden min-h-11 items-center gap-2 whitespace-nowrap rounded-sm bg-brand px-5 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-primary-foreground shadow-[0_10px_24px_-14px_var(--brand)] transition-colors hover:bg-primary-hover xl:inline-flex"
            >
              Request Service
              <ArrowUpRight
                className="size-3.5 transition-transform group-hover:-translate-y-px group-hover:translate-x-px"
                aria-hidden="true"
              />
            </a>
          </div>

          <div className="flex items-center gap-0.5 lg:hidden">
            <AccessibilityButton className="size-11 text-brand-ink transition-colors hover:text-brand" />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search this website"
              className="grid size-11 place-items-center rounded-full text-brand-ink transition-colors hover:bg-mist-soft"
            >
              <Search className="size-[1.3rem]" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              className="group relative grid size-11 place-items-center rounded-full text-brand-ink transition-colors hover:bg-mist-soft"
            >
              <span className="relative block h-3.5 w-6" aria-hidden="true">
                <span
                  className={cn(
                    "absolute left-0 h-[2px] w-6 rounded-full bg-current transition-all duration-300",
                    menuOpen ? "top-1.5 rotate-45" : "top-0",
                  )}
                />
                <span
                  className={cn(
                    "absolute left-0 top-1.5 h-[2px] rounded-full bg-current transition-all duration-300",
                    menuOpen ? "w-0 opacity-0" : "w-4 opacity-100",
                  )}
                />
                <span
                  className={cn(
                    "absolute left-0 h-[2px] w-6 rounded-full bg-current transition-all duration-300",
                    menuOpen ? "top-1.5 -rotate-45" : "top-3",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? <MobileMenu pathname={pathname} onClose={() => setMenuOpen(false)} /> : null}
      {searchOpen ? <SearchDialog onClose={() => setSearchOpen(false)} /> : null}
    </>
  );
}

type MobileGroup = "about" | "divisions" | "markets" | "capabilities";

/**
 * Keeps Tab and Shift+Tab inside a modal (menu, search) so keyboard users
 * can't land on the page hidden behind it, and returns focus to whatever
 * opened it when it closes.
 */
function useFocusTrap(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const onKeyDown = (event: KeyboardEvent) => {
      const root = ref.current;
      if (event.key !== "Tab" || !root) return;
      const focusable = [
        ...root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (event.shiftKey ? active === first || !root.contains(active) : active === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (!root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [ref]);
}

/**
 * Full-screen mobile navigation that always fits the viewport (no scrolling):
 * a primary panel of large rows, drill-down panels for Divisions, Markets and
 * Capabilities, and the two key actions pinned to the bottom.
 */
function MobileMenu({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const [group, setGroup] = useState<MobileGroup | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useFocusTrap(rootRef);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  const groups: Record<
    MobileGroup,
    {
      label: string;
      links: {
        to: SitePath;
        hash?: string;
        label: string;
        meta?: string;
      }[];
      all: { to: SitePath; label: string };
    }
  > = {
    about: {
      label: "About",
      links: [
        { to: "/about-us", label: "Who We Are", meta: "Our story, mission and leadership" },
        {
          to: "/why-choose-us",
          label: "Why Choose Us",
          meta: "Safety, credentials and testimonials",
        },
      ],
      all: { to: "/about-us", label: "About RAS" },
    },
    divisions: {
      label: "Divisions",
      links: divisions.map((division) => ({
        to: division.path,
        label: division.title,
        meta: division.lines.join(" "),
      })),
      all: { to: "/divisions", label: "All divisions" },
    },
    markets: {
      label: "Markets",
      links: markets.map((market) => ({
        to: market.path,
        label: market.title,
        meta: market.tagline,
      })),
      all: { to: "/markets", label: "All markets" },
    },
    capabilities: {
      label: "Capabilities",
      links: coreCapabilities.map((capability) => ({
        to: capability.path,
        label: capability.title,
      })),
      all: { to: "/capabilities", label: "All capabilities" },
    },
  };

  const primary: (
    | { kind: "group"; id: MobileGroup; label: string; active: boolean }
    | { kind: "link"; to: SitePath; label: string }
    | { kind: "external"; href: string; label: string }
  )[] = [
    {
      kind: "group",
      id: "about",
      label: "About Us",
      active: pathname === "/about-us" || pathname === "/why-choose-us",
    },
    {
      kind: "group",
      id: "divisions",
      label: "Divisions",
      active: pathname.startsWith("/divisions"),
    },
    { kind: "group", id: "markets", label: "Markets", active: pathname.startsWith("/markets") },
    {
      kind: "group",
      id: "capabilities",
      label: "Capabilities",
      active: pathname.startsWith("/capabilities"),
    },
    { kind: "link", to: "/careers", label: "Careers" },
    { kind: "link", to: "/contact", label: "Contact" },
  ];

  const rowClass =
    "group flex h-full min-h-11 w-full items-center gap-4 text-left font-display text-[clamp(1.15rem,4.6vw,1.45rem)] font-semibold uppercase tracking-[0.05em] text-brand-ink transition-colors active:text-brand";
  const current = group ? groups[group] : null;
  const badges = inPlacement(useCredentials().items, "menu_badges").filter((item) => item.logoUrl);

  return (
    <div
      ref={rootRef}
      id="mobile-nav"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      className="fixed inset-0 z-[80] flex h-[100dvh] flex-col bg-white animate-in fade-in duration-200 lg:hidden"
    >
      {/* Top row */}
      <div className="site-container flex h-16 shrink-0 items-center justify-between border-b border-border">
        <Link to="/" onClick={onClose} aria-label="Right Angle Solutions home">
          <img
            src="/brand/ras-logo.svg"
            alt="RAS — Right Angle Solutions"
            width={176}
            height={87}
            className="h-11 w-auto"
          />
        </Link>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="grid size-11 place-items-center rounded-full border border-border text-brand-ink transition-colors hover:bg-mist-soft"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Panels */}
      <nav
        aria-label="Mobile navigation"
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        {current && group ? (
          <div
            key={group}
            className="site-container flex h-full flex-col animate-in slide-in-from-right-6 fade-in duration-200"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 pb-1 pt-3">
              <button
                type="button"
                onClick={() => setGroup(null)}
                className="-ml-2 inline-flex min-h-11 items-center gap-1.5 px-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
              >
                <ChevronLeft className="size-4" aria-hidden="true" /> Menu
              </button>
              <Link
                to={current.all.to}
                onClick={onClose}
                className="inline-flex min-h-11 items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
              >
                {current.all.label} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="shrink-0 font-display text-[1.7rem] font-bold uppercase leading-none tracking-[0.02em] text-brand-ink">
              {current.label}
            </p>
            <ul className="mt-3 flex min-h-0 flex-1 flex-col divide-y divide-border border-t border-border pb-3">
              {current.links.map((link) => {
                const active = pathname === link.to && !link.hash;
                return (
                  <li
                    key={`${link.to}#${link.hash ?? ""}`}
                    className="flex max-h-[5.25rem] min-h-11 flex-1"
                  >
                    <Link
                      to={link.to}
                      {...(link.hash ? { hash: link.hash } : {})}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex w-full items-center py-1.5 pl-4 transition-colors active:bg-mist-soft/50",
                        active
                          ? "text-brand before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-brand"
                          : "text-brand-ink",
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[1.12rem] font-semibold uppercase leading-tight tracking-[0.04em]">
                          {link.label}
                        </span>
                        {link.meta ? (
                          <span className="mt-0.5 block truncate text-[0.95rem] text-foreground">
                            {link.meta}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="site-container flex h-full flex-col animate-in fade-in duration-200">
            <ul className="flex min-h-0 flex-1 flex-col divide-y divide-border py-1">
              {primary.map((item, index) => {
                const active =
                  item.kind === "group"
                    ? item.active
                    : item.kind === "link" && pathname === item.to;
                return (
                  <li key={item.label} className="flex max-h-20 min-h-11 flex-1">
                    {item.kind === "group" ? (
                      <button
                        type="button"
                        onClick={() => setGroup(item.id)}
                        className={cn(rowClass, active && "text-brand")}
                      >
                        <span className="flex-1">{item.label}</span>
                        <ChevronRight
                          className="size-5 shrink-0 text-brand/60"
                          aria-hidden="true"
                        />
                      </button>
                    ) : item.kind === "link" ? (
                      <Link
                        to={item.to}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={cn(rowClass, active && "text-brand")}
                      >
                        <span className="flex-1">{item.label}</span>
                      </Link>
                    ) : (
                      <a href={item.href} target="_blank" rel="noreferrer" className={rowClass}>
                        <span className="flex-1">{item.label}</span>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
            {/* Credentials — only when the screen has room to spare. */}
            {badges.length ? (
              <Link
                to="/why-choose-us"
                hash="credentials"
                onClick={onClose}
                className="mb-4 mt-2 hidden shrink-0 rounded-sm border border-border bg-tint px-4 py-3.5 [@media(min-height:780px)]:block"
              >
                <span className="block font-display text-[0.86rem] font-semibold uppercase tracking-[0.2em] text-brand">
                  Licensed &amp; trained · 17+ years · 24/7/365
                </span>
                <span className="mt-3 grid grid-cols-4 items-center gap-3">
                  {badges.map((badge) => (
                    <img
                      key={badge.id}
                      src={badge.logoUrl}
                      alt={badge.logoAlt || badge.name}
                      className="mx-auto max-h-8 w-auto max-w-full object-contain"
                    />
                  ))}
                </span>
              </Link>
            ) : null}
          </div>
        )}
      </nav>

      {/* Actions */}
      <div className="shrink-0 border-t border-border bg-tint pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3">
        <div className="site-container grid grid-cols-2 gap-2.5">
          <a
            href={SERVICE_REQUEST_URL}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-3 font-display text-[0.88rem] font-semibold uppercase tracking-[0.12em] text-primary-foreground"
          >
            Request Service <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
          </a>
          <a
            href={EMERGENCY_TEL}
            className="flex min-h-12 flex-col items-center justify-center rounded-sm bg-safety-red px-3 text-white"
          >
            <span className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.2em] text-white/85">
              24/7 Emergency
            </span>
            <span className="whitespace-nowrap font-display text-[1.06rem] font-bold leading-tight tracking-[0.03em]">
              {EMERGENCY_PHONE}
            </span>
          </a>
        </div>
        <p className="site-container mt-2.5 flex items-center justify-between gap-3 text-[0.88rem] text-muted-foreground">
          <a
            href={OFFICE_TEL}
            className="inline-flex min-h-8 items-center gap-1.5 font-semibold text-brand-ink"
          >
            <Phone className="size-3.5 text-brand" aria-hidden="true" /> Office {OFFICE_PHONE}
          </a>
          <a
            href={`mailto:${INFO_EMAIL}`}
            className="inline-flex min-h-8 items-center gap-1.5 font-semibold text-brand-ink"
          >
            <Mail className="size-3.5 text-brand" aria-hidden="true" /> Email us
          </a>
        </p>
      </div>
    </div>
  );
}

function NavDropdown({
  id,
  label,
  to,
  open,
  active,
  onToggle,
  onClose,
  hover,
  children,
}: {
  id: MenuId;
  label: string;
  to: SitePath;
  open: boolean;
  active: boolean;
  onToggle: () => void;
  onClose: () => void;
  hover: { onMouseEnter: () => void; onMouseLeave: () => void };
  children: ReactNode;
}) {
  // The panel's links are built the first time it opens (hover, focus or
  // tap) and then kept. They're left out of the server HTML on purpose: the
  // footer carries the same links for crawlers, and every page's HTML is
  // ~25 KB lighter (faster first paint, better text-to-HTML ratio).
  const [built, setBuilt] = useState(false);
  useEffect(() => {
    if (open) setBuilt(true);
  }, [open]);
  return (
    <div {...hover} className="flex items-center">
      <Link
        to={to}
        className={cn(navLinkClass, (open || active) && activeNavClass)}
        onFocus={hover.onMouseEnter}
      >
        {label}
      </Link>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-label={`${open ? "Close" : "Open"} ${label} menu`}
        onClick={onToggle}
        className="-mr-1 ml-0.5 grid size-7 place-items-center rounded-full text-foreground transition-colors hover:bg-mist-soft hover:text-brand"
      >
        <ChevronDown
          className={cn("size-4 transition-transform duration-200", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      {/* Full-width mega panel, anchored to the sticky header. */}
      <div
        id={`${id}-menu`}
        // Any link chosen in the panel closes the menu at once.
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) onClose();
        }}
        className={cn(
          "absolute inset-x-0 top-full transition-[opacity,transform,visibility] duration-200 ease-out",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1.5 opacity-0",
        )}
      >
        <div className="relative border-t border-border bg-white shadow-[0_28px_56px_-24px_rgb(15_25_55/0.4)]">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-brand" aria-hidden="true" />
          {built || open ? children : null}
        </div>
      </div>
      {/* A soft dim over the page keeps attention on the open menu. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-0 top-[var(--header-h,7.5rem)] -z-10 bg-navy-deep/25 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

type MegaItem = {
  title: string;
  text: string;
  to?: SitePath;
  hash?: string;
  href?: string;
  meta?: string;
};

type MegaLink = { label: string; to?: SitePath; hash?: string; href?: string };

/**
 * Desktop mega menu — text only, built for scanning. Main area: the section's
 * pages as clear, generous links (title + one-line description). Optional
 * right column: a tinted "quick links" list. Optional footer: a one-line
 * summary and a "view all" button.
 */
function MegaMenu({
  group,
  items,
  columns,
  quick,
  summary,
  all,
  pathname,
}: {
  group: string;
  items: MegaItem[];
  columns: 2 | 3;
  /** Two columns suits a short list beside a short menu (About). */
  quick?: { label: string; links: MegaLink[]; columns?: 2 };
  summary?: string;
  all?: { to: SitePath; label: string };
  pathname: string;
}) {
  const heading =
    "flex items-center gap-3 font-display text-[0.88rem] font-semibold uppercase tracking-[0.2em] text-brand";
  return (
    <>
      <div
        className={cn(
          "site-container grid gap-8 py-6 xl:gap-12",
          quick &&
            (quick.columns === 2
              ? "grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_27rem]"
              : "grid-cols-[minmax(0,1fr)_15rem] xl:grid-cols-[minmax(0,1fr)_17rem]"),
        )}
      >
        <div className="min-w-0">
          <p className={heading}>
            <span className="h-0.5 w-6 bg-brand" aria-hidden="true" />
            {group}
          </p>
          <ul
            className={cn(
              "mt-3 grid gap-x-4 gap-y-1",
              columns === 3 ? "grid-cols-3" : "grid-cols-2",
              !quick && "max-w-4xl",
            )}
          >
            {items.map((item) => {
              const current = Boolean(item.to && pathname === item.to && !item.hash);
              const body = (
                <>
                  <span
                    className={cn(
                      "absolute inset-y-3 left-0 w-[3px] rounded-full bg-brand transition-opacity duration-200",
                      current
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      "block font-display text-[1.12rem] font-semibold uppercase leading-tight tracking-[0.04em] transition-colors",
                      current ? "text-brand" : "text-brand-ink group-hover:text-brand",
                    )}
                  >
                    {item.title}
                  </span>
                  <span className="mt-1 block text-[1rem] leading-snug text-foreground">
                    {item.text}
                  </span>
                  {item.meta ? (
                    <span className="mt-1.5 block text-[0.88rem] font-semibold text-brand">
                      {item.meta}
                    </span>
                  ) : null}
                </>
              );
              const className = cn(
                "group relative block h-full rounded-md py-3 pl-5 pr-4 outline-offset-2 transition-colors duration-200",
                current ? "bg-tint" : "hover:bg-tint focus-visible:bg-tint",
              );
              return (
                <li key={`${item.title}-${item.hash ?? ""}`}>
                  {item.href ? (
                    <a href={item.href} target="_blank" rel="noreferrer" className={className}>
                      {body}
                    </a>
                  ) : (
                    <Link
                      to={item.to!}
                      {...(item.hash ? { hash: item.hash } : {})}
                      aria-current={current ? "page" : undefined}
                      className={className}
                    >
                      {body}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {quick ? (
          <nav
            aria-label={`${group}: quick links`}
            className="self-start rounded-lg border border-border bg-tint px-5 py-4"
          >
            <p className={heading}>
              <span className="h-0.5 w-6 bg-brand" aria-hidden="true" />
              {quick.label}
            </p>
            <ul
              className={cn(
                "mt-2",
                quick.columns === 2
                  ? "grid grid-cols-2 gap-x-6 [&>li]:border-b [&>li]:border-border [&>li:nth-last-child(-n+2)]:border-b-0"
                  : "divide-y divide-border",
              )}
            >
              {quick.links.map((link) => {
                const className =
                  "flex min-h-11 items-center text-[1.04rem] font-medium text-brand-ink underline-offset-4 transition-colors hover:text-brand hover:underline";
                return (
                  <li key={link.label}>
                    {link.href ? (
                      <a href={link.href} target="_blank" rel="noreferrer" className={className}>
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        to={link.to!}
                        {...(link.hash ? { hash: link.hash } : {})}
                        className={className}
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
      </div>

      {summary && all ? (
        <div className="border-t border-border bg-tint">
          <div className="site-container flex items-center justify-between gap-6 py-3">
            <p className="flex min-w-0 items-center gap-3 text-[1rem] text-foreground">
              <span className="h-4 w-0.5 shrink-0 bg-brand" aria-hidden="true" />
              {summary}
            </p>
            <Link
              to={all.to}
              className="inline-flex min-h-10 shrink-0 items-center rounded-sm bg-brand px-5 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-primary-hover"
            >
              {all.label}
            </Link>
          </div>
        </div>
      ) : null}
    </>
  );
}

/**
 * Everything the site search covers: the core pages plus every service-line
 * page (/divisions/…/…), so a search for a specific service lands on its own
 * page rather than only its division.
 */
const SEARCH_INDEX = [
  ...searchItems,
  ...serviceLines.map((line) => ({
    title: line.capability.title,
    description: `${line.division.title} division. ${serviceLineDescription(line)}`,
    path: line.path as SitePath,
    keywords: serviceLineKeywords(line).join(" "),
  })),
];

/** Best matches first: every term in the title, then terms that start a title word. */
function rankSearch(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return searchItems.slice(0, 8);
  return SEARCH_INDEX.map((item, order) => {
    const title = item.title.toLowerCase();
    const haystack = `${title} ${item.description} ${item.keywords ?? ""}`.toLowerCase();
    if (!terms.every((term) => haystack.includes(term))) return null;
    const score =
      (terms.every((term) => title.includes(term)) ? 4 : 0) +
      terms.filter((term) => new RegExp(`(^|[^a-z])${term.replace(/[^a-z0-9]/g, "")}`).test(title))
        .length;
    return { item, score, order };
  })
    .filter((hit) => hit !== null)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((hit) => hit.item);
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();

  const results = useMemo(() => rankSearch(query), [query]);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);

  useEffect(() => setActiveIndex(0), [query]);

  // Report what people searched for (once, when the search closes) so the
  // dashboard can show what visitors look for — including what they can't find.
  const lastQuery = useRef("");
  lastQuery.current = query;
  useEffect(
    () => () => {
      if (lastQuery.current.trim().length >= 2) trackEvent("search", lastQuery.current.trim());
    },
    [],
  );

  const go = (index: number) => {
    const item = results[index];
    if (!item) return;
    onClose();
    void navigate({ to: item.path });
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[70] overflow-y-auto bg-navy-deep/85 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-search-title"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <div className="mx-auto mt-[10vh] w-full max-w-3xl overflow-hidden rounded-sm border-t-4 border-brand bg-card shadow-card animate-in slide-in-from-top-2 duration-200">
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-7">
          <div>
            <p className="eyebrow">Find your solution</p>
            <h2 id="site-search-title" className="display-title mt-1 text-[2.05rem]">
              Search RAS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="grid size-11 shrink-0 place-items-center rounded-sm hover:bg-accent"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="p-5 sm:p-7">
          <label htmlFor="site-search" className="sr-only">
            Search pages and services
          </label>
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="site-search"
              autoFocus
              autoComplete="off"
              role="combobox"
              aria-expanded="true"
              aria-controls="site-search-results"
              aria-activedescendant={
                results[activeIndex] ? `search-result-${activeIndex}` : undefined
              }
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActiveIndex((index) => Math.min(index + 1, results.length - 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveIndex((index) => Math.max(index - 1, 0));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  go(activeIndex);
                }
              }}
              placeholder="Search services, divisions, or company information"
              className="form-field pl-12 text-lg"
            />
          </div>
          <div className="mt-5 max-h-[45vh] overflow-y-auto">
            {results.length ? (
              <ul id="site-search-results" role="listbox" className="divide-y divide-border">
                {results.map((item, index) => (
                  <li
                    key={item.path}
                    id={`search-result-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                  >
                    <Link
                      to={item.path}
                      onClick={onClose}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={cn(
                        "group flex items-center justify-between gap-5 px-3 py-4 transition-colors",
                        index === activeIndex && "bg-mist-soft/60",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block font-display text-xl font-semibold uppercase text-foreground group-hover:text-brand">
                          {item.title}
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                      <ArrowRight className="size-5 shrink-0 text-brand transition-transform group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-10 text-center">
                <p className="font-display text-2xl font-semibold uppercase">No matching pages</p>
                <p className="mt-2 text-muted-foreground">Try “water,” “safety,” or “contact.”</p>
              </div>
            )}
          </div>
          <p className="mt-4 hidden text-xs text-muted-foreground sm:block">
            <kbd className="rounded-sm border border-border px-1.5 py-0.5 font-sans">↑</kbd>{" "}
            <kbd className="rounded-sm border border-border px-1.5 py-0.5 font-sans">↓</kbd> to
            navigate ·{" "}
            <kbd className="rounded-sm border border-border px-1.5 py-0.5 font-sans">Enter</kbd> to
            open ·{" "}
            <kbd className="rounded-sm border border-border px-1.5 py-0.5 font-sans">Esc</kbd> to
            close
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Site-wide announcement, managed in /admin › Website & SEO › Site banner. Dismissal is remembered
 * per message for the browser session.
 */
function AnnouncementBar() {
  const { data } = useQuery({
    queryKey: ["public-settings"],
    queryFn: () => getPublicSettings(),
    staleTime: 60_000,
  });
  const announcement = data?.announcement;
  const key = announcement ? `ras-announcement:${announcement.text}` : "";
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => {
    if (!key) return;
    try {
      setDismissed(sessionStorage.getItem(key) === "1");
    } catch {
      setDismissed(false);
    }
  }, [key]);

  if (!announcement?.enabled || !announcement.text || dismissed) return null;
  const external = announcement.linkUrl.startsWith("http");
  return (
    <div
      className={cn(
        "relative z-[55] text-sm",
        announcement.tone === "alert" ? "bg-red-700 text-white" : "bg-mist text-navy-deep",
      )}
      role="region"
      aria-label="Announcement"
    >
      <div className="site-container flex min-h-10 items-center justify-center gap-3 py-2 pr-8 text-center">
        <span className="font-semibold">{announcement.text}</span>
        {announcement.linkLabel && /^(\/(?!\/)|https?:\/\/)/i.test(announcement.linkUrl) ? (
          <a
            href={announcement.linkUrl}
            {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
            className="shrink-0 font-display font-semibold uppercase tracking-[0.1em] underline underline-offset-2"
          >
            {announcement.linkLabel} →
          </a>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            sessionStorage.setItem(key, "1");
          } catch {
            /* storage unavailable — dismiss for this page view only */
          }
        }}
        className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full hover:bg-black/10"
        aria-label="Dismiss announcement"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
