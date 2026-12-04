import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  Check,
  CircleDollarSign,
  Clock3,
  Download,
  Globe,
  IdCard,
  Mail,
  MapPin,
  MapPinned,
  Phone,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import {
  CAPABILITY_STATEMENT_URL,
  capabilityStatement,
  companyInfo,
  coreCapabilities,
  credentials,
  federalReasons,
  governmentIdentifiers,
  governmentRegistrations,
  naicsCodes,
  pastPerformance,
} from "@/data/company";
import { SERVICE_REQUEST_URL, divisions } from "@/data/site";
import { cn } from "@/lib/utils";
import { actionPromises } from "./DivisionPage";
import {
  BandHeading,
  BandIcon,
  LandingHero,
  PanelStrip,
  PartnerBand,
  PillarBand,
  StatBand,
} from "./Landing";
import { ButtonLink, Reveal } from "./Shared";

const totalItems = divisions.reduce(
  (total, division) =>
    total + division.capabilities.reduce((sum, capability) => sum + capability.items.length, 0),
  0,
);

const divisionTitle = (path: string) =>
  divisions.find((division) => division.path === path)?.title ?? "";

/** Wraps matches of `query` in <mark> for the search results. */
function highlight(text: string, query: string): ReactNode {
  if (!query) return text;
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-sm bg-mist/60 px-0.5 text-brand-ink">
        {text.slice(index, index + query.length)}
      </mark>
      {text.slice(index + query.length)}
    </>
  );
}

export function CapabilitiesPage() {
  const poc = companyInfo.pointOfContact;
  return (
    <>
      <LandingHero
        crumbs={[{ label: "Capabilities" }]}
        kicker={["Capability statement", "Right Angle Solutions"]}
        title={<>Mission-critical facilities, infrastructure &amp; operational support.</>}
        titleClassName="text-[2.5rem] sm:text-[3.4rem] lg:text-[4rem]"
        text={
          <>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-mist sm:text-base">
              {capabilityStatement.disciplines.join(" · ")}
            </p>
            <p className="mt-4">{capabilityStatement.supporting}</p>
          </>
        }
        image="/images/hero-site-lead.jpg"
        imageAlt="An RAS site lead in an RAS safety vest overlooking an active construction site"
        imagePosition="68% center"
        statement={[...capabilityStatement.motto]}
        actions={
          <>
            <ButtonLink href={CAPABILITY_STATEMENT_URL} icon="external">
              Download statement
            </ButtonLink>
            <ButtonLink href={`mailto:${poc.email}`} variant="outline" icon="none">
              Contact our POC
            </ButtonLink>
          </>
        }
      >
        <dl className="mt-10 grid max-w-xl grid-cols-3 gap-px overflow-hidden rounded-sm border border-on-dark/15 bg-on-dark/15 animate-in fade-in delay-700 duration-700 fill-mode-both">
          {[
            { label: "UEI", value: companyInfo.uei },
            { label: "CAGE", value: companyInfo.cage },
            { label: "CMMC", value: companyInfo.cmmc },
          ].map((item) => (
            <div key={item.label} className="bg-navy-deep/70 px-4 py-3 backdrop-blur-md">
              <dt className="font-display text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-mist">
                {item.label}
              </dt>
              <dd className="mt-1 break-all font-display text-sm font-bold tracking-[0.06em] text-on-dark sm:text-base">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </LandingHero>

      <PillarBand
        id="core-capabilities"
        eyebrow="Core capabilities"
        title="Eight capabilities. One accountable partner."
        lead="Self-performed services, multi-trade expertise, and disciplined project execution—for active operational environments."
        items={coreCapabilities.map((capability) => ({
          key: capability.id,
          title: capability.title,
          text: capability.summary,
          meta: `Led by ${divisionTitle(capability.division)}`,
          icon: <BandIcon icon={capability.icon} className="size-14" />,
          to: capability.path,
          cta: "View capability",
        }))}
      />

      {/* Capability gallery */}
      <section aria-labelledby="explore-title" className="border-t border-border bg-card">
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="explore-title"
            eyebrow="Explore each capability"
            title="See the work behind every capability."
            lead="Each capability has its own page: scope, approach, credentials, NAICS codes and past performance."
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {coreCapabilities.map((capability, index) => (
              <Reveal as="li" key={capability.id} delay={(index % 4) * 70}>
                <Link
                  to={capability.path}
                  className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-sm bg-navy"
                >
                  <img
                    src={capability.images.hero.src}
                    alt={capability.images.hero.alt}
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] group-hover:scale-105"
                  />
                  <span
                    className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--navy-deep)_30%,transparent)_0%,transparent_35%,color-mix(in_oklab,var(--navy-deep)_92%,transparent)_100%)]"
                    aria-hidden="true"
                  />
                  <span className="absolute left-0 top-0 bg-brand px-3 py-1.5 font-display text-sm font-bold text-primary-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="surface-dark relative p-5">
                    <capability.icon
                      className="size-7 text-mist"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span className="mt-3 block font-display text-[1.35rem] font-semibold uppercase leading-[1.05] text-on-dark">
                      {capability.title}
                    </span>
                    <span className="mt-2 block text-sm leading-snug text-on-dark/80">
                      {capability.summary}
                    </span>
                    <span className="mt-4 flex items-center justify-between border-t border-on-dark/15 pt-3 font-display text-xs font-semibold uppercase tracking-[0.18em] text-mist group-hover:text-on-dark">
                      View capability
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Company introduction */}
      <section aria-labelledby="introduction-title" className="border-y border-border bg-card">
        <div className="site-container grid gap-12 py-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
          <Reveal>
            <p className="eyebrow tracking-[0.24em]">Company introduction</p>
            <h2
              id="introduction-title"
              className="display-title mt-2 text-[2.3rem] text-brand-ink sm:text-5xl"
            >
              Built for high-consequence environments.
            </h2>
            <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed text-muted-foreground lg:text-lg">
              {capabilityStatement.introduction.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120} className="lg:pt-2">
            <div className="surface-dark relative isolate overflow-hidden rounded-sm bg-navy-deep p-7 shadow-card sm:p-9">
              <div
                className="diagonal-lines absolute inset-0 -z-10 opacity-30"
                aria-hidden="true"
              />
              <p className="eyebrow tracking-[0.24em]">Why federal clients choose RAS</p>
              <ul className="mt-6 divide-y divide-on-dark/10">
                {federalReasons.map((reason) => (
                  <li key={reason} className="flex items-start gap-3.5 py-3.5">
                    <span
                      className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-mist text-navy-deep"
                      aria-hidden="true"
                    >
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    <span className="font-display text-[1.02rem] font-semibold uppercase leading-snug tracking-[0.04em] text-on-dark">
                      {reason}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 border-t border-mist/40 pt-6">
                <p className="font-display text-lg font-semibold uppercase leading-snug tracking-[0.04em] text-mist">
                  {capabilityStatement.motto.join(" ")}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <PanelStrip
        id="past-performance"
        eyebrow="Past performance"
        title="Proven results."
        lead="Long-term programs for some of the most demanding organizations in the country—from the RAS capability statement."
        label="Past performance"
        panels={pastPerformance.map((item) => ({
          key: item.id,
          title: item.client,
          tagline: item.scope,
          image: item.image,
          imageAlt: item.client,
          metric: item.metric,
          tag: "Project",
        }))}
      />

      <StatBand
        label="RAS capability statement figures"
        stats={[
          {
            icon: Award,
            value: "13+",
            label: "Years",
            caption: "Supporting the Disneyland Resort",
          },
          {
            icon: CircleDollarSign,
            value: "$68M+",
            label: "Combined",
            caption: "Client program value",
          },
          { icon: MapPinned, value: "Nationwide", caption: "Deployment capability" },
          { icon: Clock3, value: "24/7/365", caption: "Emergency response & support" },
        ]}
      />

      {/* Contract-ready: company information, NAICS, certifications */}
      <section
        id="company-information"
        aria-labelledby="company-title"
        className="scroll-mt-28 bg-background"
      >
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="company-title"
            eyebrow="Company information"
            title="Contract-ready."
            lead="Registered, certified and ready to engage—everything contracting officers and primes need in one place."
          />

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {/* Identifiers + POC */}
            <Reveal className="flex flex-col overflow-hidden rounded-sm border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border px-6 py-4">
                <IdCard className="size-5 text-brand" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold uppercase tracking-[0.04em] text-brand-ink">
                  Identifiers
                </h3>
              </div>
              <dl className="divide-y divide-border">
                {governmentIdentifiers.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-baseline justify-between gap-4 px-6 py-3.5"
                  >
                    <dt className="text-sm text-muted-foreground">{item.label}</dt>
                    <dd className="text-right font-display text-[0.98rem] font-bold tracking-[0.04em] text-brand-ink">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto border-t border-border bg-background p-6">
                <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  {poc.title}
                </p>
                <p className="mt-2 flex items-center gap-2 font-display text-xl font-semibold uppercase text-brand-ink">
                  <UserRound className="size-5 text-brand" aria-hidden="true" />
                  {poc.name}
                </p>
                <ul className="mt-4 space-y-2.5 text-[0.95rem]">
                  <li>
                    <a
                      href={`mailto:${poc.email}`}
                      className="flex min-w-0 items-center gap-3 text-foreground/80 hover:text-brand"
                    >
                      <Mail className="size-4 shrink-0 text-brand" aria-hidden="true" />
                      <span className="truncate">{poc.email}</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href={poc.tel}
                      className="flex items-center gap-3 text-foreground/80 hover:text-brand"
                    >
                      <Phone className="size-4 shrink-0 text-brand" aria-hidden="true" />
                      {poc.phone}
                    </a>
                  </li>
                  <li className="flex items-start gap-3 text-foreground/80">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      {companyInfo.address.street}, {companyInfo.address.city},{" "}
                      {companyInfo.address.region} {companyInfo.address.postal}
                    </span>
                  </li>
                  <li className="flex items-center gap-3 text-foreground/80">
                    <Globe className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    {companyInfo.website}
                  </li>
                </ul>
              </div>
            </Reveal>

            {/* NAICS */}
            <Reveal delay={90} className="overflow-hidden rounded-sm border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border px-6 py-4">
                <Building2 className="size-5 text-brand" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold uppercase tracking-[0.04em] text-brand-ink">
                  NAICS codes
                </h3>
              </div>
              <ul className="divide-y divide-border">
                {naicsCodes.map((naics) => (
                  <li key={naics.code}>
                    <Link
                      to={naics.division}
                      className="group flex items-start gap-4 px-6 py-3 transition-colors hover:bg-mist-soft/40"
                    >
                      <span className="w-16 shrink-0 font-display text-[0.98rem] font-bold tracking-[0.04em] text-brand">
                        {naics.code}
                      </span>
                      <span className="min-w-0 flex-1 text-[0.92rem] leading-snug text-foreground/85">
                        {naics.title}
                        <span className="mt-0.5 block font-display text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground group-hover:text-brand">
                          {divisionTitle(naics.division)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Certifications + registrations */}
            <Reveal
              delay={180}
              className="flex flex-col overflow-hidden rounded-sm border border-border bg-card"
            >
              <div className="flex items-center gap-3 border-b border-border px-6 py-4">
                <BadgeCheck className="size-5 text-brand" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold uppercase tracking-[0.04em] text-brand-ink">
                  Certifications &amp; compliance
                </h3>
              </div>
              <ul className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {credentials.map((credential) => (
                  <li
                    key={credential.short + credential.title}
                    className="flex flex-col items-center justify-center bg-card px-3 py-5 text-center"
                  >
                    <span className="font-display text-lg font-bold uppercase leading-none text-brand">
                      {credential.short}
                    </span>
                    <span className="mt-1.5 font-display text-[0.68rem] font-semibold uppercase leading-tight tracking-[0.12em] text-brand-ink">
                      {credential.title}
                    </span>
                  </li>
                ))}
                <li className="bg-card" aria-hidden="true" />
                <li className="hidden bg-card sm:block lg:hidden xl:block" aria-hidden="true" />
              </ul>
              <div className="mt-auto border-t border-border bg-background p-6">
                <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Additional government registrations
                </p>
                <ul className="mt-3 space-y-2">
                  {governmentRegistrations.map((registration) => (
                    <li
                      key={registration}
                      className="flex items-center gap-3 text-[0.95rem] text-foreground/85"
                    >
                      <span
                        className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-primary-foreground"
                        aria-hidden="true"
                      >
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                      {registration}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <Reveal className="mt-8 flex flex-col items-start justify-between gap-5 rounded-sm border border-border bg-card p-6 sm:flex-row sm:items-center sm:p-7">
            <div className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-sm bg-brand text-primary-foreground">
                <Download className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-lg font-semibold uppercase tracking-[0.04em] text-brand-ink">
                  RAS capability statement
                </p>
                <p className="text-sm text-muted-foreground">
                  One page: capabilities, past performance, NAICS codes and registrations (PDF).
                </p>
              </div>
            </div>
            <ButtonLink
              href={CAPABILITY_STATEMENT_URL}
              icon="external"
              className="w-full sm:w-auto"
            >
              Download PDF
            </ButtonLink>
          </Reveal>
        </div>
      </section>

      <Catalog />

      <PartnerBand
        eyebrow="Understand the mission. Remove obstacles."
        title="Execute with precision."
        text={
          <>
            Deliver results—with one accountable partner. Reach our government point of contact,{" "}
            {poc.name}, or request service today.
          </>
        }
        primary={{ label: `Email ${poc.name.split(" ")[0]}`, href: `mailto:${poc.email}` }}
        promises={actionPromises}
      />
    </>
  );
}

/* ------------------------------------------------------------ Catalog -- */

function Catalog() {
  const [filter, setFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const q = query.trim();

  const results = useMemo(
    () =>
      divisions
        .filter((division) => filter === "all" || division.slug === filter)
        .map((division) => ({
          division,
          groups: division.capabilities
            .map((capability) => ({
              ...capability,
              items: capability.items.filter(
                (item) =>
                  !q ||
                  `${item} ${capability.title} ${division.title}`
                    .toLowerCase()
                    .includes(q.toLowerCase()),
              ),
            }))
            .filter((capability) => capability.items.length),
        }))
        .filter((entry) => entry.groups.length),
    [filter, q],
  );
  const count = results.reduce(
    (total, entry) => total + entry.groups.reduce((sum, group) => sum + group.items.length, 0),
    0,
  );

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-title"
      className="scroll-mt-[calc(var(--header-h,7.5rem)+1rem)] border-t border-border bg-card"
    >
      <div className="site-container pt-14 lg:pt-20">
        <BandHeading
          id="catalog-title"
          eyebrow="Capability catalog"
          title="Search every division service."
          lead={`${totalItems} services across six divisions—filter by division or search by keyword.`}
        />
      </div>

      <div className="sticky top-[var(--header-h,7.5rem)] z-30 mt-10 border-y border-border bg-card/95 backdrop-blur-xl">
        <div className="site-container flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:gap-6">
          <label className="relative block lg:w-80 lg:shrink-0">
            <span className="sr-only">Search capabilities</span>
            <Search
              className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search services…"
              className="form-field h-11 py-0 pl-10 pr-10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-accent"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <div
            role="tablist"
            aria-label="Filter by division"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-1 lg:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {[
              { slug: "all", title: "All", icon: null as null | { dark: string; light: string } },
              ...divisions,
            ].map((item) => {
              const active = filter === item.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item.slug)}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 font-display text-[0.8rem] font-semibold uppercase tracking-[0.1em] transition-colors",
                    active
                      ? "border-brand bg-brand text-primary-foreground"
                      : "border-border bg-card text-brand-ink hover:border-brand/50",
                  )}
                >
                  {item.icon ? (
                    <img
                      src={active ? item.icon.light : item.icon.dark}
                      alt=""
                      width={20}
                      height={20}
                      className="size-4"
                    />
                  ) : null}
                  {item.title}
                </button>
              );
            })}
          </div>
          <p
            className="hidden shrink-0 font-display text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground lg:block"
            aria-live="polite"
          >
            {count} of {totalItems}
          </p>
        </div>
      </div>

      <div className="bg-background">
        <div className="site-container py-12 lg:py-16">
          <p
            className="mb-6 font-display text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground lg:hidden"
            aria-live="polite"
          >
            Showing {count} of {totalItems} services
          </p>

          {results.length ? (
            <div className="space-y-6">
              {results.map(({ division, groups }) => (
                <Reveal key={division.slug}>
                  <article className="overflow-hidden rounded-sm border border-border bg-card">
                    <header className="flex flex-col gap-4 border-b border-border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                      <div className="flex items-center gap-4">
                        <span className="grid size-14 shrink-0 place-items-center rounded-sm bg-brand/8">
                          <img
                            src={division.icon.dark}
                            alt=""
                            width={36}
                            height={36}
                            className="size-8"
                          />
                        </span>
                        <div>
                          <h3 className="font-display text-2xl font-semibold uppercase leading-tight text-brand-ink sm:text-[1.75rem]">
                            {division.title}
                          </h3>
                          <p className="text-[0.95rem] text-muted-foreground">{division.tagline}</p>
                        </div>
                      </div>
                      <Link
                        to={division.path}
                        className="group inline-flex shrink-0 items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand"
                      >
                        View division
                        <ArrowRight
                          className="size-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    </header>
                    <div className="grid gap-x-10 gap-y-8 p-6 sm:p-8 lg:grid-cols-2">
                      {groups.map((group) => (
                        <div key={group.id}>
                          <Link
                            to={division.path}
                            hash={group.id}
                            className="flex items-center gap-3 font-display text-sm font-semibold uppercase tracking-[0.18em] text-brand hover:text-brand-ink"
                          >
                            <BandIcon icon={group.icon} className="size-5" />
                            {group.title}
                          </Link>
                          <ul className="mt-2">
                            {group.items.map((item) => (
                              <li
                                key={item}
                                className="flex items-start gap-3 border-b border-border py-3 text-[0.98rem] leading-snug text-foreground/85"
                              >
                                <Check
                                  className="mt-0.5 size-4 shrink-0 text-brand"
                                  strokeWidth={2.5}
                                  aria-hidden="true"
                                />
                                <span>{highlight(item, q)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="rounded-sm border border-dashed border-border bg-card px-6 py-16 text-center">
              <p className="font-display text-2xl font-semibold uppercase text-brand-ink">
                No matching services
              </p>
              <p className="mx-auto mt-2 max-w-md text-muted-foreground">
                Don’t see what you need? Our team handles a wide range of specialized work—just ask.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                  className="inline-flex min-h-12 items-center justify-center rounded-sm border border-brand/30 px-6 font-display text-sm font-semibold uppercase tracking-[0.1em] text-brand hover:bg-brand/5"
                >
                  Reset filters
                </button>
                <ButtonLink to="/contact">Ask our team</ButtonLink>
              </div>
            </div>
          )}
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Need it now?{" "}
            <a
              href={SERVICE_REQUEST_URL}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-brand hover:underline"
            >
              Request service online
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
