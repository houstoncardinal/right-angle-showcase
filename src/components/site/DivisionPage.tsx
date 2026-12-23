import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { MessageSquareText, Send } from "lucide-react";
import { ArrowRight, Phone } from "@/components/site/icons";

import { capabilityStatement, naicsDivision } from "@/data/company";
import { ofCategory } from "@/lib/credentials/model";
import { useCredentials, useFill } from "./credentials/context";
import { divisionFaqs } from "@/data/faqs";
import { serviceLines } from "@/data/service-lines";
import { markets } from "@/data/markets";
import {
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  SERVICE_REQUEST_URL,
  divisions,
  type Division,
} from "@/data/site";
import { cn } from "@/lib/utils";
import { FederalCredentials } from "./FederalCredentials";
import { BandHeading, FaqBand, LandingHero, PhotoCredit, PartnerBand } from "./Landing";
import { ButtonLink, CheckList, Paragraphs, Reveal, TrustBadges } from "./Shared";
import { altFor, srcSetFor } from "@/data/image-catalog";

/** Promises shown beside the partner band on division, market and capability pages. */
export const actionPromises = [
  {
    icon: <Send className="size-8" strokeWidth={1.6} />,
    title: "Request service",
    text: "Submit a request through our client hub.",
    href: SERVICE_REQUEST_URL,
  },
  {
    icon: <Phone className="size-8" strokeWidth={1.6} />,
    title: "24/7 emergency",
    text: `Call ${EMERGENCY_PHONE}, any hour.`,
    href: EMERGENCY_TEL,
    tone: "emergency" as const,
  },
  {
    icon: <MessageSquareText className="size-8" strokeWidth={1.6} />,
    title: "Talk to our team",
    text: "The right division answers—usually within one business day.",
    to: "/contact" as const,
  },
];

/** "Explore {service line}": opens the service line's own page. */
function ServiceLineLink({
  division,
  id,
  title,
  className,
}: {
  division: Division;
  id: string;
  title: string;
  className?: string;
}) {
  const line = serviceLines.find(
    (item) => item.division.slug === division.slug && item.capability.id === id,
  );
  if (!line) return null;
  return (
    <Link
      to="/divisions/$division/$service"
      params={{ division: division.slug, service: line.slug }}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-brand px-5 font-display text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
        className,
      )}
    >
      <span className="sr-only">Explore </span>
      <span aria-hidden="true">Service details</span>
      <span className="sr-only">{title}</span>
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

/**
 * The division's service lines.
 *
 * Desktop: a row of service-line tabs over one wide panel — copy, checklist
 * and actions beside the photo — so everything reads on one screen.
 * Phones & tablets: an accordion; each line opens right beneath its own
 * heading (one at a time) and the page realigns so it is always in view —
 * no tapping a tab and then scrolling to find the content.
 * Deep links such as /divisions/sustainables#stormwater-water open that line.
 */
function ServiceExplorer({ division, number }: { division: Division; number: number }) {
  const { list } = useFill();
  // Copy that cites a credential is filled from the live records.
  const items = useMemo(
    () =>
      division.capabilities.map((item) => ({
        ...item,
        paragraphs: list(item.paragraphs),
        items: list(item.items),
      })),
    [division.capabilities, list],
  );
  const [active, setActive] = useState(0);
  // Phones start with every line folded: the whole list is visible at a glance.
  const [open, setOpen] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const headRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const total = String(items.length).padStart(2, "0");

  useEffect(() => {
    const openFromHash = () => {
      const index = items.findIndex((item) => `#${item.id}` === window.location.hash);
      if (index < 0) return;
      setActive(index);
      setOpen(index);
      requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ block: "start" }));
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [items]);

  const select = (index: number, focus = false) => {
    const next = (index + items.length) % items.length;
    setActive(next);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    };
    if (event.key in keys) {
      event.preventDefault();
      select(index + keys[event.key]!, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      select(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      select(items.length - 1, true);
    }
  };

  /** Mobile: open one line and keep its heading in view while the others fold. */
  const toggle = (index: number) => {
    const next = open === index ? null : index;
    setOpen(next);
    if (next === null) return;
    window.setTimeout(() => {
      const head = headRefs.current[next];
      if (!head) return;
      const offset =
        (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) ||
          0) + 64;
      const top = head.getBoundingClientRect().top;
      if (top < offset || top > window.innerHeight * 0.55) {
        window.scrollTo({ top: top + window.scrollY - offset - 8, behavior: "smooth" });
      }
    }, 360);
  };

  const current = items[active]!;
  const CurrentIcon = current.icon;

  return (
    <section
      ref={sectionRef}
      id="capabilities"
      aria-labelledby="capabilities-title"
      className="scroll-mt-28 bg-background"
    >
      <div className="site-container py-12 lg:py-16">
        <BandHeading
          id="capabilities-title"
          eyebrow={`Division ${String(number).padStart(2, "0")} · ${division.title}`}
          title={`${items.length} service lines. One accountable team.`}
          lead={division.overview}
        />

        {/* Desktop: tabs over one panel */}
        <div className="mt-9 hidden lg:block">
          <div
            role="tablist"
            aria-label={`${division.title} service lines`}
            className={cn(
              "grid gap-2.5",
              items.length === 3 && "grid-cols-3",
              items.length === 4 && "grid-cols-4",
              items.length >= 5 && "grid-cols-5",
            )}
          >
            {items.map((item, index) => {
              const selected = index === active;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${item.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(index)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className={cn(
                    "group relative flex h-full flex-col items-start overflow-hidden rounded-lg border p-4 text-left transition-[background-color,border-color,box-shadow] duration-200 xl:p-5",
                    selected
                      ? "border-brand bg-white shadow-[0_18px_36px_-24px_rgb(15_24_48/0.7)]"
                      : "border-border bg-tint hover:border-brand/40 hover:bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "absolute inset-x-0 top-0 h-[3px] transition-colors",
                      selected ? "bg-brand" : "bg-transparent",
                    )}
                    aria-hidden="true"
                  />
                  <span className="flex w-full items-center justify-between gap-3">
                    <span
                      className={cn(
                        "grid size-10 place-items-center rounded-md transition-colors",
                        selected
                          ? "bg-brand text-white"
                          : "bg-white text-brand ring-1 ring-border group-hover:ring-brand/30",
                      )}
                    >
                      <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span
                      className={cn(
                        "font-display text-xs font-semibold tabular-nums tracking-[0.12em]",
                        selected ? "text-brand" : "text-brand/40",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </span>
                  <span className="mt-3.5 block font-display text-[1.05rem] font-semibold uppercase leading-tight tracking-[0.02em] text-brand-ink">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-[0.84rem] leading-snug text-muted-foreground">
                    {item.lines.join(" ")}
                  </span>
                </button>
              );
            })}
          </div>

          <article
            key={current.id}
            role="tabpanel"
            id={`panel-${current.id}`}
            aria-labelledby={`tab-${current.id}`}
            className="mt-3 grid grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] overflow-hidden rounded-lg border border-border bg-white shadow-[0_24px_50px_-36px_rgb(15_24_48/0.55)] animate-in fade-in duration-300"
          >
            <div className="p-8 xl:p-10">
              <p className="flex items-center gap-3 font-display text-[0.78rem] font-semibold uppercase tracking-[0.22em] text-brand">
                <CurrentIcon className="size-4" aria-hidden="true" />
                Service line {String(active + 1).padStart(2, "0")} of {total}
              </p>
              <h3 className="display-title mt-2 text-[2.1rem] text-brand-ink xl:text-[2.4rem]">
                {current.title}
              </h3>
              <div className="mt-4 space-y-3 text-[1rem] leading-relaxed text-muted-foreground">
                {current.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <CheckList items={current.items} columns={2} className="mt-4" />
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <ServiceLineLink division={division} id={current.id} title={current.title} />
                <ButtonLink
                  href={SERVICE_REQUEST_URL}
                  icon="external"
                  variant="ghost"
                  className="min-h-11 px-5 text-[0.8rem]"
                >
                  Request this service
                </ButtonLink>
              </div>
            </div>
            <div className="relative min-h-[26rem] overflow-hidden bg-navy">
              <img
                src={current.image}
                srcSet={srcSetFor(current.image)}
                sizes="(min-width: 1024px) 50vw, 100vw"
                alt={altFor(current.image, `${current.title} by Right Angle Solutions`)}
                loading="lazy"
                className="absolute inset-0 size-full object-cover"
              />
              <span
                className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,color-mix(in_oklab,var(--navy-deep)_55%,transparent))]"
                aria-hidden="true"
              />
              <PhotoCredit src={current.image} className="bottom-2 right-2" />
              <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 font-display text-sm font-bold tabular-nums text-navy-deep shadow-sm">
                {String(active + 1).padStart(2, "0")} / {total}
              </span>
            </div>
          </article>
        </div>

        {/* Phones & tablets: an accordion that opens in place */}
        <ul className="mt-7 space-y-2.5 lg:hidden">
          {items.map((item, index) => {
            const expanded = open === index;
            const Icon = item.icon;
            return (
              <li
                key={item.id}
                className={cn(
                  "overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow] duration-300",
                  expanded
                    ? "border-brand shadow-[0_20px_40px_-28px_rgb(15_24_48/0.7)]"
                    : "border-border",
                )}
              >
                <h3>
                  <button
                    ref={(node) => {
                      headRefs.current[index] = node;
                    }}
                    type="button"
                    id={`acc-${item.id}`}
                    aria-expanded={expanded}
                    aria-controls={`acc-panel-${item.id}`}
                    onClick={() => toggle(index)}
                    className="flex w-full scroll-mt-40 items-center gap-3.5 p-4 text-left"
                  >
                    <span
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-md transition-colors",
                        expanded ? "bg-brand text-white" : "bg-tint text-brand",
                      )}
                    >
                      <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[1.05rem] font-semibold uppercase leading-tight tracking-[0.02em] text-brand-ink">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[0.84rem] leading-snug text-muted-foreground">
                        {item.lines.join(" ")}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full border transition-[transform,background-color,border-color,color] duration-300",
                        expanded
                          ? "rotate-45 border-brand bg-brand text-white"
                          : "border-border text-brand",
                      )}
                      aria-hidden="true"
                    >
                      <span className="text-lg leading-none">+</span>
                    </span>
                  </button>
                </h3>
                <div
                  id={`acc-panel-${item.id}`}
                  role="region"
                  aria-labelledby={`acc-${item.id}`}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300 ease-out",
                    expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="border-t border-border px-4 pb-5 pt-4 sm:px-5">
                      <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-navy">
                        <img
                          src={item.image}
                          srcSet={srcSetFor(item.image)}
                          sizes="(min-width: 1024px) 33vw, 100vw"
                          alt={altFor(item.image, `${item.title} by Right Angle Solutions`)}
                          loading="lazy"
                          className="absolute inset-0 size-full object-cover"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 font-display text-xs font-bold tabular-nums text-navy-deep">
                          {String(index + 1).padStart(2, "0")} / {total}
                        </span>
                      </div>
                      <div className="mt-4 space-y-3 text-[0.98rem] leading-relaxed text-muted-foreground">
                        {item.paragraphs.map((paragraph) => (
                          <p key={paragraph}>{paragraph}</p>
                        ))}
                      </div>
                      <CheckList items={item.items} columns={2} className="mt-3" />
                      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                        <ServiceLineLink
                          division={division}
                          id={item.id}
                          title={item.title}
                          className="min-h-12 w-full"
                        />
                        <ButtonLink
                          href={SERVICE_REQUEST_URL}
                          icon="external"
                          variant="ghost"
                          className="min-h-12 w-full text-[0.82rem]"
                        >
                          Request this service
                        </ButtonLink>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/**
 * The last section on every division page: all six divisions as one row of
 * cards (the current one marked), so visitors can move on without scrolling
 * back. Each card carries the division's own two-line tagline.
 */
function DivisionNavigator({ current }: { current: string }) {
  return (
    <section aria-labelledby="all-divisions-title" className="border-t border-border bg-tint">
      <div className="site-container py-8 sm:py-9 lg:py-10">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow tracking-[0.24em]">Connected expertise</p>
            <h2
              id="all-divisions-title"
              className="display-title mt-1.5 text-[1.7rem] text-brand-ink sm:text-[2.1rem]"
            >
              Explore other divisions.
            </h2>
          </div>
          <Link
            to="/divisions"
            className="group hidden min-h-10 shrink-0 items-center gap-2.5 rounded-sm border border-brand/30 bg-white px-4 font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:inline-flex"
          >
            All six divisions
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 xl:grid-cols-6">
          {divisions.map((item, index) => {
            const active = item.path === current;
            return (
              <Reveal as="li" key={item.path} delay={index * 40} className="h-full">
                <Link
                  to={item.path}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-full items-center gap-3 overflow-hidden rounded-lg border bg-white p-3 outline-none transition-[border-color,box-shadow,transform] duration-300 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-tint motion-reduce:transition-none sm:p-3.5",
                    active
                      ? "border-brand/50 shadow-[0_14px_30px_-22px_rgb(15_25_55/0.55)]"
                      : "border-border hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_18px_34px_-24px_rgb(15_25_55/0.6)] motion-reduce:hover:translate-y-0",
                  )}
                >
                  {/* Accent bar: always on for the current division, slides in on hover. */}
                  <span
                    className={cn(
                      "absolute inset-x-0 top-0 h-[3px] origin-left bg-brand transition-transform duration-500 ease-out motion-reduce:transition-none",
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                    )}
                    aria-hidden="true"
                  />
                  <span className="grid size-10 shrink-0 place-items-center rounded-md bg-tint ring-1 ring-border sm:size-11">
                    <img
                      src={item.icon.dark}
                      alt=""
                      width={36}
                      height={50}
                      className="h-6 w-auto"
                    />
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block font-display text-[0.98rem] font-semibold uppercase leading-tight tracking-[0.03em] sm:text-[1.05rem]",
                        active ? "text-brand" : "text-brand-ink group-hover:text-brand",
                      )}
                    >
                      {item.title}
                    </span>
                    {active ? (
                      <span className="mt-0.5 block font-display text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-brand">
                        You’re here
                      </span>
                    ) : (
                      <span className="mt-0.5 hidden text-[0.8rem] leading-snug text-muted-foreground sm:line-clamp-2 xl:hidden">
                        {item.lines.join(" ")}
                      </span>
                    )}
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
        <Link
          to="/divisions"
          className="group mt-4 flex min-h-11 items-center justify-center gap-2 font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-brand sm:hidden"
        >
          All six divisions
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/** FAQ sidebar: a direct line to the team instead of more reading. */
export function QuestionsAside() {
  return (
    <div className="rounded-sm border border-border bg-card p-6">
      <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand-ink">
        Still have questions?
      </p>
      <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">
        Talk with the division that does the work—planned project, ongoing program or emergency.
      </p>
      <div className="mt-5 grid gap-2.5">
        <ButtonLink to="/contact" className="w-full">
          Contact our team
        </ButtonLink>
        <a
          href={EMERGENCY_TEL}
          className="flex min-h-12 items-center justify-center gap-2 rounded-sm border border-safety-red/40 px-4 font-display text-sm font-semibold uppercase tracking-[0.12em] text-safety-red transition-colors hover:bg-safety-red hover:text-white"
        >
          <Phone className="size-4" aria-hidden="true" /> 24/7: {EMERGENCY_PHONE}
        </a>
      </div>
    </div>
  );
}

/** Divisions whose own copy describes federal / government work. */
const FEDERAL_DIVISIONS: string[] = ["safety", "strategic", "sustainables"];

export function DivisionPage({ division }: { division: Division }) {
  // Every division serves all four markets — no inferred pairing.
  const served = markets;
  const naics = ofCategory(useCredentials().items, "naics").filter(
    (item) => naicsDivision[item.number] === division.path,
  );
  const faqs = divisionFaqs(division);
  const { list } = useFill();
  const introParagraphs = list(division.intro.paragraphs);
  const number = divisions.findIndex((item) => item.path === division.path) + 1;

  // Flow for a buyer, kept tight: who we are
  // → what we do → why trust us (and how we deliver) → markets served →
  // answers → act → explore the other divisions.
  return (
    <div className="compact-sections">
      <LandingHero
        crumbs={[{ label: "Divisions", to: "/divisions" }, { label: division.title }]}
        icon={division.icon.light}
        kicker={division.lines}
        title={division.title}
        subtitle={division.heading}
        titleClassName="sm:text-[4.25rem] lg:text-[5rem]"
        text={division.heroText}
        image={division.images.hero}
        imageAlt={altFor(
          division.images.hero,
          `${division.title} division — Right Angle Solutions crews at work`,
        )}
        compact
        actions={
          <>
            <ButtonLink href={SERVICE_REQUEST_URL} icon="external">
              Request Service
            </ButtonLink>
            <ButtonLink to="/contact" hash={`interest-${division.slug}`} variant="outline">
              {division.cta.label}
            </ButtonLink>
          </>
        }
      />

      {division.slug === "safety" ? <TrustBadges /> : null}

      {/* 1. What we do */}
      <ServiceExplorer division={division} number={number} />

      {/* 2. Why trust us — experience, proof and how we deliver, in one place */}
      <section
        id="experience"
        aria-labelledby="expertise-title"
        className="scroll-mt-28 border-y border-border bg-tint"
      >
        <div className="site-container py-10 sm:py-12 lg:py-14">
          {/* Two equal-height columns: the photo stretches to match the text. */}
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-stretch lg:gap-12">
            <Reveal className="flex flex-col">
              <p className="eyebrow tracking-[0.24em]">Experience you can verify</p>
              <h2
                id="expertise-title"
                className="display-title mt-2 text-[2rem] text-brand-ink sm:text-[2.5rem] lg:text-[2.6rem]"
              >
                {division.intro.title}
              </h2>
              <Paragraphs items={introParagraphs} />
              {/* How we deliver — the four commitments, condensed */}
              <div className="mt-6">
                <h3 className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.2em] text-brand-ink">
                  How we deliver
                </h3>
                <ol className="mt-2.5 grid grid-cols-2 gap-2">
                  {capabilityStatement.motto.map((step, index) => (
                    <li key={step} className="rounded-md border border-border bg-white px-3 py-2.5">
                      <span className="flex items-center gap-2">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand font-display text-[0.75rem] font-bold text-white">
                          {index + 1}
                        </span>
                        <span className="font-display text-[0.95rem] font-semibold uppercase leading-tight text-brand-ink">
                          {step.replace(/\.$/, "")}
                        </span>
                      </span>
                      <p className="mt-1.5 hidden text-[0.85rem] leading-snug text-muted-foreground sm:block">
                        {division.approach[index]}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
              {naics.length ? (
                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    NAICS
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {naics.map((code) => (
                      <li
                        key={code.id}
                        className="inline-flex items-center gap-2 rounded-sm border border-border bg-white px-2.5 py-1.5 text-[0.85rem]"
                      >
                        <span className="font-display font-bold tracking-[0.06em] text-brand">
                          {code.number}
                        </span>
                        <span className="text-foreground">{code.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </Reveal>

            <Reveal delay={120} className="relative hidden sm:block">
              <img
                src={division.images.feature}
                srcSet={srcSetFor(division.images.feature)}
                sizes="(min-width: 1024px) 50vw, 100vw"
                alt={altFor(
                  division.images.feature,
                  `${division.title} work by Right Angle Solutions`,
                )}
                loading="lazy"
                style={
                  division.images.featurePosition
                    ? { objectPosition: division.images.featurePosition }
                    : undefined
                }
                className="aspect-[21/9] w-full rounded-lg object-cover shadow-card lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. Markets served — the same clean card row on every division page */}
      {served.length ? (
        <section
          id="markets-served"
          aria-labelledby="markets-title"
          className="scroll-mt-28 bg-white"
        >
          <div className="site-container py-11 sm:py-12 lg:py-16">
            <BandHeading
              id="markets-title"
              eyebrow="Markets served"
              title="Where this division delivers."
              lead={
                <>
                  The {division.title} division works across all four markets RAS serves nationwide.{" "}
                  <Link to="/markets" className="font-semibold text-brand hover:underline">
                    All markets
                  </Link>
                </>
              }
            />
            <ul
              className={cn(
                "mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:mt-10 lg:gap-5",
                served.length === 3 && "lg:grid-cols-3",
                served.length >= 4 && "lg:grid-cols-4",
              )}
            >
              {served.map((market, index) => {
                // An odd last card spans the row on two-column tablets.
                const wide = served.length % 2 === 1 && index === served.length - 1;
                return (
                  <Reveal
                    as="li"
                    key={market.path}
                    delay={index * 70}
                    className={cn("h-full", wide && "sm:col-span-2 lg:col-span-1")}
                  >
                    <Link
                      to={market.path}
                      className="group flex h-full overflow-hidden rounded-lg border border-border bg-white outline-none sm:flex-col transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_24px_44px_-28px_rgb(15_25_55/0.6)] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                    >
                      <span
                        className={cn(
                          // Phones: a square thumbnail beside the text.
                          "relative block w-28 shrink-0 overflow-hidden bg-navy sm:w-auto",
                          served.length <= 2 ? "sm:aspect-[16/8]" : "sm:aspect-[16/9]",
                          wide && "sm:aspect-[21/8] lg:aspect-[16/9]",
                        )}
                      >
                        <img
                          src={market.card.image.src}
                          srcSet={srcSetFor(market.card.image.src)}
                          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 160px"
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                        />
                        <span
                          className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,color-mix(in_oklab,var(--navy-deep)_55%,transparent)_100%)]"
                          aria-hidden="true"
                        />
                        <span className="absolute bottom-3 left-4 hidden font-display text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-white sm:block [text-shadow:0_1px_8px_rgb(0_0_0/0.5)] sm:left-5">
                          {market.tagline}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:justify-start sm:p-5 lg:p-6">
                        <span className="mb-1 font-display text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-brand sm:hidden">
                          {market.tagline}
                        </span>
                        <span className="font-display text-[1.12rem] font-semibold uppercase leading-tight text-brand-ink transition-colors group-hover:text-brand sm:text-[1.3rem]">
                          {market.title}
                        </span>
                        <span className="mt-1.5 text-[0.9rem] leading-snug text-muted-foreground sm:mt-2 sm:text-[0.95rem]">
                          {market.card.summary}
                        </span>
                        <span className="mt-auto hidden pt-5 sm:block">
                          <span className="flex items-center justify-between border-t border-border pt-4 font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-brand">
                            Explore market
                            <span
                              className="grid size-8 place-items-center rounded-full border border-border transition-colors duration-300 group-hover:border-brand group-hover:bg-brand group-hover:text-white"
                              aria-hidden="true"
                            >
                              <ArrowRight className="size-3.5" />
                            </span>
                          </span>
                        </span>
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Federal readiness — divisions that deliver government work */}
      {FEDERAL_DIVISIONS.includes(division.slug) ? (
        <FederalCredentials placement="summary_government" eyebrow="Federal & government" />
      ) : null}

      {/* 5. Answers */}
      <FaqBand
        faqs={faqs}
        lead={`Answers to common questions about the RAS ${division.title} division.`}
        aside={<QuestionsAside />}
        asideClassName="hidden lg:block"
        limit={4}
      />

      {/* 6. Act */}
      <PartnerBand
        eyebrow="One accountable partner"
        title={division.cta.title}
        text={division.cta.text}
        primary={{ label: division.cta.label, to: "/contact", hash: `interest-${division.slug}` }}
        promises={actionPromises}
        panelLabel="Three ways to reach us"
        image={division.images.hero}
      />

      {/* 7. Explore the other divisions */}
      <DivisionNavigator current={division.path} />
    </div>
  );
}
