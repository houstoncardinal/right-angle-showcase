import { Link } from "@tanstack/react-router";
import { Handshake, HardHat, ShieldCheck, Truck } from "lucide-react";
import { ArrowRight } from "@/components/site/icons";

import { markets } from "@/data/markets";
import { SERVICE_REQUEST_URL, divisions } from "@/data/site";
import { marketDetails } from "@/data/panels";
import { cn } from "@/lib/utils";
import { BandHeading, BandIcon, LandingHero, PanelStrip, PartnerBand, PillarBand } from "./Landing";
import { pillars } from "./pillars";
import { ButtonLink, Reveal } from "./Shared";
import { useFill } from "./credentials/context";
import { altFor, srcSetFor } from "@/data/image-catalog";

export function DivisionsPage() {
  const { fill } = useFill();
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
        subtitle="Safety, facility services, specialty construction, planning, workforce & water"
        text="Self-performed services, broad technical expertise, and disciplined execution—organized into six divisions that work as one team for commercial, industrial, and government organizations."
        image="/images/field/crate-rigging-team.jpg"
        imagePosition="65% 30%"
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
        className="scroll-mt-28 border-t border-border bg-tint"
      >
        <div className="site-container py-11 sm:py-12 lg:py-16">
          <BandHeading
            id="division-detail-title"
            eyebrow="Inside each division"
            title="What every division delivers."
            lead="Each division leads its own capabilities—and draws on the other five whenever the work demands it."
          />
          <div className="mt-8 space-y-4 sm:space-y-6 lg:mt-10">
            {divisions.map((division, index) => (
              <Reveal
                as="article"
                key={division.path}
                id={`division-${division.slug}`}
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
                    to={division.path}
                    className="group relative block min-h-44 overflow-hidden bg-navy sm:min-h-64 lg:min-h-full"
                    aria-label={`${division.title} division`}
                  >
                    <img
                      src={division.images.hero}
                      srcSet={srcSetFor(division.images.hero)}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      alt={altFor(division.images.hero, `${division.title} division work by RAS`)}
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
                      <span className="grid size-14 place-items-center rounded-full bg-white shadow-[0_10px_24px_-10px_rgb(0_0_0/0.6)]">
                        <img
                          src={division.icon.dark}
                          alt=""
                          width={36}
                          height={50}
                          className="h-8 w-auto"
                        />
                      </span>
                      <span className="font-display text-sm font-semibold uppercase tracking-[0.22em] text-on-dark">
                        Division {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                  </Link>
                  <div className="p-5 sm:p-10">
                    <p className="eyebrow tracking-[0.22em]">{division.tagline}</p>
                    <h3 className="display-title mt-1.5 text-[2.1rem] text-brand-ink sm:mt-2 sm:text-[3.2rem]">
                      {division.title}
                    </h3>
                    <div className="mt-3 h-1 w-12 bg-brand" aria-hidden="true" />
                    <p className="mt-4 text-[1rem] leading-relaxed text-muted-foreground sm:mt-5 sm:text-[1.05rem]">
                      {division.heroText}
                    </p>
                    <ul className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:mt-6">
                      {division.capabilities.map((capability, capIndex) => (
                        <li
                          key={capability.id}
                          className={cn(
                            "bg-white",
                            division.capabilities.length % 2 === 1 &&
                              capIndex === division.capabilities.length - 1 &&
                              "col-span-2",
                          )}
                        >
                          <Link
                            to={division.path}
                            hash={capability.id}
                            className="group flex h-full items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-mist-soft/40 sm:gap-3 sm:px-4 sm:py-3.5"
                          >
                            <BandIcon
                              icon={capability.icon}
                              className="size-5 shrink-0 sm:size-6"
                            />
                            <span className="font-display text-[0.8rem] font-semibold uppercase leading-tight tracking-[0.03em] text-brand-ink group-hover:text-brand sm:text-[0.95rem]">
                              {capability.title}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={division.path}
                      className="group mt-6 inline-flex min-h-12 items-center gap-3 rounded-sm bg-brand px-5 font-display text-sm font-semibold uppercase tracking-[0.14em] text-white shadow-[0_12px_26px_-14px_rgb(51_74_118/0.9)] transition-colors hover:bg-primary-hover"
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
          description: market.description,
          image: market.card.image.src,
          imageAlt: market.card.image.alt,
          to: market.path,
          tag: "Market",
          details: marketDetails(market),
        }))}
        action={{ label: "View all markets", to: "/markets" }}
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
            title: "Self-performed work",
            text: "Our own crews and equipment, coordinated under one plan.",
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
            text:
              fill("{{training}}-trained teams on every site.") ||
              "Trained, credentialed teams on every site.",
            icon: <BandIcon icon={ShieldCheck} className="size-14" />,
          },
        ]}
      />

      <PartnerBand />
    </>
  );
}
