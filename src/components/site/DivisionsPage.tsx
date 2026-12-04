import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CircleDollarSign,
  Clock3,
  Handshake,
  HardHat,
  Layers,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";

import { coreCapabilities } from "@/data/company";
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
import { pillars } from "./pillars";
import { ButtonLink, Reveal } from "./Shared";

export function DivisionsPage() {
  return (
    <>
      <LandingHero
        crumbs={[{ label: "Divisions" }]}
        kicker={["One relationship.", "Six divisions."]}
        title={
          <>
            Six divisions.
            <br />
            One accountable partner.
          </>
        }
        text="Self-performed services, multi-trade expertise, and disciplined execution—organized into six divisions that work as one team for commercial, industrial, and government organizations."
        image="/images/ras/safety-environmental-team.jpg"
        imageAlt="RAS team members in safety vests and protective equipment on an active site"
        imagePosition="center 30%"
        statement={["People.", "Expertise.", "Execution.", "One accountable", "partner."]}
        actions={
          <>
            <ButtonLink href="#division-detail">Explore divisions</ButtonLink>
            <ButtonLink href={SERVICE_REQUEST_URL} variant="outline" icon="external">
              Request Service
            </ButtonLink>
          </>
        }
      />

      <PillarBand
        id="divisions"
        eyebrow="One relationship."
        title="Built to solve complex challenges."
        lead="A multidisciplinary platform built to solve complex challenges and deliver lasting value."
        items={pillars.map((pillar) => {
          const Icon = pillar.icon;
          return {
            key: pillar.path,
            title: pillar.title,
            lines: pillar.lines,
            icon: <Icon className="size-14" />,
            to: pillar.path,
          };
        })}
      />

      {/* Division detail rows */}
      <section
        id="division-detail"
        aria-labelledby="division-detail-title"
        className="scroll-mt-28 border-t border-border bg-card"
      >
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="division-detail-title"
            eyebrow="Inside each division"
            title="What every division delivers."
            lead="Each division leads its own capabilities—and draws on the other five whenever the work demands it."
          />
          <div className="mt-12 space-y-6">
            {divisions.map((division, index) => (
              <Reveal
                as="article"
                key={division.path}
                className="overflow-hidden rounded-sm border border-border bg-background"
              >
                <div
                  className={cn(
                    "grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]",
                    index % 2 === 1 &&
                      "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:[&>*:first-child]:order-2",
                  )}
                >
                  <Link
                    to={division.path}
                    className="group relative block min-h-64 overflow-hidden bg-navy lg:min-h-full"
                    aria-label={`${division.title} division`}
                  >
                    <img
                      src={division.images.hero}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] group-hover:scale-105"
                    />
                    <span
                      className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,color-mix(in_oklab,var(--navy-deep)_85%,transparent))]"
                      aria-hidden="true"
                    />
                    <span className="absolute bottom-0 left-0 flex items-center gap-4 p-6">
                      <img
                        src={division.icon.light}
                        alt=""
                        width={36}
                        height={50}
                        className="h-11 w-auto"
                      />
                      <span className="font-display text-sm font-semibold uppercase tracking-[0.22em] text-on-dark">
                        Division {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                  </Link>
                  <div className="p-7 sm:p-10">
                    <p className="eyebrow tracking-[0.22em]">{division.tagline}</p>
                    <h3 className="display-title mt-2 text-[2.6rem] text-brand-ink sm:text-[3.2rem]">
                      {division.title}
                    </h3>
                    <div className="mt-3 h-1 w-12 bg-brand" aria-hidden="true" />
                    <p className="mt-5 text-[1.05rem] leading-relaxed text-muted-foreground">
                      {division.heroText}
                    </p>
                    <ul className="mt-6 grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-2">
                      {division.capabilities.map((capability) => (
                        <li key={capability.id} className="bg-card">
                          <Link
                            to={division.path}
                            hash={capability.id}
                            className="group flex h-full items-center gap-3 px-4 py-3.5 transition-colors hover:bg-mist-soft/40"
                          >
                            <BandIcon icon={capability.icon} className="size-6 shrink-0" />
                            <span className="font-display text-[0.95rem] font-semibold uppercase leading-tight tracking-[0.03em] text-brand-ink group-hover:text-brand">
                              {capability.title}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={division.path}
                      className="group mt-7 inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
                    >
                      Explore {division.title}
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <PanelStrip
        id="markets"
        eyebrow="Our markets"
        title="Where our divisions deliver."
        lead="From mission-critical government facilities to complex industrial environments, our six divisions combine to serve four markets."
        label="Markets we serve"
        panels={markets.map((market) => ({
          key: market.path,
          title: market.title,
          tagline: market.tagline,
          description: `${market.divisions.length} divisions · ${market.description}`,
          image: market.image,
          imageAlt: market.imageAlt,
          to: market.path,
          tag: "Market",
        }))}
        action={{ label: "View all markets", to: "/markets" }}
      />

      <StatBand
        label="Divisions by the numbers"
        stats={[
          { icon: Layers, value: "6", label: "Divisions", caption: "One accountable partner" },
          {
            icon: Wrench,
            value: String(coreCapabilities.length),
            label: "Capabilities",
            caption: "From our capability statement",
          },
          {
            icon: CircleDollarSign,
            value: "$68M+",
            label: "Combined",
            caption: "Client program value",
          },
          { icon: Clock3, value: "24/7/365", caption: "Response capability" },
        ]}
      />

      <PillarBand
        id="one-partner"
        eyebrow="Why one partner"
        title="One contract. Every capability."
        lead="Fewer handoffs, faster response and clear accountability—the advantages of six divisions under one roof."
        items={[
          {
            key: "accountability",
            title: "Single point of accountability",
            text: "One team owns scope, schedule, safety and quality—no finger-pointing.",
            icon: <BandIcon icon={Handshake} className="size-14" />,
          },
          {
            key: "self-perform",
            title: "Multi-trade self-performance",
            text: "Our own crews across the trades, coordinated under one plan.",
            icon: <BandIcon icon={HardHat} className="size-14" />,
          },
          {
            key: "mobilization",
            title: "Rapid mobilization",
            text: "Labor, equipment and resources mobilized fast—nationwide and OCONUS.",
            icon: <BandIcon icon={Truck} className="size-14" />,
          },
          {
            key: "safety",
            title: "Safety-driven operations",
            text: "OSHA 10/30, HAZWOPER 40 and FEMA-trained teams on every site.",
            icon: <BandIcon icon={ShieldCheck} className="size-14" />,
          },
        ]}
      />

      <PartnerBand />
    </>
  );
}
