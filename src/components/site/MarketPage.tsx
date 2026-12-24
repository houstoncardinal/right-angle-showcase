import { Fragment } from "react";
import {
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

import { Link } from "@tanstack/react-router";

import { ArrowRight, Check } from "@/components/site/icons";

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
 * The market brief.
 *   Desktop: photo on the left at full height; on the right the headline and
 *   lead, then the supporting copy and key facts beside the capabilities
 *   list, both finishing level with the photo's bottom edge.
 *   Tablet / phone: headline and lead, a wide photo, supporting copy and
 *   key facts, then capabilities.
 * The full file is used where the photo is cropped tall, so it stays sharp.
 */
function MarketOverview({ market }: { market: Market; number: number }) {
  // Copy that cites a credential is filled from the live records.
  const { list } = useFill();
  const highlights = list(market.highlights);
  const [lead, ...support] = list(market.intro);
  const rightColumn = "lg:col-span-8 lg:col-start-5 xl:col-span-7 xl:col-start-6";
  return (
    <section
      id="overview"
      aria-labelledby="overview-title"
      className="scroll-mt-28 border-b border-border bg-white"
    >
      <div className="site-container grid py-11 sm:py-14 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:py-16 xl:gap-x-16">
        {/* Headline and lead */}
        <Reveal className={cn(rightColumn, "lg:row-start-1")}>
          <p className="eyebrow tracking-[0.22em]">Market overview</p>
          <h2
            id="overview-title"
            className="display-title mt-3.5 text-[1.9rem] leading-[1.03] text-brand-ink sm:text-[2.3rem] xl:text-[2.5rem]"
          >
            {market.headline.map((phrase, index) => (
              <Fragment key={phrase}>
                {index > 0 ? " " : null}
                <span className="whitespace-nowrap">{phrase}</span>
              </Fragment>
            ))}
          </h2>
          {lead ? (
            <p className="mt-4 max-w-[68ch] text-[1.06rem] leading-relaxed text-brand-ink/90 sm:text-[1.1rem]">
              {lead}
            </p>
          ) : null}
        </Reveal>

        {/* Photo */}
        <Reveal className="mt-8 lg:col-span-4 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0 xl:col-span-5">
          <figure className="relative h-full overflow-hidden rounded-[3px] bg-navy ring-1 ring-brand-ink/5">
            <img
              src={market.overview.src}
              srcSet={srcSetFor(market.overview.src)}
              // Desktop crops the photo to a tall column, so the rendered image
              // is much wider than the column: use the full file there.
              sizes="(min-width: 1024px) 1600px, calc(100vw - 2.5rem)"
              alt={market.overview.alt}
              width={1600}
              height={1067}
              loading="lazy"
              decoding="async"
              style={market.overview.focus ? { objectPosition: market.overview.focus } : undefined}
              className="aspect-[3/2] w-full object-cover md:aspect-[2/1] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
            />
          </figure>
        </Reveal>

        {/* Supporting copy beside the capabilities */}
        <Reveal
          delay={60}
          className={cn(
            rightColumn,
            "mt-8 grid gap-x-10 gap-y-7 md:grid-cols-2 lg:row-start-2 lg:mt-8",
          )}
        >
          {/* Supporting copy, then the key facts pinned to the column's
              bottom so both columns finish on the same line. */}
          <div className="flex flex-col">
            <div className="space-y-3 text-[0.97rem] leading-relaxed text-muted-foreground">
              {support.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <ul
              aria-label="At a glance"
              className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 md:mt-auto md:pt-6"
            >
              {highlights.map((highlight, index) => (
                <li
                  key={highlight}
                  className={cn(
                    // An odd last fact spans the row, so no cell sits empty.
                    highlights.length % 2 === 1 && index === highlights.length - 1 && "col-span-2",
                  )}
                >
                  <span className="block border-t-2 border-brand pt-2.5 font-display text-[0.92rem] font-semibold uppercase leading-tight tracking-[0.08em] text-brand-ink">
                    {highlight.replace(/\.$/, "")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.2em] text-brand-ink">
              Key capabilities
            </h3>
            <ul className="mt-2.5 border-b border-border">
              {market.capabilities.map((capability) => (
                <li
                  key={capability}
                  className="flex items-start gap-2.5 border-t border-border py-2 text-[0.95rem] leading-snug text-brand-ink"
                >
                  <Check
                    className="mt-[0.2em] size-3.5 shrink-0 text-brand"
                    strokeWidth={2.6}
                    aria-hidden="true"
                  />
                  {capability}
                </li>
              ))}
            </ul>
            <Link
              to="/capabilities"
              className="group mt-3 inline-flex items-center gap-1.5 font-display text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-brand hover:text-brand-ink"
            >
              All capabilities
              <ArrowRight
                className="size-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
