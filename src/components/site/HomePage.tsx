import { CalendarDays, Layers, MapPinned, UsersRound } from "lucide-react";

import { markets } from "@/data/markets";
import { PanelStrip, PartnerBand, PillarBand, StatBand } from "./Landing";
import { pillars } from "./pillars";
import { ButtonLink } from "./Shared";

export function HomePage() {
  return (
    <>
      <Hero />
      <PillarBand
        id="divisions"
        eyebrow="One relationship."
        title="Six divisions. One accountable partner."
        lead="A multidisciplinary platform built to solve complex challenges and deliver lasting value."
        items={pillars.map((pillar) => {
          const Icon = pillar.icon;
          return {
            key: pillar.path,
            title: pillar.title,
            lines: pillar.lines,
            icon: <Icon className="size-14" />,
            to: pillar.path,
            ariaLabel: `${pillar.title}: ${pillar.lines.join(" ")}`,
          };
        })}
      />
      <PanelStrip
        id="markets"
        eyebrow="Our markets"
        title="Solutions for a more resilient tomorrow."
        lead="From mission-critical government facilities to complex industrial environments, we deliver the people, expertise, and execution to keep our customers moving forward."
        label="Markets we serve"
        panels={markets.map((market) => ({
          key: market.path,
          title: market.title,
          tagline: market.tagline,
          description: market.description,
          image: market.image,
          imageAlt: market.imageAlt,
          to: market.path,
          tag: "Market",
        }))}
        action={{ label: "View all markets", to: "/markets" }}
      />
      <StatBand
        label="RAS by the numbers"
        stats={[
          { icon: MapPinned, value: "50", label: "States", caption: "Nationwide experience" },
          { icon: CalendarDays, value: "20+", label: "Years", caption: "Proven performance" },
          { icon: UsersRound, value: "Fortune 50", caption: "Trusted by industry leaders" },
          { icon: Layers, value: "6", label: "Divisions", caption: "One accountable partner" },
        ]}
      />
      <PartnerBand />
    </>
  );
}

/* ---------------------------------------------------------------- Hero -- */

function Hero() {
  return (
    <section className="surface-dark relative isolate flex min-h-[600px] items-center overflow-hidden bg-navy-deep py-20 lg:min-h-[640px] 2xl:min-h-[700px]">
      {/* On wide screens the photo stops short of the right edge, leaving a navy
          field for the brand statement beside (not on top of) the site lead. */}
      <div className="absolute inset-y-0 left-0 -z-20 w-full overflow-hidden xl:w-[84%]">
        <img
          src="/images/hero-site-lead.jpg"
          alt="An RAS site lead in a hard hat and RAS safety vest overlooking a steel-frame construction site at sunset"
          width={1792}
          height={1008}
          className="size-full object-cover object-[68%_center] animate-in fade-in zoom-in-[1.03] duration-1000 xl:object-right"
          fetchPriority="high"
        />
        <div
          className="absolute inset-y-0 right-0 hidden w-48 bg-[linear-gradient(90deg,transparent,var(--navy-deep))] xl:block"
          aria-hidden="true"
        />
      </div>
      <div className="hero-overlay absolute inset-0 -z-10" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-navy-deep/45 md:hidden" aria-hidden="true" />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,color-mix(in_oklab,var(--navy-deep)_55%,transparent),transparent_35%)]"
        aria-hidden="true"
      />

      <div className="site-container relative">
        <div className="max-w-[40rem]">
          <p className="font-display text-lg font-medium uppercase leading-snug tracking-[0.28em] text-on-dark animate-in fade-in slide-in-from-bottom-3 duration-700 sm:text-xl">
            Complex challenges.
            <br />
            <span className="text-mist">Real solutions.</span>
          </p>
          <h1 className="display-title mt-4 text-[3.9rem] text-on-dark animate-in fade-in slide-in-from-bottom-4 delay-150 duration-700 fill-mode-both sm:text-[5.5rem] lg:text-[6.6rem]">
            Built for
            <br />
            what’s next.
          </h1>
          <div
            className="mt-7 h-1 w-14 bg-mist animate-in fade-in delay-300 duration-700 fill-mode-both"
            aria-hidden="true"
          />
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-on-dark/90 animate-in fade-in slide-in-from-bottom-3 delay-300 duration-700 fill-mode-both sm:text-[1.2rem]">
            Right Angle Solutions delivers integrated construction, technical services, and
            workforce solutions to the most demanding commercial, industrial, and government
            organizations.
          </p>
          <div className="mt-9 flex flex-wrap gap-4 animate-in fade-in slide-in-from-bottom-3 delay-500 duration-700 fill-mode-both">
            <ButtonLink to="/capabilities">Our capabilities</ButtonLink>
            <ButtonLink to="/contact" variant="outline">
              Partner with RAS
            </ButtonLink>
          </div>
        </div>
      </div>

      <div className="absolute right-6 top-1/2 hidden w-[12.5rem] -translate-y-1/2 2xl:right-10 2xl:w-[14rem] animate-in fade-in slide-in-from-right-4 delay-700 duration-700 fill-mode-both xl:block">
        <div className="h-1 w-10 bg-mist" aria-hidden="true" />
        <p className="mt-4 font-display text-[1.55rem] font-semibold uppercase leading-[1.18] tracking-[0.02em] text-on-dark 2xl:text-[1.75rem]">
          People.
          <br />
          Expertise.
          <br />
          Execution.
          <br />
          One accountable
          <br />
          partner.
        </p>
      </div>
    </section>
  );
}
