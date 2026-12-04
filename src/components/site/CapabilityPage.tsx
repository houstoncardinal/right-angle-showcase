import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Check, MapPin } from "lucide-react";

import { capabilities, capabilityById, type Capability } from "@/data/capabilities";
import { CAPABILITY_STATEMENT_URL, getPastPerformance, naicsCodes } from "@/data/company";
import { emergencyFaq, startFaq } from "@/data/faqs";
import { markets } from "@/data/markets";
import { SERVICE_REQUEST_URL, divisions } from "@/data/site";
import { capabilityService, faqPage, webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { actionPromises } from "./DivisionPage";
import {
  BandHeading,
  BandIcon,
  FaqBand,
  LandingHero,
  PanelStrip,
  PartnerBand,
  PhotoCredit,
  PillarBand,
  StatBand,
  StepBadge,
} from "./Landing";
import { ButtonLink, Reveal } from "./Shared";

const MOTTO = [
  "Understand the mission",
  "Remove obstacles",
  "Execute with precision",
  "Deliver results",
];

const capabilityFaqs = (capability: Capability) => [...capability.faqs, emergencyFaq, startFaq];

/** <head> for a capability route: meta, canonical and Service/FAQ/breadcrumb schema. */
export function capabilityHead(capability: Capability) {
  return pageHead({
    title: capability.metaTitle,
    description: capability.metaDescription,
    path: capability.path,
    image: capability.images.hero.src,
    imageAlt: capability.images.hero.alt,
    schema: [
      ...webPage({
        path: capability.path,
        name: capability.metaTitle,
        description: capability.metaDescription,
        image: capability.images.hero.src,
        about: `${capability.path}#service`,
        trail: [
          { name: "Capabilities", path: "/capabilities" },
          { name: capability.title, path: capability.path },
        ],
      }),
      capabilityService(capability),
      faqPage(capability.path, capabilityFaqs(capability)),
    ],
  });
}

export function CapabilityPage({ capability }: { capability: Capability }) {
  const number = capabilities.findIndex((item) => item.id === capability.id) + 1;
  const lead = divisions.find((division) => division.path === capability.division)!;
  const supporting = capability.supporting
    .map((path) => divisions.find((division) => division.path === path))
    .filter((division): division is (typeof divisions)[number] => Boolean(division));
  const proof = capability.proof.map(getPastPerformance);
  const served = markets.filter((market) => capability.markets.includes(market.path));
  const codes = naicsCodes.filter((naics) => capability.naics.includes(naics.code));
  const related = capability.related
    .map((id) => capabilityById[id])
    .filter(Boolean) as Capability[];

  return (
    <>
      <LandingHero
        crumbs={[{ label: "Capabilities", to: "/capabilities" }, { label: capability.title }]}
        kicker={capability.kicker}
        title={capability.title}
        titleClassName="lg:text-[4.4rem]"
        text={
          <>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-mist sm:text-base">
              {capability.summary}
            </p>
            <p className="mt-4">{capability.heroText}</p>
          </>
        }
        image={capability.images.hero.src}
        imageAlt={capability.images.hero.alt}
        statement={capability.statement}
        actions={
          <>
            <ButtonLink href={SERVICE_REQUEST_URL} icon="external">
              Request Service
            </ButtonLink>
            <ButtonLink to="/contact" variant="outline">
              Talk to our team
            </ButtonLink>
          </>
        }
      />

      {/* What's included */}
      <PillarBand
        id="scope"
        eyebrow={`Capability ${String(number).padStart(2, "0")} · What's included`}
        title={`${capability.title}, end to end.`}
        lead={capability.summary}
        items={capability.scope.map((item) => ({
          key: item.title,
          title: item.title,
          text: item.text,
          icon: <BandIcon icon={item.icon} className="size-14" />,
        }))}
      />

      {/* Overview — experience & expertise */}
      <section aria-labelledby="overview-title" className="border-y border-border bg-card">
        <div className="site-container grid gap-12 py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20 lg:py-20">
          <Reveal>
            <p className="eyebrow tracking-[0.24em]">How RAS delivers it</p>
            <h2
              id="overview-title"
              className="display-title mt-2 text-[2.3rem] text-brand-ink sm:text-5xl"
            >
              {capability.overview.title}
            </h2>
            <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed text-muted-foreground lg:text-lg">
              {capability.overview.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            {/* Delivered by */}
            <div className="mt-8 overflow-hidden rounded-sm border border-border bg-background">
              <Link
                to={lead.path}
                className="group flex items-center gap-4 border-b border-border p-5 transition-colors hover:bg-mist-soft/40"
              >
                <img src={lead.icon.dark} alt="" width={36} height={50} className="h-10 w-auto" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Led by the {lead.title} division
                  </span>
                  <span className="block font-display text-xl font-semibold uppercase text-brand-ink group-hover:text-brand">
                    {lead.title} — {lead.tagline}
                  </span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-brand transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <div className="flex flex-wrap items-center gap-2 p-4">
                <span className="mr-1 font-display text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Supported by
                </span>
                {supporting.map((division) => (
                  <Link
                    key={division.path}
                    to={division.path}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-[0.1em] text-brand-ink transition-colors hover:border-brand hover:text-brand"
                  >
                    <img
                      src={division.icon.dark}
                      alt=""
                      width={36}
                      height={50}
                      className="h-4 w-auto"
                    />
                    {division.title}
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={120} className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              {capability.images.gallery.map((image, index) => (
                <figure
                  key={image.src}
                  className={cn(
                    "relative overflow-hidden rounded-sm bg-navy shadow-card",
                    index === 0
                      ? "col-span-2 aspect-[16/9]"
                      : "col-span-2 aspect-[16/8] sm:col-span-1 sm:aspect-[4/3]",
                  )}
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover"
                  />
                  <PhotoCredit src={image.src} />
                </figure>
              ))}
              <div className="surface-dark col-span-2 flex flex-col justify-center rounded-sm bg-navy-deep p-5 sm:col-span-1">
                <p className="font-display text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-mist">
                  Credentials
                </p>
                <ul className="mt-3 space-y-2">
                  {capability.credentials.map((credential) => (
                    <li
                      key={credential}
                      className="flex items-center gap-2.5 text-[0.92rem] text-on-dark"
                    >
                      <Check
                        className="size-3.5 shrink-0 text-mist"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                      {credential}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {codes.length ? (
              <div className="rounded-sm border border-border bg-background p-5">
                <p className="font-display text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  NAICS codes
                </p>
                <ul className="mt-3 space-y-2">
                  {codes.map((code) => (
                    <li key={code.code} className="flex items-baseline gap-3 text-[0.95rem]">
                      <span className="w-16 shrink-0 font-display font-bold tracking-[0.04em] text-brand">
                        {code.code}
                      </span>
                      <span className="text-foreground/85">{code.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Reveal>
        </div>
      </section>

      {/* Proven results — or markets when there is little past performance */}
      {proof.length >= 2 ? (
        <PanelStrip
          id="proven-results"
          eyebrow="Proven results"
          title="Past performance."
          lead={`Engagements where RAS delivered ${capability.title.toLowerCase()}—from the RAS capability statement.`}
          label={`${capability.title} past performance`}
          panels={proof.map((item) => ({
            key: item.id,
            title: item.client,
            tagline: item.scope,
            image: item.image,
            imageAlt: item.client,
            metric: item.metric,
            tag: "Past performance",
          }))}
          action={{ label: "All past performance", to: "/capabilities" }}
        />
      ) : (
        <PanelStrip
          id="markets-served"
          eyebrow="Markets served"
          title="Where this capability delivers."
          lead={
            proof.length === 1
              ? `Proven at ${proof[0]!.client} (${proof[0]!.metric.value}, ${proof[0]!.metric.label.toLowerCase()}) and delivered across these markets.`
              : "Delivered across the markets RAS serves."
          }
          label="Markets served"
          panels={served.map((market) => ({
            key: market.path,
            title: market.title,
            tagline: market.tagline,
            description: market.description,
            image: market.image,
            imageAlt: market.imageAlt,
            to: market.path,
            tag: "Market",
          }))}
          action={{ label: "All markets", to: "/markets" }}
        />
      )}

      <StatBand label={`${capability.title} by the numbers`} stats={capability.stats} />

      {/* How we deliver */}
      <PillarBand
        id="approach"
        eyebrow="How we deliver"
        title="Understand. Remove. Execute. Deliver."
        lead="Four commitments that guide every RAS engagement—applied to this capability."
        items={MOTTO.map((step, index) => ({
          key: step,
          title: step,
          text: capability.approach[index],
          icon: <StepBadge n={index + 1} />,
        }))}
      />

      {/* Where we work */}
      <section aria-labelledby="environments-title" className="border-y border-border bg-card">
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="environments-title"
            eyebrow="Where we work"
            title="Built for active, high-consequence environments."
            lead="Operations continue while we work—so every plan protects the people, the schedule and the mission."
          />
          <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <Reveal
              as="ul"
              className="grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-2 lg:grid-cols-1"
            >
              {capability.environments.map((environment) => (
                <li key={environment} className="flex items-center gap-3 bg-background px-5 py-4">
                  <MapPin className="size-4 shrink-0 text-brand" aria-hidden="true" />
                  <span className="font-display text-[1rem] font-semibold uppercase tracking-[0.04em] text-brand-ink">
                    {environment}
                  </span>
                </li>
              ))}
            </Reveal>
            <ul
              className={cn(
                "grid gap-4",
                served.length > 1 && "sm:grid-cols-2",
                served.length >= 3 && "xl:grid-cols-3",
              )}
            >
              {served.map((market, index) => (
                <Reveal as="li" key={market.path} delay={index * 80}>
                  <Link
                    to={market.path}
                    className="group relative block h-full min-h-56 overflow-hidden rounded-sm bg-navy"
                  >
                    <img
                      src={market.image}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span
                      className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,color-mix(in_oklab,var(--navy-deep)_90%,transparent))]"
                      aria-hidden="true"
                    />
                    <span className="absolute inset-x-0 bottom-0 p-5">
                      <span className="block font-display text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-mist">
                        Market
                      </span>
                      <span className="mt-1 flex items-center justify-between gap-3 font-display text-xl font-semibold uppercase leading-tight text-on-dark">
                        {market.title}
                        <ArrowRight
                          className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-1 block text-sm text-on-dark/80">{market.tagline}</span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <FaqBand
        faqs={capabilityFaqs(capability)}
        lead={`Common questions about ${capability.title.toLowerCase()} from Right Angle Solutions.`}
        aside={
          <div className="rounded-sm border border-border bg-card p-6">
            <p className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand-ink">
              <BadgeCheck className="size-4 text-brand" aria-hidden="true" />
              From our capability statement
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
        eyebrow="Related capabilities"
        title="Capabilities that work together."
        lead={
          <Link
            to="/capabilities"
            className="group inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
          >
            All eight capabilities
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        }
        items={related.map((item) => ({
          key: item.id,
          title: item.title,
          text: item.summary,
          icon: <BandIcon icon={item.icon} className="size-14" />,
          to: item.path,
          cta: "View capability",
        }))}
      />

      <PartnerBand
        eyebrow="One accountable partner"
        title="Let’s scope your requirement."
        text={`Tell us about the site, the mission and the timeline—our ${lead.title} division and the rest of RAS will take it from there.`}
        primary={{ label: "Contact our team", to: "/contact" }}
        promises={actionPromises}
        image={capability.images.hero.src}
      />
    </>
  );
}
