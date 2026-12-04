import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, ChevronDown, Phone, Search, X } from "lucide-react";

import {
  CAREERS_URL,
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  SERVICE_REQUEST_URL,
  CONTACT_EMAIL,
  OFFICE_PHONE,
  OFFICE_TEL,
  divisions,
  searchItems,
  type SitePath,
} from "@/data/site";
import { cn } from "@/lib/utils";
import { markets } from "@/data/markets";
import {
  CAPABILITY_STATEMENT_URL,
  capabilityStatement,
  companyInfo,
  coreCapabilities,
} from "@/data/company";
import { pillars } from "./pillars";
import { BandIcon } from "./Landing";
import { EmergencyBanner } from "./Shared";

const navLinkClass =
  "relative py-2 font-display text-[0.9rem] font-semibold tracking-[0.06em] text-foreground uppercase transition-colors hover:text-brand after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-brand after:transition-transform after:duration-300 hover:after:scale-x-100";
const activeNavClass = "text-brand after:scale-x-100";

type MenuId = "about" | "divisions" | "markets" | "capabilities";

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

  useEffect(() => {
    document.body.style.overflow = searchOpen || menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [searchOpen, menuOpen]);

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
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-50 border-b bg-card/95 backdrop-blur-md transition-shadow duration-300 supports-[backdrop-filter]:bg-card/90",
          scrolled ? "border-border shadow-header" : "border-transparent",
        )}
      >
        <EmergencyBanner />
        <div
          className={cn(
            "site-container grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 transition-[height] duration-300 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-8",
            scrolled ? "h-[4.25rem] lg:h-[4.75rem]" : "h-[4.75rem] lg:h-[5.75rem]",
          )}
        >
          <Link to="/" aria-label="Right Angle Solutions home" className="shrink-0">
            <img
              src="/brand/ras-logo.svg"
              alt="RAS — Right Angle Solutions"
              width={176}
              height={87}
              className={cn(
                "w-auto transition-[height] duration-300",
                scrolled ? "h-11 lg:h-[3.3rem]" : "h-12 lg:h-[3.9rem]",
              )}
            />
          </Link>

          <nav
            ref={navRef}
            aria-label="Main navigation"
            className="hidden items-center justify-center gap-6 lg:flex xl:gap-9"
          >
            <NavDropdown
              id="about"
              label="About"
              to="/about-us"
              open={openMenu === "about"}
              active={aboutActive}
              onToggle={() => setOpenMenu((current) => (current === "about" ? null : "about"))}
              hover={hover("about")}
            >
              <MegaPanel
                feature={
                  <MegaFeature
                    eyebrow="Our objective"
                    title={capabilityStatement.motto.join(" ")}
                    links={[
                      { to: "/contact", label: "Contact our team" },
                      { href: CAPABILITY_STATEMENT_URL, label: "Capability statement (PDF)" },
                    ]}
                  />
                }
              >
                <div className="grid grid-cols-2 gap-5">
                  {[
                    {
                      to: "/about-us" as const,
                      title: "Who We Are",
                      text: "Our story, values, leadership and community.",
                      image: "/images/hero-site-lead.jpg",
                    },
                    {
                      to: "/why-choose-us" as const,
                      title: "Why Choose Us",
                      text: "Safety, certifications, coverage and client perspectives.",
                      image: "/images/ras/safety-environmental-team.jpg",
                    },
                  ].map((item) => (
                    <Link key={item.to} to={item.to} className="group block">
                      <span className="block aspect-[16/8] overflow-hidden rounded-sm bg-navy">
                        <img
                          src={item.image}
                          alt=""
                          className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </span>
                      <span className="mt-4 flex items-center justify-between font-display text-xl font-semibold uppercase leading-tight text-foreground group-hover:text-brand">
                        {item.title}
                        <ArrowRight
                          className="size-4 text-brand transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-1 block text-sm leading-snug text-muted-foreground">
                        {item.text}
                      </span>
                    </Link>
                  ))}
                </div>
              </MegaPanel>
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
            >
              <MegaPanel
                feature={
                  <MegaFeature
                    eyebrow="One relationship."
                    title="Six divisions. One accountable partner."
                    text="A multidisciplinary platform built to solve complex challenges and deliver lasting value."
                    links={[
                      { to: "/divisions", label: "All six divisions" },
                      { to: "/capabilities", label: "Core capabilities" },
                    ]}
                  />
                }
              >
                <div className="grid grid-cols-3 gap-px overflow-hidden rounded-sm border border-border bg-border">
                  {pillars.map((pillar) => {
                    const Icon = pillar.icon;
                    const current = pathname === pillar.path;
                    return (
                      <Link
                        key={pillar.path}
                        to={pillar.path}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "group relative flex flex-col gap-3 bg-popover p-5 transition-colors hover:bg-mist-soft/50",
                          current && "bg-mist-soft/50",
                        )}
                      >
                        <span
                          className="absolute inset-x-5 top-0 h-0.5 origin-left scale-x-0 bg-brand transition-transform duration-300 group-hover:scale-x-100"
                          aria-hidden="true"
                        />
                        <Icon className="size-10" />
                        <span className="font-display text-xl font-semibold uppercase leading-none text-foreground group-hover:text-brand">
                          {pillar.title}
                        </span>
                        <span className="text-sm leading-snug text-muted-foreground">
                          {pillar.lines[0]} {pillar.lines[1]}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </MegaPanel>
            </NavDropdown>

            <NavDropdown
              id="markets"
              label="Markets"
              to="/markets"
              open={openMenu === "markets"}
              active={pathname.startsWith("/markets")}
              onToggle={() => setOpenMenu((current) => (current === "markets" ? null : "markets"))}
              hover={hover("markets")}
            >
              <MegaPanel
                feature={
                  <MegaFeature
                    eyebrow="Our markets"
                    title="Solutions for a more resilient tomorrow."
                    text="See which divisions serve each market—and the evidence behind every one."
                    links={[
                      { to: "/markets", label: "All markets & coverage" },
                      { to: "/why-choose-us", label: "Industries we serve" },
                    ]}
                  />
                }
              >
                <div className="grid grid-cols-4 gap-4">
                  {markets.map((market) => (
                    <Link key={market.path} to={market.path} className="group block">
                      <span className="block aspect-[4/3] overflow-hidden rounded-sm bg-navy">
                        <img
                          src={market.image}
                          alt=""
                          className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </span>
                      <span className="mt-3 block font-display text-lg font-semibold uppercase leading-tight text-foreground group-hover:text-brand">
                        {market.title}
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                        {market.tagline}
                      </span>
                    </Link>
                  ))}
                </div>
              </MegaPanel>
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
            >
              <MegaPanel
                feature={
                  <MegaFeature
                    eyebrow="Capability statement"
                    title="Contract-ready."
                    facts={[
                      { label: "UEI", value: companyInfo.uei },
                      { label: "CAGE", value: companyInfo.cage },
                      { label: "CMMC", value: companyInfo.cmmc },
                      { label: "SAM", value: companyInfo.sam },
                    ]}
                    links={[
                      { to: "/capabilities", label: "Capabilities overview" },
                      { href: CAPABILITY_STATEMENT_URL, label: "Download statement (PDF)" },
                    ]}
                  />
                }
              >
                <div className="grid grid-cols-4 gap-px overflow-hidden rounded-sm border border-border bg-border">
                  {coreCapabilities.map((capability) => (
                    <Link
                      key={capability.id}
                      to={capability.path}
                      className="group flex flex-col gap-2.5 bg-popover p-4 transition-colors hover:bg-mist-soft/50"
                    >
                      <BandIcon icon={capability.icon} className="size-8" />
                      <span className="font-display text-[1.05rem] font-semibold uppercase leading-tight text-foreground group-hover:text-brand">
                        {capability.title}
                      </span>
                      <span className="text-[0.8rem] leading-snug text-muted-foreground">
                        {capability.summary}
                      </span>
                    </Link>
                  ))}
                </div>
              </MegaPanel>
            </NavDropdown>
            <a href={CAREERS_URL} target="_blank" rel="noreferrer" className={navLinkClass}>
              Careers
            </a>
            <Link
              to="/contact"
              className={navLinkClass}
              activeProps={{ className: activeNavClass }}
            >
              Contact
            </Link>
          </nav>

          <div className="hidden shrink-0 items-center gap-5 lg:flex">
            <Link
              to="/why-choose-us"
              className="hidden border-l-2 border-brand/70 py-1 pl-5 font-display text-[0.78rem] font-semibold uppercase leading-[1.3] tracking-[0.06em] text-foreground transition-colors hover:text-brand xl:block"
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
          </div>

          <div className="flex items-center gap-1 lg:hidden">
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
 * Full-height, single-column mobile navigation: expandable groups for About,
 * Divisions and Markets, direct links, and a contact block pinned to the end.
 */
function MobileMenu({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const initial: MobileGroup | null = pathname.startsWith("/divisions/")
    ? "divisions"
    : pathname.startsWith("/capabilities/")
      ? "capabilities"
      : pathname.startsWith("/markets/")
        ? "markets"
        : pathname === "/about-us" || pathname === "/why-choose-us"
          ? "about"
          : null;
  const [group, setGroup] = useState<MobileGroup | null>(initial);
  const toggle = (id: MobileGroup) => setGroup((current) => (current === id ? null : id));

  const rowClass =
    "flex w-full items-center justify-between gap-4 py-[1.05rem] text-left font-display text-[1.2rem] font-semibold uppercase tracking-[0.06em] text-brand-ink transition-colors";
  const subLinkClass =
    "flex items-center gap-4 py-3 text-[0.98rem] font-medium text-foreground/80 transition-colors hover:text-brand";

  const groups: {
    id: MobileGroup;
    label: string;
    links: { to: SitePath; label: string; meta?: string; icon?: string; image?: string }[];
    all: { to: SitePath; label: string };
  }[] = [
    {
      id: "about",
      label: "About",
      links: [
        { to: "/about-us", label: "Who We Are", meta: "Who we are, values & leadership" },
        { to: "/why-choose-us", label: "Why Choose Us", meta: "Coverage, safety & testimonials" },
      ],
      all: { to: "/contact", label: "Contact our team" },
    },
    {
      id: "divisions",
      label: "Divisions",
      links: divisions.map((division) => ({
        to: division.path,
        label: division.title,
        icon: division.icon.dark,
      })),
      all: { to: "/divisions", label: "All divisions" },
    },
    {
      id: "markets",
      label: "Markets",
      links: markets.map((market) => ({
        to: market.path,
        label: market.title,
        image: market.image,
      })),
      all: { to: "/markets", label: "All markets" },
    },
    {
      id: "capabilities",
      label: "Capabilities",
      links: coreCapabilities.map((capability) => ({
        to: capability.path,
        label: capability.title,
        meta: capability.summary,
      })),
      all: { to: "/capabilities", label: "All capabilities & statement" },
    },
  ];

  return (
    <div
      id="mobile-nav"
      className="fixed inset-x-0 bottom-0 top-[var(--header-h,7.5rem)] z-40 flex flex-col overflow-y-auto overscroll-contain bg-card animate-in fade-in slide-in-from-top-2 duration-200 lg:hidden"
    >
      <nav aria-label="Mobile navigation" className="site-container flex-1 pb-8 pt-2">
        <ul className="divide-y divide-border border-b border-border">
          {groups.map((item) => {
            const open = group === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={cn(rowClass, open && "text-brand")}
                  aria-expanded={open}
                  aria-controls={`mobile-${item.id}`}
                  onClick={() => toggle(item.id)}
                >
                  {item.label}
                  <ChevronDown
                    className={cn(
                      "size-5 shrink-0 transition-transform duration-300",
                      open && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={`mobile-${item.id}`}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300",
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="overflow-hidden">
                    <ul className="mb-4 border-l-2 border-brand/25 pl-4">
                      {item.links.map((link) => {
                        const current = pathname === link.to;
                        return (
                          <li key={link.to}>
                            <Link
                              to={link.to}
                              onClick={onClose}
                              className={cn(subLinkClass, current && "text-brand")}
                              aria-current={current ? "page" : undefined}
                            >
                              {link.icon ? (
                                <img
                                  src={link.icon}
                                  alt=""
                                  width={36}
                                  height={50}
                                  className="h-6 w-[1.1rem] shrink-0 object-contain"
                                />
                              ) : null}
                              {link.image ? (
                                <img
                                  src={link.image}
                                  alt=""
                                  className="size-9 shrink-0 rounded-sm object-cover"
                                />
                              ) : null}
                              <span className="min-w-0 flex-1">
                                <span className="block leading-snug">{link.label}</span>
                                {link.meta ? (
                                  <span className="mt-0.5 block text-xs text-muted-foreground">
                                    {link.meta}
                                  </span>
                                ) : null}
                              </span>
                              {current ? (
                                <span
                                  className="size-1.5 shrink-0 rounded-full bg-brand"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </Link>
                          </li>
                        );
                      })}
                      <li>
                        <Link
                          to={item.all.to}
                          onClick={onClose}
                          className="mt-1 inline-flex items-center gap-2 py-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand"
                        >
                          {item.all.label} <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
          <li>
            <a href={CAREERS_URL} target="_blank" rel="noreferrer" className={rowClass}>
              Careers
              <ArrowUpRight className="size-5 shrink-0" aria-hidden="true" />
            </a>
          </li>
          <li>
            <Link
              to="/contact"
              onClick={onClose}
              className={cn(rowClass, pathname === "/contact" && "text-brand")}
            >
              Contact
              <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        </ul>

        <div className="mt-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Need help now?
          </p>
          <a
            href={EMERGENCY_TEL}
            className="mt-3 flex items-center justify-between rounded-sm bg-navy-deep px-5 py-4 text-on-dark"
          >
            <span>
              <span className="block font-display text-xs font-semibold uppercase tracking-[0.2em] text-mist">
                24/7 Emergency
              </span>
              <span className="mt-0.5 block font-display text-2xl font-bold tracking-[0.02em]">
                {EMERGENCY_PHONE}
              </span>
            </span>
            <span className="grid size-11 place-items-center rounded-full bg-on-dark text-navy-deep">
              <Phone className="size-5" aria-hidden="true" />
            </span>
          </a>
          <a
            href={SERVICE_REQUEST_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-sm border border-brand-ink/80 font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand-ink transition-colors hover:bg-brand-ink hover:text-on-dark"
          >
            Request Service <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
          <dl className="mt-6 grid gap-2 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Office</dt>
              <dd>
                <a href={OFFICE_TEL} className="font-semibold text-brand-ink">
                  {OFFICE_PHONE}
                </a>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="min-w-0 truncate">
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-ink">
                  {CONTACT_EMAIL}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </nav>
      <p className="border-t border-border bg-background py-4 text-center font-display text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
        People. Solutions. A stronger tomorrow.
      </p>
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
  hover,
  children,
}: {
  id: MenuId;
  label: string;
  to: SitePath;
  open: boolean;
  active: boolean;
  onToggle: () => void;
  hover: { onMouseEnter: () => void; onMouseLeave: () => void };
  children: ReactNode;
}) {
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
        className={cn(
          "absolute inset-x-0 top-full transition-[opacity,transform,visibility] duration-200",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        )}
      >
        <div className="border-t-4 border-brand bg-popover shadow-[0_30px_60px_-25px_rgb(15_25_55/0.45)]">
          {children}
        </div>
      </div>
    </div>
  );
}

function MegaPanel({ children, feature }: { children: ReactNode; feature: ReactNode }) {
  return (
    <div className="site-container grid grid-cols-[minmax(0,1fr)_19rem] gap-10 py-8 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-14">
      <div>{children}</div>
      {feature}
    </div>
  );
}

type MegaLink = { label: string; to?: SitePath; href?: string };

function MegaFeature({
  eyebrow,
  title,
  text,
  facts,
  links,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  facts?: { label: string; value: string }[];
  links: MegaLink[];
}) {
  return (
    <div className="surface-dark relative isolate flex flex-col overflow-hidden rounded-sm bg-navy-deep p-6">
      <div className="diagonal-lines absolute inset-0 -z-10 opacity-30" aria-hidden="true" />
      <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-mist">
        {eyebrow}
      </p>
      <p className="mt-2 font-display text-[1.45rem] font-semibold uppercase leading-[1.1] text-on-dark">
        {title}
      </p>
      {text ? <p className="mt-3 text-sm leading-snug text-on-dark-muted">{text}</p> : null}
      {facts ? (
        <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-sm bg-on-dark/15">
          {facts.map((fact) => (
            <div key={fact.label} className="bg-navy-deep px-3 py-2">
              <dt className="font-display text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-mist">
                {fact.label}
              </dt>
              <dd className="break-all font-display text-[0.85rem] font-bold tracking-[0.04em] text-on-dark">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      <ul className="mt-auto space-y-1 pt-5">
        {links.map((link) => {
          const className =
            "group flex items-center justify-between gap-3 border-t border-on-dark/10 pt-2.5 font-display text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-on-dark transition-colors hover:text-mist";
          const icon = (
            <ArrowRight
              className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          );
          return (
            <li key={link.label}>
              {link.to ? (
                <Link to={link.to} className={className}>
                  {link.label}
                  {icon}
                </Link>
              ) : (
                <a href={link.href} className={className} target="_blank" rel="noreferrer">
                  {link.label}
                  {icon}
                </a>
              )}
            </li>
          );
        })}
      </ul>
      <a
        href={EMERGENCY_TEL}
        className="mt-4 flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.16em] text-on-dark-muted hover:text-on-dark"
      >
        <Phone className="size-3.5 text-mist" aria-hidden="true" /> 24/7 Emergency {EMERGENCY_PHONE}
      </a>
    </div>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return searchItems.slice(0, 8);
    return searchItems.filter((item) => {
      const haystack = `${item.title} ${item.description}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [query]);

  useEffect(() => setActiveIndex(0), [query]);

  const go = (index: number) => {
    const item = results[index];
    if (!item) return;
    onClose();
    void navigate({ to: item.path });
  };

  return (
    <div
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
            <h2 id="site-search-title" className="display-title mt-1 text-3xl">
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
