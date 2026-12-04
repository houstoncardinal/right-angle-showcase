import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleDollarSign,
  Factory,
  Landmark,
  Layers,
  Leaf,
  MapPinned,
  Minus,
  Waves,
} from "lucide-react";
import { useState } from "react";

import { pastPerformance } from "@/data/company";
import { industries } from "@/data/content";
import { markets } from "@/data/markets";
import { SERVICE_REQUEST_URL, divisions } from "@/data/site";
import { cn } from "@/lib/utils";
import {
  BandHeading,
  BandIcon,
  LandingHero,
  PanelStrip,
  PartnerBand,
  PillarBand,
  StatBand,
} from "./Landing";
import { industryIcon } from "./MarketPage";
import { ButtonLink, Reveal } from "./Shared";

export function MarketsPage() {
  return (
    <>
      <LandingHero
        crumbs={[{ label: "Markets" }]}
        kicker={["Our markets", "Four markets. One partner."]}
        title="Solutions for a more resilient tomorrow."
        titleClassName="lg:text-[4.3rem]"
        text="From mission-critical government facilities to complex industrial environments, we deliver the people, expertise, and execution to keep our customers moving forward."
        image="/images/market-industrial.jpg"
        imageAlt="Industrial processing facility at sunset"
        statement={["Commercial.", "Federal.", "Infrastructure.", "Sustainability."]}
        actions={
          <>
            <ButtonLink href="#markets">Explore markets</ButtonLink>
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
        items={markets.map((market, index) => ({
          key: market.path,
          title: market.title,
          lines: [
            market.tagline,
            `${market.divisions.length} divisions · ${market.sectors.length} sectors`,
          ],
          icon: <BandIcon icon={marketIcons[index] ?? Factory} className="size-14" />,
          to: market.path,
        }))}
      />

      {/* Coverage matrix */}
      <section
        id="coverage"
        aria-labelledby="coverage-title"
        className="surface-dark relative isolate scroll-mt-28 overflow-hidden bg-navy-deep"
      >
        <div className="diagonal-lines absolute inset-0 -z-10 opacity-40" aria-hidden="true" />
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            dark
            id="coverage-title"
            eyebrow="Coverage matrix"
            title="Which divisions serve which markets."
            lead="Every check is sourced: select one to see the exact line from the RAS capability statement behind it."
          />
          <Reveal className="mt-12">
            <CoverageMatrix />
          </Reveal>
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
        lead="Past performance from the RAS capability statement."
        label="Past performance"
        panels={pastPerformance.map((item) => ({
          key: item.id,
          title: item.client,
          tagline: item.scope,
          image: item.image,
          metric: item.metric,
          tag: "Project",
        }))}
        action={{ label: "View capabilities", to: "/capabilities" }}
      />

      <StatBand
        label="Markets by the numbers"
        stats={[
          { icon: Layers, value: "4", label: "Markets", caption: "One accountable partner" },
          { icon: Factory, value: "9", label: "Industries", caption: "Served nationwide" },
          {
            icon: CircleDollarSign,
            value: "$68M+",
            label: "Combined",
            caption: "Client program value",
          },
          { icon: MapPinned, value: "Nationwide", caption: "& OCONUS deployment" },
        ]}
      />

      <PartnerBand />
    </>
  );
}

const marketIcons = [Factory, Landmark, Waves, Leaf];

/* ------------------------------------------------------- Coverage matrix -- */

type Cell = { market: number; division: number };

function CoverageMatrix() {
  const first = (() => {
    for (let d = 0; d < divisions.length; d++)
      for (let m = 0; m < markets.length; m++)
        if (markets[m]!.evidence[divisions[d]!.path]) return { market: m, division: d };
    return { market: 0, division: 0 };
  })();
  const [cell, setCell] = useState<Cell>(first);
  const market = markets[cell.market]!;
  const division = divisions[cell.division]!;
  const evidence = market.evidence[division.path];
  const links = markets.reduce((total, item) => total + Object.keys(item.evidence).length, 0);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      {/* Matrix */}
      <div className="hidden overflow-hidden rounded-sm border border-on-dark/12 md:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">Divisions serving each market, with sources</caption>
          <thead>
            <tr className="bg-on-dark/[0.05]">
              <th
                scope="col"
                className="w-[36%] px-5 py-4 font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-on-dark-muted"
              >
                Division
              </th>
              {markets.map((item, m) => (
                <th
                  key={item.path}
                  scope="col"
                  className={cn(
                    "border-l border-on-dark/12 px-2 py-4 text-center",
                    m === cell.market && "bg-on-dark/[0.06]",
                  )}
                >
                  <Link
                    to={item.path}
                    className="font-display text-[0.8rem] font-semibold uppercase leading-tight tracking-[0.05em] text-on-dark hover:text-mist"
                  >
                    {item.title}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {divisions.map((item, d) => (
              <tr
                key={item.path}
                className={cn(
                  "border-t border-on-dark/12",
                  d === cell.division && "bg-on-dark/[0.04]",
                )}
              >
                <th scope="row" className="px-5 py-3.5">
                  <Link to={item.path} className="group flex items-center gap-3">
                    <img
                      src={item.icon.light}
                      alt=""
                      width={36}
                      height={50}
                      className="h-6 w-auto"
                    />
                    <span className="font-display text-[0.95rem] font-semibold uppercase leading-tight text-on-dark group-hover:text-mist">
                      {item.title}
                    </span>
                  </Link>
                </th>
                {markets.map((col, m) => {
                  const proof = col.evidence[item.path];
                  const active = m === cell.market && d === cell.division;
                  return (
                    <td
                      key={col.path}
                      className={cn(
                        "border-l border-on-dark/12 p-1.5 text-center",
                        m === cell.market && "bg-on-dark/[0.03]",
                      )}
                    >
                      {proof ? (
                        <button
                          type="button"
                          onClick={() => setCell({ market: m, division: d })}
                          aria-pressed={active}
                          aria-label={`${item.title} serves ${col.title}: show source`}
                          className={cn(
                            "mx-auto grid size-9 place-items-center rounded-full transition-all",
                            active
                              ? "scale-110 bg-on-dark text-navy-deep ring-4 ring-mist/40"
                              : "bg-mist text-navy-deep hover:scale-110 hover:bg-on-dark",
                          )}
                        >
                          <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                        </button>
                      ) : (
                        <Minus
                          className="mx-auto size-4 text-on-dark/20"
                          aria-label="Not a primary division for this market"
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Evidence panel */}
      <div
        className="surface-light hidden flex-col rounded-sm bg-card p-7 md:flex"
        aria-live="polite"
      >
        <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Source
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-2 font-display text-lg font-semibold uppercase leading-tight text-brand-ink">
          <img src={division.icon.dark} alt="" width={36} height={50} className="h-6 w-auto" />
          {division.title}
          <ArrowRight className="size-4 text-brand/50" aria-hidden="true" />
          {market.title}
        </p>
        {evidence ? (
          <>
            <span className="mt-4 inline-flex w-fit rounded-sm bg-brand/10 px-2.5 py-1 font-display text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
              {evidence.basis}
            </span>
            <blockquote className="mt-4 border-l-2 border-brand pl-4 text-[1.02rem] leading-relaxed text-foreground/85">
              “{evidence.quote}”
            </blockquote>
            <p className="mt-4 text-sm text-muted-foreground">
              <span className="font-semibold text-brand-ink">Source:</span> {evidence.source.label}
            </p>
            {evidence.source.url ? (
              <a
                href={evidence.source.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 break-all text-sm text-brand hover:underline"
              >
                Open the capability statement (PDF)
                <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : null}
          </>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3 border-t border-border pt-5">
          <ButtonLink to={division.path} variant="ghost" className="min-h-10 px-4 text-xs">
            View division
          </ButtonLink>
          <ButtonLink to={market.path} variant="ghost" className="min-h-10 px-4 text-xs">
            View market
          </ButtonLink>
        </div>
      </div>

      {/* Mobile: per-market source lists */}
      <ul className="grid gap-4 md:hidden">
        {markets.map((item) => (
          <li key={item.path} className="rounded-sm border border-on-dark/12 bg-on-dark/[0.04] p-5">
            <Link
              to={item.path}
              className="flex items-center justify-between font-display text-lg font-semibold uppercase text-on-dark"
            >
              {item.title}
              <ArrowRight className="size-4 text-mist" aria-hidden="true" />
            </Link>
            <ul className="mt-3 divide-y divide-on-dark/10">
              {item.divisions.map((path) => {
                const div = divisions.find((entry) => entry.path === path)!;
                const proof = item.evidence[path];
                return (
                  <li key={path} className="py-3">
                    <p className="flex items-center gap-2.5 font-display text-[0.92rem] font-semibold uppercase text-on-dark">
                      <img
                        src={div.icon.light}
                        alt=""
                        width={36}
                        height={50}
                        className="h-5 w-auto"
                      />
                      {div.title}
                    </p>
                    {proof ? (
                      <p className="mt-1.5 text-sm leading-snug text-on-dark/70">
                        <span className="font-semibold text-mist">{proof.basis}:</span> “
                        {proof.quote}”
                        <span className="mt-1 block text-xs text-on-dark/50">
                          Source: {proof.source.label}
                        </span>
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>

      <p className="text-sm leading-relaxed text-on-dark/60 xl:col-span-2">
        <span className="font-semibold text-on-dark/80">Methodology.</span> Markets and divisions
        follow the RAS landing page. A division is mapped to a market only where the RAS capability
        statement documents past performance, a core capability, a federal registration or the
        operating environment for that market—{links} sourced links in total. Quotes are verbatim
        from the RAS capability statement or the RAS landing page.
      </p>
    </div>
  );
}
