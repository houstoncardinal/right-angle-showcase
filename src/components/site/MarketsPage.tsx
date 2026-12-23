import { Link } from "@tanstack/react-router";
import { ArrowRight } from "@/components/site/icons";

import { pastPerformance } from "@/data/company";
import { industries } from "@/data/content";
import { markets } from "@/data/markets";
import { SERVICE_REQUEST_URL, divisions } from "@/data/site";
import { projectDetails, projectLink } from "@/data/panels";
import { cn } from "@/lib/utils";
import { BandHeading, BandIcon, LandingHero, PanelStrip, PartnerBand, PillarBand } from "./Landing";
import { industryIcon, marketIcon } from "./MarketPage";
import { ButtonLink, CheckList, Reveal } from "./Shared";
import { useFill } from "./credentials/context";
import { srcSetFor } from "@/data/image-catalog";

export function MarketsPage() {
  const { list } = useFill();
  return (
    <div className="compact-sections">
      <LandingHero
        crumbs={[{ label: "Markets" }]}
        kicker={["Our markets", "Four markets. One partner."]}
        title="Solutions for a more resilient tomorrow."
        subtitle="Commercial, government, infrastructure & sustainability markets"
        titleClassName="lg:text-[4.3rem]"
        text="From mission-critical government facilities to complex industrial environments, we deliver the people, expertise, and execution to keep our customers moving forward."
        image="/images/field/crew-trio-golden-hour.jpg"
        imageAlt="Three RAS crew members in hard hats and RAS safety vests at an industrial site at golden hour"
        imagePosition="center 35%"
        actions={
          <>
            <ButtonLink href="#market-detail">Explore markets</ButtonLink>
            <ButtonLink href={SERVICE_REQUEST_URL} variant="outline" icon="external">
              Request Service
            </ButtonLink>
          </>
        }
      />

      <PillarBand
        id="markets"
        eyebrow="Markets we serve"
        title="Four markets. One accountable partner."
        lead="Select a market to see the divisions, capabilities and past performance behind our work."
        items={markets.map((market) => ({
          key: market.path,
          title: market.title,
          lines: [market.tagline, `${market.sectors.length} sectors`],
          icon: <BandIcon icon={marketIcon(market.path)} className="size-14" />,
          to: market.path,
        }))}
      />

      {/* Market detail rows */}
      <section
        id="market-detail"
        aria-labelledby="market-detail-title"
        className="scroll-mt-28 border-t border-border bg-tint"
      >
        <div className="site-container py-11 sm:py-12 lg:py-16">
          <BandHeading
            id="market-detail-title"
            eyebrow="Inside each market"
            title="What every market gets."
            lead="The divisions, capabilities and sectors behind each market—delivered through one accountable partner."
          />
          <div className="mt-8 space-y-4 sm:space-y-6 lg:mt-10">
            {markets.map((market, index) => {
              const Icon = marketIcon(market.path);
              return (
                <Reveal
                  as="article"
                  key={market.path}
                  id={`market-${market.slug}`}
                  className="scroll-mt-40 overflow-hidden rounded-lg border border-border bg-white shadow-[0_24px_50px_-36px_rgb(15_24_48/0.55)] transition-shadow duration-300 hover:shadow-[0_30px_60px_-34px_rgb(15_24_48/0.6)]"
                >
                  <div
                    className={cn(
                      "grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]",
                      index % 2 === 1 &&
                        "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:[&>*:first-child]:order-2",
                    )}
                  >
                    <Link
                      to={market.path}
                      className="group relative block min-h-48 overflow-hidden bg-navy sm:min-h-64 lg:min-h-full"
                      aria-label={`${market.title} market`}
                    >
                      <img
                        src={market.image}
                        srcSet={srcSetFor(market.image)}
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        alt={market.imageAlt}
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] group-hover:scale-105"
                      />
                      <span
                        className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,color-mix(in_oklab,var(--navy-deep)_85%,transparent))]"
                        aria-hidden="true"
                      />
                      <span
                        className="absolute right-4 top-1 font-display text-[5.5rem] font-bold leading-none text-white/30 [text-shadow:0_2px_18px_rgb(0_0_0/0.25)] sm:right-6 sm:text-[7.5rem]"
                        aria-hidden="true"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="absolute bottom-0 left-0 flex items-center gap-3 p-4 sm:gap-4 sm:p-6">
                        <span className="grid size-14 place-items-center rounded-full bg-white text-brand shadow-[0_10px_24px_-10px_rgb(0_0_0/0.6)]">
                          <Icon className="size-7" strokeWidth={1.7} aria-hidden="true" />
                        </span>
                        <span className="font-display text-sm font-semibold uppercase tracking-[0.22em] text-on-dark">
                          Market {String(index + 1).padStart(2, "0")}
                        </span>
                      </span>
                    </Link>
                    <div className="p-5 sm:p-10">
                      <p className="eyebrow tracking-[0.22em]">{market.tagline}</p>
                      <h3 className="display-title mt-1.5 text-[2.1rem] text-brand-ink sm:mt-2 sm:text-[3rem]">
                        {market.title}
                      </h3>
                      <div className="mt-3 h-1 w-12 bg-brand" aria-hidden="true" />
                      <p className="mt-4 text-[1rem] leading-relaxed text-muted-foreground sm:mt-5 sm:text-[1.05rem]">
                        {market.card.summary}
                      </p>
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {list(market.highlights).map((highlight) => (
                          <li
                            key={highlight}
                            className="rounded-full border border-brand/20 bg-tint px-3 py-1 font-display text-[0.78rem] font-semibold uppercase tracking-[0.1em] text-brand"
                          >
                            {highlight.replace(/\.$/, "")}
                          </li>
                        ))}
                      </ul>
                      <CheckList
                        items={market.capabilities.slice(0, 6)}
                        columns={2}
                        className="mt-4"
                      />
                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                        <span className="mr-1 font-display text-[0.78rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          All six divisions
                        </span>
                        {divisions.map((division) => (
                          <Link
                            key={division.path}
                            to={division.path}
                            className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-white px-3 font-display text-[0.8rem] font-semibold uppercase tracking-[0.08em] text-brand-ink transition-colors hover:border-brand hover:text-brand"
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
                      <Link
                        to={market.path}
                        className="group mt-6 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-brand px-5 font-display text-sm font-semibold uppercase tracking-[0.14em] text-white shadow-[0_12px_26px_-14px_rgb(51_74_118/0.9)] transition-colors hover:bg-primary-hover sm:w-auto"
                      >
                        Explore {market.title}
                        <ArrowRight
                          className="size-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <PillarBand
        id="industries"
        eyebrow="Industries"
        title="Industries we serve."
        lead="From logistics hubs to government facilities, our teams deliver across nine industries—each connected to the market it belongs to."
        items={industries.map((industry) => {
          const market = markets.find((item) => item.sectors.includes(industry));
          return {
            key: industry,
            title: industry,
            meta: market?.title,
            icon: <BandIcon icon={industryIcon(industry)} className="size-12" />,
            to: market?.path,
            cta: "View market",
          };
        })}
      />

      <PanelStrip
        id="proven-results"
        eyebrow="Proven results"
        title="Trusted across every market."
        lead="Long-term programs RAS crews deliver across every market."
        label="Past performance"
        panels={pastPerformance.map((item) => ({
          key: item.id,
          title: item.client,
          tagline: item.scope,
          image: item.image,
          metric: item.metric,
          tag: "Project",
          details: projectDetails(item),
          ...projectLink(item),
        }))}
        action={{ label: "View capabilities", to: "/capabilities" }}
      />

      <PartnerBand />
    </div>
  );
}
