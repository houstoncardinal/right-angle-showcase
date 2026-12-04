import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  CircleDollarSign,
  Clock3,
  Earth,
  Factory,
  Handshake,
  HardHat,
  MapPinned,
  Quote,
  ShieldCheck,
  Target,
  Truck,
} from "lucide-react";

import { credentials, federalReasons, pastPerformance } from "@/data/company";
import { industries, offices, supplierPartners, testimonials, why } from "@/data/content";
import { markets } from "@/data/markets";
import { certifications, registrations } from "@/data/site";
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
import { ButtonLink, LogoWall, Reveal } from "./Shared";

const reasonDetail: Record<(typeof federalReasons)[number], { icon: typeof Target; text: string }> =
  {
    "Mission-First Execution": {
      icon: Target,
      text: "Every decision starts with your mission and its consequences.",
    },
    "Rapid Mobilization of Labor, Equipment & Resources": {
      icon: Truck,
      text: "People, equipment and resources on site—fast.",
    },
    "Multi-Trade Self Performance & Coordination": {
      icon: HardHat,
      text: "Our own crews across the trades, under one plan.",
    },
    "Active Facility & High-Consequence Environment Expertise": {
      icon: Factory,
      text: "Work delivered while your operation keeps running.",
    },
    "Single Point of Accountability": {
      icon: Handshake,
      text: "One team owns scope, schedule, safety and quality.",
    },
    "Safety-Driven Operations": {
      icon: ShieldCheck,
      text: "OSHA 10/30, HAZWOPER 40 and FEMA-trained teams.",
    },
    "24/7/365 Response Capability": {
      icon: Clock3,
      text: "Emergency response any hour, any day.",
    },
    "OCONUS & Nationwide Deployment Capability": {
      icon: Earth,
      text: "Deployment across the U.S. and beyond.",
    },
  };

const shortReason = (reason: string) =>
  reason
    .replace("Rapid Mobilization of Labor, Equipment & Resources", "Rapid Mobilization")
    .replace("Multi-Trade Self Performance & Coordination", "Multi-Trade Self-Performance")
    .replace(
      "Active Facility & High-Consequence Environment Expertise",
      "Active-Facility Expertise",
    )
    .replace("OCONUS & Nationwide Deployment Capability", "OCONUS & Nationwide")
    .replace("24/7/365 Response Capability", "24/7/365 Response");

export function WhyChoosePage() {
  return (
    <>
      <LandingHero
        crumbs={[{ label: "About" }, { label: "Why Choose Us" }]}
        kicker={["Why choose RAS", "Mission-first execution."]}
        title="One accountable partner."
        text={why.text}
        image={why.images.hero}
        imageAlt="Aerial view of a community at sunset"
        statement={["Understand", "the mission.", "Remove obstacles.", "Deliver results."]}
        actions={
          <>
            <ButtonLink to="/contact">{why.label}</ButtonLink>
            <ButtonLink to="/capabilities" variant="outline">
              Our capabilities
            </ButtonLink>
          </>
        }
      />

      <PillarBand
        id="reasons"
        eyebrow="Why clients choose RAS"
        title="Eight reasons. One standard."
        lead="Why federal, military, industrial and commercial clients trust RAS with high-consequence work."
        items={federalReasons.map((reason) => {
          const detail = reasonDetail[reason];
          return {
            key: reason,
            title: shortReason(reason),
            text: detail.text,
            icon: <BandIcon icon={detail.icon} className="size-14" />,
          };
        })}
      />

      {/* Safety & credentials */}
      <section
        id="safety"
        aria-labelledby="safety-title"
        className="border-y border-border bg-card"
      >
        <div className="site-container grid gap-12 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
          <Reveal>
            <p className="eyebrow tracking-[0.24em]">{why.safety.eyebrow}</p>
            <h2
              id="safety-title"
              className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-5xl"
            >
              {why.safety.title}
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{why.safety.text}</p>

            <p className="mt-8 font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Certifications &amp; training
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-4">
              {credentials.map((credential) => (
                <li
                  key={credential.short + credential.title}
                  className="flex flex-col items-center justify-center bg-background px-2 py-4 text-center"
                >
                  <span className="font-display text-base font-bold uppercase leading-none text-brand">
                    {credential.short}
                  </span>
                  <span className="mt-1 font-display text-[0.62rem] font-semibold uppercase leading-tight tracking-[0.1em] text-brand-ink">
                    {credential.title}
                  </span>
                </li>
              ))}
              <li className="bg-background" aria-hidden="true" />
            </ul>

            <p className="mt-8 font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {why.safety.registrationsTitle}
            </p>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {registrations.map((registration) => (
                <li
                  key={registration.label}
                  className="rounded-sm border border-border bg-background px-3 py-4 text-center"
                >
                  <span className="block font-display text-2xl font-bold leading-none text-brand">
                    {registration.label}
                  </span>
                  <span className="mt-2 block break-all font-display text-[0.78rem] font-semibold tracking-[0.04em] text-brand-ink sm:text-sm">
                    {registration.value}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120} className="relative pb-10">
            <img
              src={why.images.safety}
              alt="Right Angle Solutions crew member in high-visibility safety gear on site"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-sm object-cover shadow-card"
            />
            <ul className="absolute bottom-0 left-6 right-6 grid grid-cols-4 gap-2 rounded-sm bg-card p-3 shadow-card">
              {certifications.map((certification) => (
                <li key={certification.name} className="flex h-16 items-center justify-center">
                  <img
                    src={certification.image}
                    alt={certification.name}
                    loading="lazy"
                    className="max-h-full w-auto object-contain"
                  />
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <PanelStrip
        id="proven-results"
        eyebrow="Proven results"
        title="Trusted by industry leaders."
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
        label="Why RAS by the numbers"
        stats={[
          {
            icon: Award,
            value: "13+",
            label: "Years",
            caption: "Supporting the Disneyland Resort",
          },
          {
            icon: CircleDollarSign,
            value: "$68M+",
            label: "Combined",
            caption: "Client program value",
          },
          {
            icon: MapPinned,
            value: String(offices.length - 1),
            label: "Regions",
            caption: "Licensed regional offices",
          },
          { icon: Clock3, value: "24/7/365", caption: "Emergency response & support" },
        ]}
      />

      {/* Coverage */}
      <section id="coverage" aria-labelledby="coast-title" className="bg-background">
        <div className="site-container grid gap-12 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
          <Reveal className="relative overflow-hidden rounded-sm bg-navy-deep p-6 shadow-card sm:p-10">
            <div className="diagonal-lines absolute inset-0 opacity-40" aria-hidden="true" />
            <img
              src={why.images.map}
              alt="Map of the United States showing Right Angle Solutions nationwide coverage"
              loading="lazy"
              className="relative w-full"
            />
          </Reveal>
          <Reveal delay={120}>
            <p className="eyebrow tracking-[0.24em]">Nationwide &amp; OCONUS</p>
            <h2
              id="coast-title"
              className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-5xl"
            >
              {why.coast.title}
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{why.coast.text}</p>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {offices.map((office) => (
                <li key={office.name}>
                  <Link
                    to="/contact"
                    hash="offices"
                    className="flex h-full flex-col rounded-sm border border-border bg-card px-4 py-3 transition-colors hover:border-brand"
                  >
                    <span className="font-display text-sm font-semibold uppercase leading-tight tracking-[0.04em] text-brand-ink">
                      {office.name.replace(" Regional Office", "").replace("Corporate ", "")}
                    </span>
                    <span className="mt-1 text-xs tracking-wide text-muted-foreground">
                      {office.states.length ? office.states.join(" · ") : "Anaheim, CA"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Testimonials */}
      <section
        id="testimonials"
        aria-labelledby="testimonials-title"
        className="border-y border-border bg-card"
      >
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="testimonials-title"
            eyebrow={why.testimonials.eyebrow}
            title={why.testimonials.title}
            lead={why.testimonials.text}
          />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {testimonials.map((testimonial, index) => (
              <Reveal key={testimonial.name} delay={(index % 2) * 100} className="h-full">
                <figure className="relative flex h-full flex-col rounded-sm border border-border bg-background p-8 sm:p-10">
                  <Quote
                    className="size-10 text-brand/25"
                    fill="currentColor"
                    strokeWidth={0}
                    aria-hidden="true"
                  />
                  <blockquote className="mt-5 flex-1 text-lg leading-relaxed text-foreground/90">
                    “{testimonial.quote}”
                  </blockquote>
                  <figcaption className="mt-8 flex items-center gap-4 border-t border-border pt-6">
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-bold text-primary-foreground">
                      {testimonial.name.charAt(0)}
                    </span>
                    <span>
                      <span className="block font-display text-xl font-semibold uppercase tracking-[0.04em] text-brand-ink">
                        {testimonial.name}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {testimonial.role}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <PillarBand
        id="industries"
        eyebrow="Who we serve"
        title={why.industries.title}
        lead={why.industries.text}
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

      {/* Suppliers */}
      <section
        id="partners"
        aria-labelledby="suppliers-title"
        className="border-t border-border bg-card"
      >
        <div className="site-container py-14 lg:py-20">
          <BandHeading
            id="suppliers-title"
            eyebrow="Trusted partners & suppliers"
            title="Built with industry leaders."
            lead={
              <Link
                to="/divisions"
                className="group inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
              >
                See what we deliver
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            }
          />
          <Reveal delay={120}>
            <LogoWall logos={supplierPartners} className="mt-12" />
          </Reveal>
        </div>
      </section>

      <PartnerBand />
    </>
  );
}
