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
 * beside a supporting photo, and the six key capabilities as a numbered grid.
 * Compact by design — one screen on desktop, a short scroll on phones.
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
      <div className="site-container py-9 sm:py-11 lg:py-14">
        <div className="grid gap-6 md:grid-cols-12 lg:gap-8">
          {/* Brief */}
          <Reveal className="md:col-span-7">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-brand text-white">
                <MarketIcon className="size-[1.1rem]" aria-hidden="true" />
              </span>
              <p className="eyebrow tracking-[0.22em]">
                Market {String(number).padStart(2, "0")}
                <span className="mx-2 text-border" aria-hidden="true">
                  /
                </span>
                Overview
              </p>
            </div>
            <h2
              id="overview-title"
              className="display-title mt-4 text-balance text-[1.95rem] leading-[1.02] text-brand-ink sm:text-[2.5rem] md:text-[2.2rem] lg:text-[2.75rem]"
            >
              {market.description}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="At a glance">
              {highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-brand/15 bg-tint px-2.5 py-1 font-display text-[0.74rem] font-semibold uppercase tracking-[0.12em] text-brand sm:text-[0.78rem]"
                >
                  <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
                  {highlight.replace(/\.$/, "")}
                </li>
              ))}
            </ul>
            {/* The full brief, always visible—no "Read more". */}
            <div className="mt-4 space-y-3 text-[0.98rem] leading-relaxed text-muted-foreground sm:mt-5 sm:text-[1.02rem] lg:text-[1.05rem]">
              {intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </Reveal>

          {/* Photo — spans both rows on desktop */}
          <Reveal delay={100} className="md:col-span-5 md:row-span-2">
            <figure className="relative h-full overflow-hidden rounded-lg bg-navy shadow-card">
              <img
                src={market.overview.src}
                srcSet={srcSetFor(market.overview.src)}
                sizes="(min-width: 768px) 50vw, 100vw"
                alt={market.overview.alt}
                loading="lazy"
                className="aspect-[16/9] w-full object-cover sm:aspect-[2/1] md:absolute md:inset-0 md:aspect-auto md:h-full"
              />
              <div
                className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-navy-deep/90 via-navy-deep/35 to-transparent"
                aria-hidden="true"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-5">
                <span className="min-w-0">
                  <span className="block font-display text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-mist">
                    {market.tagline.replace(/\.$/, "")}
                  </span>
                  <span className="mt-0.5 block font-display text-lg font-bold uppercase leading-tight tracking-[0.04em] text-white sm:text-xl">
                    {market.title}
                  </span>
                </span>
                <span className="hidden shrink-0 font-display text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-white/80 sm:block md:hidden lg:block">
                  {market.sectors.length} sectors served
                </span>
              </figcaption>
            </figure>
          </Reveal>

          {/* Key capabilities */}
          <Reveal delay={60} className="md:col-span-7">
            <div className="rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
                <h3 className="font-display text-[0.8rem] font-semibold uppercase tracking-[0.2em] text-brand">
                  Key capabilities
                </h3>
                <span className="font-display text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {market.capabilities.length} services
                </span>
              </div>
              <ol className="grid sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                {market.capabilities.map((capability, index) => (
                  <li
                    key={capability}
                    className={cn(
                      "flex items-center gap-3 border-border px-4 py-2.5 sm:px-5 sm:py-3",
                      index > 0 && "border-t",
                      // Two columns from sm: the second row starts a new border line.
                      index === 1 && "sm:border-t-0 md:border-t lg:border-t-0",
                      index % 2 === 1 && "sm:border-l md:border-l-0 lg:border-l",
                      // An odd last item spans the row so the grid has no empty cell.
                      index === market.capabilities.length - 1 &&
                        index % 2 === 0 &&
                        "sm:col-span-2 md:col-span-1 lg:col-span-2",
                    )}
                  >
                    <span className="w-6 shrink-0 font-display text-sm font-bold tabular-nums text-brand/45">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[0.95rem] font-medium leading-snug text-brand-ink">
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
