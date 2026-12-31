import { Link } from "@tanstack/react-router";
import { Globe, UserRound } from "lucide-react";
import { ArrowRight, Check, Mail, MapPin, Phone } from "@/components/site/icons";

import {
  capabilityStatement,
  companyInfo,
  coreCapabilities,
  naicsDivision,
  pastPerformance,
} from "@/data/company";
import { capabilitiesFaqs } from "@/data/faqs";
import { srcSetFor } from "@/data/image-catalog";
import { HEADQUARTERS_LINES, SERVICE_REQUEST_URL, divisions } from "@/data/site";
import { projectDetails, projectLink } from "@/data/panels";
import {
  identifierCell,
  inPlacement,
  label,
  leadIdentifiers,
  ofCategory,
  shownNumber,
} from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { useCredentials } from "./credentials/context";
import { CopyValue } from "./credentials/parts";
import { actionPromises } from "./DivisionPage";
import { BandHeading, FaqBand, LandingHero, PanelStrip, PartnerBand } from "./Landing";
import { AddressText, ButtonLink, Email, Paragraphs, Reveal } from "./Shared";
import { SiteImg } from "@/components/site/images/context";

const divisionTitle = (path: string) =>
  divisions.find((division) => division.path === path)?.title ?? "";

/** The credentials placed on this page (live from /admin › Credentials). */
function usePlaced() {
  const { items } = useCredentials();
  return inPlacement(items, "summary_capabilities");
}

/**
 * Capabilities overview. One screen per section: what RAS does (the eight
 * capabilities) → who we are → proof → contracting details → questions → act.
 */
export function CapabilitiesPage() {
  const poc = companyInfo.pointOfContact;
  // The identifiers a contracting officer looks for first, shown in the hero.
  const heroFacts = leadIdentifiers(usePlaced(), 4).map(identifierCell);
  return (
    <div className="compact-sections">
      <LandingHero
        crumbs={[{ label: "Capabilities" }]}
        kicker={["Capabilities"]}
        title={<>Mission-critical facilities, infrastructure &amp; operational support.</>}
        titleClassName="text-[2.3rem] sm:text-[3.1rem] lg:text-[3.6rem]"
        text={<p>{capabilityStatement.supporting}</p>}
        image="/images/field/crane-lift-wide.jpg"
        imagePosition="center 40%"
        compact
        actions={
          <>
            <ButtonLink href={SERVICE_REQUEST_URL} icon="external">
              Request Service
            </ButtonLink>
            <ButtonLink href="#company-information" variant="outline" icon="none">
              Capability statement
            </ButtonLink>
          </>
        }
      >
        {heroFacts.length ? (
          <dl className="mt-8 grid max-w-xl grid-cols-2 border-t border-white/20 sm:grid-cols-4">
            {heroFacts.map((fact, index) => (
              <div
                key={fact.label}
                className={cn(
                  "py-3.5 pr-4",
                  index % 2 === 1 && "border-l border-white/20 pl-4",
                  index > 1 && "border-t border-white/20 sm:border-t-0",
                  index === 2 && "sm:border-l sm:pl-4",
                )}
              >
                <dt className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.2em] text-mist">
                  {fact.label}
                </dt>
                <dd className="mt-1 font-display text-[1.05rem] font-semibold tracking-[0.04em] text-white">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </LandingHero>

      <CapabilityGrid />

      <Introduction />

      <PanelStrip
        id="past-performance"
        eyebrow="Past performance"
        title="Proven results."
        lead="Long-term programs for some of the most demanding organizations in the country."
        label="Past performance"
        panels={pastPerformance.map((item) => ({
          key: item.id,
          title: item.client,
          tagline: item.scope,
          image: item.image,
          secondImage: item.secondImage,
          metric: item.metric,
          tag: "Project",
          details: projectDetails(item),
          ...projectLink(item),
        }))}
      />

      <ContractSheet />

      <FaqBand
        faqs={capabilitiesFaqs}
        title="Questions buyers ask."
        lead="Services, self-performance, federal identifiers and coverage—answered up front."
        limit={4}
      />

      <PartnerBand
        eyebrow="Understand the mission. Remove obstacles."
        title="Execute with precision."
        text={
          <>
            Deliver results—with one accountable partner. Reach our government contracting team
            directly at{" "}
            <a
              href={poc.tel}
              className="whitespace-nowrap font-semibold underline-offset-2 hover:underline"
            >
              {poc.phone}
            </a>{" "}
            or{" "}
            <a
              href={`mailto:${poc.email}`}
              className="font-semibold underline-offset-2 hover:underline"
            >
              {poc.email}
            </a>
            , or request service today.
          </>
        }
        primary={{ label: "Email government contracting", href: `mailto:${poc.email}` }}
        promises={actionPromises}
      />
    </div>
  );
}

/* ---------------------------------------------------- Capability grid -- */

/**
 * The eight capabilities, all on one screen. Desktop: a 4×2 grid of cards
 * (photo, title, one-line scope, NAICS). Tablet: 2×4. Phones: a compact list
 * with thumbnails—every capability visible without scrolling far.
 */
function CapabilityGrid() {
  // A card's NAICS label shows only a code that is live in /admin › Credentials.
  const { items } = useCredentials();
  const liveCodes = new Set(
    items.filter((item) => item.category === "naics").map((item) => item.number),
  );
  const primaryCode = (codes: readonly string[]) => codes.find((code) => liveCodes.has(code));
  return (
    <section
      id="core-capabilities"
      aria-labelledby="capabilities-title"
      className="scroll-mt-28 bg-white"
    >
      <div className="site-container">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <p className="eyebrow tracking-[0.24em]">Core capabilities</p>
            <h2
              id="capabilities-title"
              className="display-title mt-2 text-[2.25rem] text-brand-ink sm:text-[2.85rem] lg:text-[3.2rem]"
            >
              Eight capabilities. One accountable partner.
            </h2>
          </div>
          <p className="max-w-md text-[1rem] leading-snug text-muted-foreground lg:pb-1.5 lg:text-right">
            Self-performed by RAS crews and delivered through six divisions—planned, on call or in
            an emergency.
          </p>
        </div>

        {/* Phones: compact list */}
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-lg border border-border sm:hidden">
          {coreCapabilities.map((capability) => (
            <li key={capability.id}>
              <Link
                to={capability.path}
                className="flex items-center gap-3.5 bg-white p-2.5 pr-3.5 transition-colors active:bg-tint"
              >
                <SiteImg
                  src={capability.images.hero.src}
                  srcSet={srcSetFor(capability.images.hero.src)}
                  sizes="64px"
                  alt=""
                  loading="lazy"
                  className="size-14 shrink-0 rounded-md object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[1rem] font-semibold uppercase leading-tight tracking-[0.02em] text-brand-ink">
                    {capability.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[0.92rem] text-muted-foreground">
                    {capability.summary}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        {/* Tablet & desktop: card grid */}
        <ul className="mt-7 hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {coreCapabilities.map((capability, index) => (
            <Reveal as="li" key={capability.id} delay={(index % 4) * 50} className="h-full">
              <Link
                to={capability.path}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-white transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_28px_50px_-34px_rgb(15_24_48/0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="relative block aspect-[5/2] overflow-hidden bg-navy-deep">
                  <SiteImg
                    src={capability.images.hero.src}
                    srcSet={srcSetFor(capability.images.hero.src)}
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    alt={capability.images.hero.alt}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] motion-reduce:transition-none"
                  />
                  <span
                    className="absolute left-3 top-3 grid size-9 place-items-center rounded-md bg-white text-brand shadow-sm"
                    aria-hidden="true"
                  >
                    <capability.icon className="size-[1.15rem]" strokeWidth={1.8} />
                  </span>
                </span>
                <span className="flex flex-1 flex-col p-4 lg:p-5">
                  <span className="font-display text-[1.08rem] font-semibold uppercase leading-[1.1] tracking-[0.02em] text-brand-ink lg:text-[1.15rem]">
                    {capability.title}
                  </span>
                  <span className="mt-1.5 line-clamp-2 text-[0.95rem] leading-snug text-muted-foreground">
                    {capability.summary}
                  </span>
                  <span className="mt-auto flex items-center justify-between gap-3 pt-3.5">
                    <span className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {primaryCode(capability.naics)
                        ? `NAICS ${primaryCode(capability.naics)}`
                        : capability.kicker}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-display text-[0.82rem] font-semibold uppercase tracking-[0.14em] text-brand">
                      Explore
                      <ArrowRight
                        className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* -------------------------------------------------------- Introduction -- */

function Introduction() {
  return (
    <section
      id="introduction"
      aria-labelledby="introduction-title"
      className="scroll-mt-28 border-t border-border bg-tint"
    >
      <div className="site-container">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <Reveal className="relative min-h-[15rem] overflow-hidden rounded-xl sm:min-h-[20rem]">
            <SiteImg
              src="/images/field/crew-briefing-sunrise.jpg"
              srcSet={srcSetFor("/images/field/crew-briefing-sunrise.jpg")}
              sizes="(min-width: 1024px) 40vw, 100vw"
              alt="RAS crew members reviewing the day’s plan on site at sunrise"
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
            <div className="surface-dark absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-deep/95 via-navy-deep/70 to-transparent px-5 pb-4 pt-12">
              <p className="font-display text-[1.04rem] font-semibold uppercase leading-snug tracking-[0.04em] text-on-dark">
                Work performed while operations continue.
              </p>
              <p className="mt-0.5 text-sm text-on-dark-muted">
                Manufacturing, distribution, utility and government sites.
              </p>
            </div>
          </Reveal>
          <Reveal className="flex flex-col justify-center">
            <p className="eyebrow tracking-[0.24em]">Company introduction</p>
            <h2
              id="introduction-title"
              className="display-title mt-2 text-[2.25rem] text-brand-ink sm:text-[2.85rem]"
            >
              Built for high-consequence environments.
            </h2>
            <Paragraphs items={capabilityStatement.introduction} className="max-w-2xl" />
            <ol className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
              {capabilityStatement.motto.map((step, index) => (
                <li key={step} className="bg-white px-4 py-4">
                  <span className="block h-1 w-8 bg-brand" aria-hidden="true" />
                  <span className="mt-3 block font-display text-[1.3rem] font-bold uppercase leading-tight text-brand-ink">
                    {step.replace(/\.$/, "")}
                  </span>
                </li>
              ))}
            </ol>
            <Link
              to="/why-choose-us"
              className="group mt-5 inline-flex min-h-11 items-center gap-2 self-start font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-brand"
            >
              Why clients choose RAS
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------ Contract sheet -- */

/** Everything a contracting officer needs, laid out like a capability statement. */
function ContractSheet() {
  const poc = companyInfo.pointOfContact;
  const placed = usePlaced();
  const identifiers = leadIdentifiers(placed, 5);
  const naicsCodes = ofCategory(placed, "naics");
  const rest = placed.filter((item) => !identifiers.includes(item) && item.category !== "naics");
  const credentials = rest.filter((item) =>
    ["training", "certification", "compliance", "business_classification"].includes(item.category),
  );
  const registrations = rest.filter((item) =>
    ["government_registration", "contractor_license", "coverage"].includes(item.category),
  );
  return (
    <section
      id="company-information"
      aria-labelledby="company-title"
      className="scroll-mt-28 bg-background"
    >
      <div className="site-container">
        <BandHeading
          id="company-title"
          eyebrow="Company information"
          title="Contract-ready."
          lead="Registered, certified and ready to engage—everything contracting officers and primes need in one place."
        />

        <Reveal className="mt-8 overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-56px_rgb(15_24_48/0.55)] ring-1 ring-border lg:mt-8">
          <header className="surface-dark relative isolate bg-navy-deep px-5 py-5 sm:px-7 lg:px-8 lg:py-6">
            <div className="diagonal-lines absolute inset-0 -z-10 opacity-20" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src="/brand/ras-logo-white.svg"
                  alt=""
                  width={88}
                  height={40}
                  className="h-9 w-auto sm:h-10"
                />
                <span className="h-9 w-px bg-on-dark/20" aria-hidden="true" />
                <p className="font-display text-[1.04rem] font-semibold uppercase leading-tight tracking-[0.08em] text-on-dark">
                  Right Angle Solutions, Inc.
                  <span className="block text-[0.88rem] tracking-[0.16em] text-mist">
                    Capability statement
                  </span>
                </p>
              </div>
              <a
                href={`mailto:${poc.email}`}
                className="inline-flex items-center gap-2 rounded-sm border border-on-dark/25 px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-on-dark transition-colors hover:border-on-dark/60"
              >
                <Mail className="size-4" aria-hidden="true" /> Email contracting
              </a>
            </div>
            {identifiers.length ? (
              <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-on-dark/12 sm:grid-cols-3 lg:grid-cols-5">
                {identifiers.map((item, index) => {
                  const cell = identifierCell(item);
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "bg-navy-deep/80 px-4 py-3",
                        index === identifiers.length - 1 &&
                          identifiers.length % 2 === 1 &&
                          "max-sm:col-span-2 sm:max-lg:col-span-1",
                      )}
                    >
                      <dt className="text-[0.86rem] font-medium text-on-dark-muted">
                        {cell.label}
                      </dt>
                      <dd className="mt-0.5 font-display text-[1.08rem] font-bold leading-tight tracking-[0.03em] text-on-dark">
                        {cell.copy ? (
                          <CopyValue value={cell.value} label={cell.label} tone="dark" />
                        ) : (
                          cell.value
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : null}
          </header>

          <div className="grid divide-y divide-border lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
            <div className="p-5 sm:p-7 lg:p-8">
              {naicsCodes.length ? (
                <>
                  <h3 className="flex items-baseline justify-between gap-3 font-display text-lg font-semibold uppercase tracking-[0.04em] text-brand-ink">
                    NAICS codes
                    <span className="text-sm font-medium normal-case tracking-normal text-muted-foreground">
                      {naicsCodes.length} {naicsCodes.length === 1 ? "code" : "codes"}
                    </span>
                  </h3>
                  <ul className="mt-3 grid border-t border-border sm:grid-cols-2 sm:gap-x-6">
                    {naicsCodes.map((naics) => {
                      const division = naicsDivision[naics.number];
                      const row = (
                        <>
                          <span className="font-display text-[1rem] font-bold tabular-nums tracking-[0.04em] text-brand">
                            {naics.number}
                          </span>
                          <span
                            className="text-[1rem] leading-snug text-foreground group-hover:text-brand"
                            title={division ? `${divisionTitle(division)} division` : undefined}
                          >
                            {naics.name}
                          </span>
                        </>
                      );
                      const rowClass =
                        "group grid grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-x-3 py-2.5 transition-colors hover:bg-tint/70";
                      return (
                        <li key={naics.id} className="border-b border-border">
                          {division ? (
                            <Link to={division} className={rowClass}>
                              {row}
                            </Link>
                          ) : (
                            <span className={rowClass}>{row}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : null}
              <Link
                to="/why-choose-us"
                hash="credentials"
                className="group mt-5 inline-flex items-center gap-2 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-brand hover:text-brand-ink"
              >
                All licenses &amp; credentials
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>

            <div className="flex flex-col gap-6 p-5 sm:p-7 lg:p-8">
              {credentials.length ? (
                <div>
                  <h3 className="font-display text-lg font-semibold uppercase tracking-[0.04em] text-brand-ink">
                    Certifications, training &amp; compliance
                  </h3>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {credentials.map((credential) => (
                      <li
                        key={credential.id}
                        className="inline-flex items-baseline gap-1.5 rounded-md bg-tint px-2.5 py-1 text-[0.92rem] font-medium text-brand-ink ring-1 ring-inset ring-border"
                      >
                        {label(credential)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {registrations.length ? (
                <div>
                  <h3 className="font-display text-lg font-semibold uppercase tracking-[0.04em] text-brand-ink">
                    Registrations &amp; licenses
                  </h3>
                  <ul className="mt-3 grid gap-x-5 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {registrations.map((registration) => {
                      const number = shownNumber(registration);
                      return (
                        <li
                          key={registration.id}
                          className="flex items-center gap-2.5 text-[1rem] text-foreground"
                        >
                          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-mist-soft text-brand ring-1 ring-inset ring-mist">
                            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                          </span>
                          {number ? `${label(registration)} ${number}` : label(registration)}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
              <div className="mt-auto rounded-xl bg-tint p-4 ring-1 ring-inset ring-border">
                <p className="flex items-center gap-2 font-display text-[1.04rem] font-semibold uppercase tracking-[0.06em] text-brand-ink">
                  <UserRound className="size-4 text-brand" aria-hidden="true" />
                  {poc.label}
                </p>
                <ul className="mt-3 grid gap-2 text-[1rem] text-foreground [&>li]:min-w-0">
                  <li>
                    <a
                      href={`mailto:${poc.email}`}
                      className="flex min-w-0 items-center gap-2.5 hover:text-brand"
                    >
                      <Mail className="size-4 shrink-0 text-brand" aria-hidden="true" />
                      <span className="min-w-0 truncate">
                        <Email address={poc.email} />
                      </span>
                    </a>
                  </li>
                  <li>
                    <a href={poc.tel} className="flex items-center gap-2.5 hover:text-brand">
                      <Phone className="size-4 shrink-0 text-brand" aria-hidden="true" />
                      {poc.phone}
                    </a>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      <AddressText lines={HEADQUARTERS_LINES} />
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Globe className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    {companyInfo.website}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
