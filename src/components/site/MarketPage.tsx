import {
  BadgeCheck,
  Car,
  Factory,
  FerrisWheel,
  Hotel,
  Landmark,
  Leaf,
  Plane,
  Quote,
  Store,
  Truck,
  Warehouse,
  Waves,
} from "lucide-react";

import { Check } from "@/components/site/icons";
import { industries } from "@/data/content";
import { marketFaqs } from "@/data/faqs";
import { markets, type Market } from "@/data/markets";
import { SERVICE_REQUEST_URL, divisions } from "@/data/site";
import { cn } from "@/lib/utils";
import { FederalCredentials } from "./FederalCredentials";
import { QuestionsAside, actionPromises } from "./DivisionPage";
import {
  BandIcon,
  ExploreNavigator,
  FaqBand,
  LandingHero,
  PartnerBand,
  PillarBand,
} from "./Landing";
import { pillarIcons } from "./pillars";
import { ButtonLink, Reveal, TrustBadges } from "./Shared";
import { useFill } from "./credentials/context";

import { srcSetFor } from "@/data/image-catalog";
const industryIcons = [Warehouse, Landmark, Car, Factory, Plane, Store, Hotel, FerrisWheel, Truck];
export const industryIcon = (name: string) => industryIcons[industries.indexOf(name)] ?? Factory;

/** One icon per market, in the order markets are listed. */
export const MARKET_ICONS = [Factory, Landmark, Waves, Leaf];
export const marketIcon = (path: string) =>
  MARKET_ICONS[markets.findIndex((item) => item.path === path)] ?? Factory;

export function MarketPage({ market }: { market: Market }) {
  // Every market is served by all six divisions — no division is paired with
  // a market unless the owner explicitly asks for it.
  const marketDivisions = divisions;
  const faqs = marketFaqs(
    market,
    marketDivisions.map((division) => division.title),
  );
  const number = markets.findIndex((item) => item.path === market.path) + 1;

  // Flow for a buyer: what this market needs → who delivers it → proof →
  // numbers → registrations (federal) → who we serve → answers → act → explore.
  return (
    <div className="compact-sections">
      <LandingHero
        crumbs={[{ label: "Markets", to: "/markets" }, { label: market.title }]}
        kicker={["Markets we serve", market.tagline]}
        title={market.title}
        subtitle={market.heading}
        titleClassName="sm:text-[4rem] lg:text-[4.75rem]"
        text={market.metaDescription}
        image={market.image}
        imageAlt={market.imageAlt}
        compact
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

      <TrustBadges
        {...(market.slug === "federal-defense"
          ? {
              text: "Industry-recognized safety credentials and memberships, alongside our active federal registrations.",
            }
          : {})}
      />

      {/* 1. Overview: what this market needs, and the capabilities that answer it */}
      <MarketOverview market={market} number={number} />

      {/* 2. Who delivers it */}
      <PillarBand
        id="divisions"
        eyebrow={market.tagline}
        title="The divisions behind it."
        lead={`All six divisions deliver for ${market.title.toLowerCase()} clients—through one accountable partner.`}
        items={marketDivisions.map((division) => {
          const Icon = pillarIcons[division.slug]!;
          return {
            key: division.path,
            title: division.title,
            lines: division.lines,
            icon: <Icon className="size-14" />,
            to: division.path,
          };
        })}
      />

      {/* 4. Federal readiness (government markets): why federal clients choose RAS,
          certifications & compliance, and government registrations. */}
      {market.showRegistrations ? (
        <FederalCredentials
          variant="full"
          placement="summary_government"
          id="registrations"
          lead="Active federal registrations, trained crews and the execution standards contracting officers and prime contractors look for."
        />
      ) : null}

      {/* 5. Who we serve */}
      <PillarBand
        id="sectors"
        className="border-t border-border bg-card"
        cellClassName="bg-card"
        eyebrow="Sectors"
        title="Who we serve."
        lead={`Industries we support across the ${market.title.toLowerCase()} market.`}
        items={market.sectors.map((sector) => ({
          key: sector,
          title: sector,
          icon: <BandIcon icon={industryIcon(sector)} className="size-12" />,
        }))}
      />

      {/* Client perspective */}
      {market.testimonial ? (
        <section
          aria-label="Client perspective"
          className="surface-dark relative isolate overflow-hidden bg-navy"
        >
          <div className="diagonal-lines absolute inset-0 -z-10 opacity-30" aria-hidden="true" />
          <Reveal className="site-container max-w-4xl py-11 text-center sm:py-12 lg:py-16">
            <Quote className="mx-auto size-12 text-mist" aria-hidden="true" />
            <blockquote className="mt-6 font-display text-[1.6rem] font-medium leading-snug text-on-dark sm:text-[2.1rem]">
              “{market.testimonial.quote}”
            </blockquote>
            <p className="mt-6 font-display text-lg font-semibold uppercase tracking-[0.1em] text-on-dark">
              {market.testimonial.name}
            </p>
            <p className="text-sm text-on-dark-muted">{market.testimonial.role}</p>
          </Reveal>
        </section>
      ) : null}

      {/* 6. Answers */}
      <FaqBand
        faqs={faqs}
        lead={`Common questions about RAS in the ${market.title.toLowerCase()} market.`}
        aside={<QuestionsAside />}
      />

      {/* 7. Act */}
      <PartnerBand
        eyebrow="One accountable partner"
        title="Let’s talk about your operation."
        text={`From planning to emergency response, RAS brings all six divisions to every ${market.title.toLowerCase()} engagement.`}
        primary={{ label: "Contact our team", to: "/contact" }}
        promises={actionPromises}
        image={market.image}
      />

      {/* 8. Explore the other markets */}
      <ExploreNavigator
        id="all-markets"
        eyebrow="Markets we serve"
        title="Explore other markets."
        all={{ to: "/markets", label: "All markets" }}
        current={market.path}
        items={markets.map((item) => ({
          to: item.path,
          title: item.title,
          icon: marketIcon(item.path),
        }))}
      />
    </div>
  );
}

/**
 * The market brief: what this market needs (headline, summary, credentials)
 * beside a supporting photo, and the six key capabilities as a checked grid.
 * Compact by design: the brief beside a landscape photo (never stretched
 * taller than the file), then the capabilities in one row across.
 */
function MarketOverview({ market, number }: { market: Market; number: number }) {
  // Copy that cites a credential is filled from the live records.
  const { list } = useFill();
  const highlights = list(market.highlights);
  const intro = list(market.intro);
  const MarketIcon = marketIcon(market.path);
  return (
    <section
      id="overview"
      aria-labelledby="overview-title"
      className="scroll-mt-28 border-b border-border bg-white"
    >
      <div className="site-container py-8 sm:py-10 lg:py-11">
        <div className="grid gap-y-5 md:grid-cols-12 md:gap-x-7 lg:gap-x-10 lg:gap-y-6">
          {/* Brief */}
          <Reveal className="md:col-span-7 lg:col-span-8">
            <div className="flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-brand text-white">
                <MarketIcon className="size-4" aria-hidden="true" />
              </span>
              <p className="eyebrow tracking-[0.22em]">Market overview</p>
            </div>
            <h2
              id="overview-title"
              className="display-title mt-3.5 text-balance text-[1.95rem] leading-[1.02] text-brand-ink sm:text-[2.4rem] md:text-[2.15rem] lg:text-[2.6rem]"
            >
              {market.description}
            </h2>
            <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label="At a glance">
              {highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-brand/15 bg-tint px-2.5 py-1 font-display text-[0.8rem] font-semibold uppercase tracking-[0.12em] text-brand sm:text-[0.84rem]"
                >
                  <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
                  {highlight.replace(/\.$/, "")}
                </li>
              ))}
            </ul>
            {/* The full brief, always visible—no "Read more". */}
            <div className="mt-4 space-y-3 text-[1.02rem] leading-relaxed text-muted-foreground lg:text-[1.04rem]">
              {intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </Reveal>

          {/* Photo at a landscape shape close to the file's own, sized to the
              column it fills, so it is never enlarged past its pixels. */}
          <Reveal delay={100} className="md:col-span-5 lg:col-span-4">
            <figure className="relative overflow-hidden rounded-lg bg-navy shadow-card">
              <img
                src={market.overview.src}
                srcSet={srcSetFor(market.overview.src)}
                sizes="(min-width: 1280px) 27rem, (min-width: 1024px) 32vw, (min-width: 768px) 40vw, calc(100vw - 2.5rem)"
                alt={market.overview.alt}
                width={1600}
                height={1067}
                loading="lazy"
                decoding="async"
                className="aspect-[3/2] w-full object-cover md:aspect-[4/3]"
              />
              <div
                className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-navy-deep/85 via-navy-deep/30 to-transparent"
                aria-hidden="true"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-3.5 sm:p-4">
                <span className="min-w-0">
                  <span className="block font-display text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-mist">
                    {market.tagline.replace(/\.$/, "")}
                  </span>
                  <span className="mt-0.5 block font-display text-[1.05rem] font-bold uppercase leading-tight tracking-[0.04em] text-white sm:text-lg">
                    {market.title}
                  </span>
                </span>
                <span className="hidden shrink-0 font-display text-[0.74rem] font-semibold uppercase tracking-[0.18em] text-white/80 sm:block md:hidden">
                  {market.sectors.length} sectors served
                </span>
              </figcaption>
            </figure>
          </Reveal>

          {/* Key capabilities: one row across the section (four columns on
              desktop) keeps the brief short. */}
          <Reveal delay={60} className="md:col-span-12">
            <div className="rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 sm:px-5">
                <h3 className="font-display text-[0.84rem] font-semibold uppercase tracking-[0.2em] text-brand">
                  Key capabilities
                </h3>
                <span className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {market.capabilities.length} services
                </span>
              </div>
              <ol className="grid sm:grid-cols-2 lg:grid-cols-4">
                {market.capabilities.map((capability, index) => (
                  <li
                    key={capability}
                    className={cn(
                      "flex items-center gap-2.5 border-border px-4 py-2 sm:px-5",
                      index > 0 && "border-t",
                      // Rules between rows and columns for each layout.
                      index === 1 && "sm:border-t-0",
                      index % 2 === 1 && "sm:border-l",
                      index < 4 ? "lg:border-t-0" : "lg:border-t",
                      index % 4 === 0 ? "lg:border-l-0" : "lg:border-l",
                    )}
                  >
                    <Check
                      className="size-4 shrink-0 text-brand"
                      strokeWidth={2.4}
                      aria-hidden="true"
                    />
                    <span className="text-[0.96rem] font-medium leading-snug text-brand-ink">
                      {capability}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
