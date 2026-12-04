import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, FileText, Phone, Send } from "lucide-react";

import {
  CAPABILITY_STATEMENT_URL,
  capabilityStatement,
  naicsFor,
  pastPerformanceFor,
} from "@/data/company";
import { capabilitiesFor } from "@/data/capabilities";
import { divisionFaqs } from "@/data/faqs";
import { marketsForDivision } from "@/data/markets";
import {
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  SERVICE_REQUEST_URL,
  divisions,
  type Division,
} from "@/data/site";
import { cn } from "@/lib/utils";
import {
  BandHeading,
  BandIcon,
  FaqBand,
  LandingHero,
  PanelStrip,
  PhotoCredit,
  PartnerBand,
  PillarBand,
  StatBand,
  StepBadge,
} from "./Landing";
import { pillarIcons } from "./pillars";
import { ButtonLink, CheckList, Reveal } from "./Shared";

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
  },
  {
    icon: <FileText className="size-8" strokeWidth={1.6} />,
    title: "Capability statement",
    text: "Download the RAS capability statement (PDF).",
    href: CAPABILITY_STATEMENT_URL,
  },
];

export function DivisionPage({ division }: { division: Division }) {
  const others = divisions.filter((item) => item.path !== division.path);
  const served = marketsForDivision(division.path);
  const proof = pastPerformanceFor(division.path);
  const naics = naicsFor(division.path);
  const faqs = divisionFaqs(division);
  const number = divisions.findIndex((item) => item.path === division.path) + 1;

  return (
    <>
      <LandingHero
        crumbs={[{ label: "Divisions", to: "/divisions" }, { label: division.title }]}
        icon={division.icon.light}
        kicker={division.lines}
        title={division.title}
        titleClassName="sm:text-[5rem] lg:text-[6rem]"
        text={division.heroText}
        image={division.images.hero}
        imageAlt={`${division.title} division — Right Angle Solutions crews at work`}
        statement={division.statement}
        actions={
          <>
            <ButtonLink href={SERVICE_REQUEST_URL} icon="external">
              Request Service
            </ButtonLink>
            <ButtonLink to="/contact" variant="outline">
              {division.cta.label}
            </ButtonLink>
          </>
        }
      />

      {/* Capabilities — the division's pillars */}
      <PillarBand
        id="capabilities"
        eyebrow={`Division ${String(number).padStart(2, "0")} · ${division.title} services`}
        title={`${division.capabilities.length} service lines. One accountable team.`}
        lead={division.overview}
        items={division.capabilities.map((capability) => ({
          key: capability.id,
          title: capability.title,
          lines: capability.lines,
          icon: <BandIcon icon={capability.icon} className="size-14" />,
          href: `#${capability.id}`,
          cta: "Details",
        }))}
      />

      {/* Experience & expertise */}
      <section aria-labelledby="expertise-title" className="border-y border-border bg-card">
        <div className="site-container grid gap-12 py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-20 lg:py-20">
          <Reveal>
            <p className="eyebrow tracking-[0.24em]">Experience you can verify</p>
            <h2
              id="expertise-title"
              className="display-title mt-2 text-[2.3rem] text-brand-ink sm:text-5xl"
            >
              {division.intro.title}
            </h2>
            <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed text-muted-foreground lg:text-lg">
              {division.intro.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            {naics.length ? (
              <div className="mt-8">
                <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  NAICS codes
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {naics.map((code) => (
                    <li
                      key={code.code}
                      className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2 text-sm"
                    >
                      <span className="font-display font-bold tracking-[0.06em] text-brand">
                        {code.code}
                      </span>
                      <span className="text-foreground/80">{code.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Reveal>

          <Reveal delay={120} className="relative">
            <img
              src={division.images.feature}
              alt={`${division.title} work by Right Angle Solutions`}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-sm object-cover shadow-card"
            />
            {proof.length ? (
              <div className="surface-dark relative -mt-16 ml-4 mr-4 rounded-sm bg-navy-deep p-6 shadow-card sm:ml-10 sm:mr-0 sm:p-7 lg:-ml-10">
                <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-mist">
                  Proven with
                </p>
                <ul className="mt-4 divide-y divide-on-dark/10">
                  {proof.map((item) => (
                    <li key={item.id} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="font-display text-lg font-semibold uppercase leading-tight text-on-dark">
                        {item.client}
                      </span>
                      <span className="shrink-0 font-display text-sm font-bold text-mist">
                        {item.metric.value}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/capabilities"
                  hash="past-performance"
                  className="mt-4 inline-flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.18em] text-on-dark-muted transition-colors hover:text-on-dark"
                >
                  Past performance <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </Reveal>
        </div>
      </section>

      {/* Capability detail rows */}
      <section aria-label={`${division.title} capabilities in detail`} className="bg-background">
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            eyebrow="In detail"
            title="What each service line covers."
            lead="Every service is available on a planned or emergency basis—scoped, staffed and delivered by one accountable team."
          />
          <div className="mt-12 space-y-6">
            {division.capabilities.map((capability, index) => (
              <Reveal
                as="article"
                key={capability.id}
                className="scroll-mt-32 overflow-hidden rounded-sm border border-border bg-card"
              >
                <div
                  id={capability.id}
                  className={cn(
                    "grid scroll-mt-32 lg:grid-cols-2",
                    index % 2 === 1 && "lg:[&>*:first-child]:order-2",
                  )}
                >
                  <div className="relative min-h-64 overflow-hidden bg-navy lg:min-h-full">
                    <img
                      src={capability.image}
                      alt={`${capability.title} — Right Angle Solutions`}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover"
                    />
                    <PhotoCredit src={capability.image} className="bottom-2 right-2" />
                    <span className="absolute left-0 top-0 bg-brand px-4 py-2 font-display text-lg font-bold text-primary-foreground">
                      {String(index + 1).padStart(2, "0")} /{" "}
                      {String(division.capabilities.length).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="p-7 sm:p-10">
                    <BandIcon icon={capability.icon} className="size-11" />
                    <h3 className="display-title mt-4 text-[2rem] text-brand-ink sm:text-[2.4rem]">
                      {capability.title}
                    </h3>
                    <div className="mt-3 h-1 w-12 bg-brand" aria-hidden="true" />
                    <div className="mt-5 space-y-4 text-[1.05rem] leading-relaxed text-muted-foreground">
                      {capability.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                    <CheckList items={capability.items} columns={2} className="mt-5" />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Core capabilities this division leads or supports */}
      <PillarBand
        id="core-capabilities"
        className="border-t border-border bg-card"
        cellClassName="bg-card hover:bg-background"
        eyebrow="Core capabilities"
        title={`Where ${division.title} fits.`}
        lead={
          <>
            The capabilities from our capability statement that the {division.title} division leads
            or supports.{" "}
            <Link to="/capabilities" className="font-semibold text-brand hover:underline">
              All capabilities
            </Link>
          </>
        }
        items={capabilitiesFor(division.path).map((capability) => ({
          key: capability.id,
          title: capability.title,
          text: capability.summary,
          meta:
            capability.division === division.path
              ? "Led by this division"
              : "Supported by this division",
          icon: <BandIcon icon={capability.icon} className="size-14" />,
          to: capability.path,
          cta: "View capability",
        }))}
      />

      {/* Proven results — or markets served when there is one project */}
      {proof.length >= 2 ? (
        <PanelStrip
          id="proven-results"
          eyebrow="Proven results"
          title="Trusted where it matters most."
          lead={`Engagements where our ${division.title} capabilities delivered—from the RAS capability statement.`}
          panels={proof.map((item) => ({
            key: item.id,
            title: item.client,
            tagline: item.scope,
            image: item.image,
            metric: item.metric,
            tag: "Past performance",
          }))}
          action={{ label: "View all past performance", to: "/capabilities" }}
        />
      ) : (
        <PanelStrip
          id="markets-served"
          eyebrow="Markets served"
          title="Where this division delivers."
          lead={`${division.title} supports ${served.length} of the four markets we serve nationwide.`}
          panels={served.map((market) => ({
            key: market.path,
            title: market.title,
            tagline: market.tagline,
            description: market.evidence[division.path]?.quote,
            image: market.image,
            imageAlt: market.imageAlt,
            to: market.path,
            tag: "Market",
          }))}
          action={{ label: "View all markets", to: "/markets" }}
        />
      )}

      <StatBand label={`${division.title} by the numbers`} stats={division.stats} />

      {/* How we deliver */}
      <PillarBand
        id="approach"
        eyebrow="How we deliver"
        title="Understand. Remove. Execute. Deliver."
        lead="The same four commitments guide every RAS engagement."
        items={capabilityStatement.motto.map((step, index) => ({
          key: step,
          title: step.replace(/\.$/, ""),
          text: division.approach[index],
          icon: <StepBadge n={index + 1} />,
        }))}
      />

      {/* Markets served (when the strip above showed past performance) */}
      {proof.length >= 2 && served.length ? (
        <section aria-labelledby="served-title" className="border-t border-border bg-card">
          <div className="site-container py-14 lg:py-20">
            <BandHeading
              id="served-title"
              eyebrow="Markets served"
              title="Where this division delivers."
              lead={`${division.title} supports ${served.length} of the four markets we serve nationwide.`}
            />
            <ul
              className={cn(
                "mt-10 grid gap-4 sm:grid-cols-2",
                served.length >= 4 ? "lg:grid-cols-4" : served.length === 3 && "lg:grid-cols-3",
              )}
            >
              {served.map((market, index) => {
                const evidence = market.evidence[division.path];
                return (
                  <Reveal as="li" key={market.path} delay={index * 80} className="h-full">
                    <Link
                      to={market.path}
                      className="group flex h-full flex-col overflow-hidden rounded-sm border border-border bg-background transition-[border-color,box-shadow] hover:border-brand/40 hover:shadow-card"
                    >
                      <span className="relative block aspect-[16/9] overflow-hidden">
                        <img
                          src={market.image}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </span>
                      <span className="flex flex-1 flex-col p-5">
                        <span className="font-display text-xl font-semibold uppercase leading-tight text-brand-ink group-hover:text-brand">
                          {market.title}
                        </span>
                        <span className="mt-1 text-sm text-muted-foreground">{market.tagline}</span>
                        {evidence ? (
                          <span className="mt-4 border-l-2 border-brand/30 pl-3 text-sm italic leading-snug text-foreground/75">
                            “{evidence.quote}”
                          </span>
                        ) : null}
                        <span className="mt-auto flex items-center justify-between pt-5 font-display text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                          Explore market
                          <ArrowRight
                            className="size-4 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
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

      <FaqBand
        faqs={faqs}
        lead={`Answers to common questions about the RAS ${division.title} division.`}
        aside={
          <div className="rounded-sm border border-border bg-card p-6">
            <p className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand-ink">
              <BadgeCheck className="size-4 text-brand" aria-hidden="true" />
              Facts from our capability statement
            </p>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-muted-foreground">
              Figures, registrations and past performance on this page come from the official RAS
              capability statement.
            </p>
            <ButtonLink
              href={CAPABILITY_STATEMENT_URL}
              variant="ghost"
              icon="external"
              className="mt-5 w-full"
            >
              Download PDF
            </ButtonLink>
          </div>
        }
      />

      <PillarBand
        id="related"
        className="border-t border-border bg-card"
        cellClassName="bg-card hover:bg-background"
        eyebrow="Connected expertise"
        title="Explore other divisions."
        lead={
          <Link
            to="/divisions"
            className="group inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
          >
            All six divisions
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        }
        items={others.map((item) => {
          const Icon = pillarIcons[item.slug]!;
          return {
            key: item.path,
            title: item.title,
            lines: item.lines,
            icon: <Icon className="size-14" />,
            to: item.path,
          };
        })}
      />

      <PartnerBand
        eyebrow="One accountable partner"
        title={division.cta.title}
        text={division.cta.text}
        primary={{ label: division.cta.label, to: "/contact" }}
        promises={actionPromises}
        image={division.images.hero}
      />
    </>
  );
}
