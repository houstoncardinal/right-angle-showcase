import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Car,
  CircleDollarSign,
  Clock3,
  Droplets,
  EvCharger,
  Factory,
  FerrisWheel,
  Hotel,
  Landmark,
  Layers,
  MapPinned,
  Plane,
  Quote,
  ShieldCheck,
  Shovel,
  Store,
  Truck,
  UsersRound,
  Warehouse,
} from "lucide-react";

import { companyInfo, getPastPerformance, governmentRegistrations } from "@/data/company";
import { industries } from "@/data/content";
import { marketFaqs } from "@/data/faqs";
import { markets, type Market } from "@/data/markets";
import { SERVICE_REQUEST_URL, divisions, registrations } from "@/data/site";
import { cn } from "@/lib/utils";
import { actionPromises } from "./DivisionPage";
import {
  BandHeading,
  BandIcon,
  FaqBand,
  LandingHero,
  PanelStrip,
  PartnerBand,
  PillarBand,
  StatBand,
  type BandStat,
} from "./Landing";
import { pillarIcons } from "./pillars";
import { ButtonLink, CheckList, Reveal } from "./Shared";

const industryIcons = [Warehouse, Landmark, Car, Factory, Plane, Store, Hotel, FerrisWheel, Truck];
export const industryIcon = (name: string) => industryIcons[industries.indexOf(name)] ?? Factory;

/** Figures for each market's stats band — all from the RAS capability statement. */
const marketStats: Record<string, BandStat[]> = {
  "commercial-industrial": [
    {
      icon: CircleDollarSign,
      value: "$38M+",
      label: "PepsiCo",
      caption: "Nationwide program revenue",
    },
    { icon: Award, value: "13+", label: "Years", caption: "Supporting the Disneyland Resort" },
    { icon: EvCharger, value: "$7.2M", label: "Program", caption: "Frito-Lay EV charging" },
    { icon: UsersRound, value: "Fortune 50", caption: "Trusted by industry leaders" },
  ],
  "federal-defense": [
    { icon: Landmark, value: "6BTA7", label: "CAGE", caption: "Active SAM registration" },
    { icon: ShieldCheck, value: "CMMC", label: "Level 1", caption: "NIST 800-171 planning" },
    { icon: BadgeCheck, value: "MBE", label: "Certified", caption: "NMSDC minority business" },
    { icon: MapPinned, value: "OCONUS", caption: "& nationwide deployment" },
  ],
  infrastructure: [
    { icon: Droplets, value: "USMC", caption: "Camp Pendleton stormwater" },
    { icon: Shovel, value: "Civil", label: "& Utility", caption: "Site work to underground" },
    { icon: Clock3, value: "24/7/365", caption: "Infrastructure failure response" },
    { icon: Layers, value: "3", label: "Divisions", caption: "One accountable partner" },
  ],
  sustainability: [
    { icon: EvCharger, value: "$7.2M", label: "Program", caption: "Design-build EV charging" },
    { icon: Droplets, value: "USMC", caption: "Stormwater infrastructure program" },
    { icon: BadgeCheck, value: "EPA", label: "Registered", caption: "CAR000276337" },
    { icon: CircleDollarSign, value: "$68M+", label: "Combined", caption: "Client program value" },
  ],
};

export function MarketPage({ market }: { market: Market }) {
  const marketDivisions = market.divisions
    .map((path) => divisions.find((division) => division.path === path))
    .filter((division): division is (typeof divisions)[number] => Boolean(division));
  const faqs = marketFaqs(
    market,
    marketDivisions.map((division) => division.title),
  );
  const others = markets.filter((item) => item.path !== market.path);
  const proof = market.proof.map(getPastPerformance);

  return (
    <>
      <LandingHero
        crumbs={[{ label: "Markets", to: "/markets" }, { label: market.title }]}
        kicker={["Markets we serve", market.tagline]}
        title={market.title}
        text={market.metaDescription}
        image={market.image}
        imageAlt={market.imageAlt}
        statement={market.highlights}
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

      <PillarBand
        id="divisions"
        eyebrow={market.tagline}
        title="The divisions behind it."
        lead={`${marketDivisions.length} of our six divisions deliver for ${market.title.toLowerCase()} clients—through one accountable partner.`}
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

      {/* Overview */}
      <section aria-labelledby="overview-title" className="border-y border-border bg-card">
        <div className="site-container grid gap-12 py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-20 lg:py-20">
          <Reveal>
            <p className="eyebrow tracking-[0.24em]">Overview</p>
            <h2
              id="overview-title"
              className="display-title mt-2 text-[2.3rem] text-brand-ink sm:text-5xl"
            >
              {market.description}
            </h2>
            <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed text-muted-foreground lg:text-lg">
              {market.intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="overflow-hidden rounded-sm border border-border bg-background">
              <img
                src={market.image}
                alt=""
                loading="lazy"
                className="aspect-[16/8] w-full object-cover"
              />
              <div className="p-6 sm:p-8">
                <p className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-brand">
                  Key capabilities
                </p>
                <CheckList items={market.capabilities} className="mt-2" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <PanelStrip
        id="proven-results"
        eyebrow="Proven results"
        title={`Trusted in ${market.title.toLowerCase()}.`}
        lead="Past performance from the RAS capability statement."
        label="Past performance"
        panels={proof.map((item) => ({
          key: item.id,
          title: item.client,
          tagline: item.scope,
          image: item.image,
          metric: item.metric,
          tag: "Past performance",
        }))}
        action={{ label: "All past performance", to: "/capabilities" }}
      />

      <StatBand label={`${market.title} by the numbers`} stats={marketStats[market.slug] ?? []} />

      {/* Evidence */}
      <section aria-labelledby="evidence-title" className="bg-background">
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="evidence-title"
            eyebrow="The evidence"
            title="Why each division fits."
            lead="Every division we connect to this market is backed by a line from our capability statement."
          />
          <ul
            className={cn(
              "mt-10 grid gap-4 md:grid-cols-2",
              marketDivisions.length === 3 && "lg:grid-cols-3",
            )}
          >
            {marketDivisions.map((division, index) => {
              const evidence = market.evidence[division.path];
              return (
                <Reveal
                  as="li"
                  key={division.path}
                  delay={index * 70}
                  className={cn(
                    "h-full",
                    marketDivisions.length % 2 === 1 &&
                      index === marketDivisions.length - 1 &&
                      marketDivisions.length !== 3 &&
                      "md:col-span-2",
                  )}
                >
                  <article className="flex h-full flex-col rounded-sm border border-border bg-card p-6">
                    <div className="flex items-center justify-between gap-4">
                      <Link
                        to={division.path}
                        className="group flex items-center gap-3 font-display text-xl font-semibold uppercase text-brand-ink hover:text-brand"
                      >
                        <img
                          src={division.icon.dark}
                          alt=""
                          width={36}
                          height={50}
                          className="h-8 w-auto"
                        />
                        {division.title}
                      </Link>
                      {evidence ? (
                        <span className="rounded-full bg-mist-soft px-3 py-1 font-display text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-brand">
                          {evidence.basis}
                        </span>
                      ) : null}
                    </div>
                    {evidence ? (
                      <>
                        <p className="mt-4 flex-1 border-l-2 border-brand/30 pl-4 text-[1rem] italic leading-relaxed text-foreground/80">
                          “{evidence.quote}”
                        </p>
                        <p className="mt-4 text-xs text-muted-foreground">
                          Source:{" "}
                          {evidence.source.url ? (
                            <a
                              href={evidence.source.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                            >
                              {evidence.source.label}
                              <ArrowUpRight className="size-3" aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="font-semibold text-brand-ink">
                              {evidence.source.label}
                            </span>
                          )}
                        </p>
                      </>
                    ) : null}
                  </article>
                </Reveal>
              );
            })}
          </ul>

          {market.showRegistrations ? (
            <Reveal className="mt-6 grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "UEI", value: companyInfo.uei },
                { label: "CAGE Code", value: companyInfo.cage },
                ...registrations.map((registration) => ({
                  label: registration.label,
                  value: registration.value,
                })),
                { label: "Classification", value: "NMSDC certified MBE" },
              ]
                .slice(0, 8)
                .map((item) => (
                  <div key={item.label} className="bg-card px-6 py-5">
                    <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="mt-1 font-display text-lg font-bold tracking-[0.04em] text-brand-ink">
                      {item.value}
                    </p>
                  </div>
                ))}
              <div className="bg-card px-6 py-5 sm:col-span-2 lg:col-span-2">
                <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Government registrations
                </p>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-brand-ink">
                  {governmentRegistrations.join(" · ")}
                </p>
              </div>
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* Sectors */}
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
          <Reveal className="site-container max-w-4xl py-14 text-center lg:py-20">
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

      <FaqBand
        faqs={faqs}
        lead={`Common questions about RAS in the ${market.title.toLowerCase()} market.`}
      />

      {/* Other markets */}
      <section aria-labelledby="more-markets-title" className="border-t border-border bg-card">
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="more-markets-title"
            eyebrow="Other markets"
            title="Explore other markets."
            lead={
              <Link
                to="/markets"
                className="group inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
              >
                All markets
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            }
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-3">
            {others.map((item, index) => (
              <Reveal as="li" key={item.path} delay={index * 80}>
                <Link
                  to={item.path}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-sm bg-navy sm:aspect-[3/4] lg:aspect-[4/3]"
                >
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span
                    className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,color-mix(in_oklab,var(--navy-deep)_88%,transparent))]"
                    aria-hidden="true"
                  />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                    <span>
                      <span className="block font-display text-xl font-semibold uppercase leading-tight text-on-dark">
                        {item.title}
                      </span>
                      <span className="mt-1 block text-sm text-on-dark/80">{item.tagline}</span>
                    </span>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-on-dark/40 text-on-dark transition-colors group-hover:bg-on-dark group-hover:text-navy-deep">
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <PartnerBand
        eyebrow="One accountable partner"
        title="Let’s talk about your operation."
        text={`From planning to emergency response, RAS brings ${marketDivisions.length} divisions to every ${market.title.toLowerCase()} engagement.`}
        primary={{ label: "Contact our team", to: "/contact" }}
        promises={actionPromises}
        image={market.image}
      />
    </>
  );
}
