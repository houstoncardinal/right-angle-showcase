import { Link } from "@tanstack/react-router";
import { Quote } from "lucide-react";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Star } from "@/components/site/icons";

import { pastPerformance } from "@/data/company";
import { industries, supplierPartners, testimonials, why } from "@/data/content";
import { EMERGENCY_PHONE, EMERGENCY_TEL, REVIEW_URL } from "@/data/site";
import { whyFaqs } from "@/data/faqs";
import { markets } from "@/data/markets";
import { projectDetails, projectLink } from "@/data/panels";
import { fillText } from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { CoveragePanel } from "./CoverageMap";
import { useCredentials } from "./credentials/context";
import { CredentialsSection } from "./credentials/CredentialsSection";
import { FaqBand, LandingHero, PanelStrip, PartnerBand } from "./Landing";
import { industryIcon } from "./MarketPage";
import { ButtonLink, LogoMarquee, Reveal } from "./Shared";

/**
 * The four claims RAS makes to a buyer, each grouped from the capability
 * statement's eight "why federal clients choose RAS" reasons and paired with
 * the evidence behind it. Nothing here is new information—only organized so a
 * contracting officer or facilities director can verify each claim quickly.
 */
const claims = [
  {
    id: "accountability",
    reasons: ["Single point of accountability", "Self-performed work"],
    title: "One team owns the outcome.",
    text: "RAS self-performs across trades—facility maintenance, construction and renovation, civil and utility work, welding and fabrication, water systems and safety services—and coordinates every one of them under a single plan. No hand-offs between contracts, no gaps in scope, no finger-pointing.",
    proof: {
      value: "13+ years",
      text: "supporting our longest-standing client, a major theme park and resort.",
    },
  },
  {
    id: "live-environments",
    reasons: ["Mission-first execution", "Active-facility expertise"],
    title: "Built for operations that can’t stop.",
    text: "Our crews work inside active manufacturing plants, distribution centers, utility systems, theme parks and government installations. Every task is planned around production, guests and mission schedules—and around the consequences if something goes wrong.",
    proof: {
      value: "Nationwide",
      text: "facility operations, maintenance and construction programs for a global food and beverage manufacturer.",
    },
  },
  {
    id: "response",
    reasons: ["Rapid mobilization", "24/7/365 response"],
    title: "Fast when it matters.",
    text: "A 24-hour emergency line, crews and equipment that mobilize on compressed timelines, and corporate and satellite offices across the country mean a failure, flood or spill gets a response—not a voicemail.",
    proof: {
      value: EMERGENCY_PHONE,
      text: "answered around the clock, every day of the year.",
      href: EMERGENCY_TEL,
    },
  },
  {
    id: "safety",
    reasons: ["Safety-driven operations", "Credentialed crews"],
    title: "Safety you can verify.",
    text: "Crew training and credentials include {{training}}. Memberships include {{memberships}}. Professional, uniformed and trained people on your site, every day.",
    proof: {
      value: "Credentials & Compliance",
      text: "lists every license, registration, training and membership in one place.",
      href: "#credentials",
    },
  },
] as const;

export function WhyChoosePage() {
  const { phrases } = useCredentials();
  return (
    <>
      <LandingHero
        crumbs={[{ label: "About" }, { label: "Why Choose Us" }]}
        kicker={["Why choose RAS", "Mission-first execution."]}
        title="One accountable partner."
        subtitle="Facilities, infrastructure & emergency response contractor"
        text={fillText(why.text, phrases) || why.textPlain}
        image={why.images.hero}
        actions={
          <>
            <ButtonLink to="/contact">{why.label}</ButtonLink>
            <ButtonLink to="/capabilities" variant="outline">
              Capability statement
            </ButtonLink>
          </>
        }
      />

      <CaseForRas />

      <PanelStrip
        id="proven-results"
        eyebrow="Proven results"
        title="Proven where failure isn’t an option."
        lead="Long-term programs for demanding organizations. Client names and contract values stay confidential."
        label="Past performance"
        panels={pastPerformance.map((item) => ({
          key: item.id,
          title: item.client,
          tagline: item.scope,
          image: item.image,
          secondImage: item.secondImage,
          metric: item.metric,
          tag: "Project",
          details: projectDetails(item),
          ...projectLink(item),
        }))}
        action={{ label: "Full capability statement", to: "/capabilities" }}
      />

      <CredentialsSection />

      {/* Coverage: a compact header row over a full-width map. */}
      <section id="coverage" aria-labelledby="coast-title" className="scroll-mt-28 bg-background">
        <div className="site-container py-12 sm:py-14 lg:py-16">
          <Reveal className="grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end lg:gap-14">
            <div>
              <p className="eyebrow tracking-[0.24em]">Nationwide &amp; OCONUS</p>
              <h2
                id="coast-title"
                className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-[3.1rem]"
              >
                {why.coast.title}
              </h2>
            </div>
            <div className="lg:pb-1">
              <p className="text-[1.02rem] leading-relaxed text-muted-foreground">
                {why.coast.text}{" "}
                {fillText(
                  "Our corporate headquarters is in {{hq_city}}, with {{office_summary}}, and crews that deploy anywhere in the country—and beyond it.",
                  phrases,
                )}
              </p>
              <Link
                to="/contact"
                hash="offices"
                className="group mt-2 inline-flex min-h-11 items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand underline-offset-4 hover:underline"
              >
                Office addresses &amp; contacts
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={100} className="mt-6 min-w-0 lg:mt-8">
            <CoveragePanel layout="side" />
          </Reveal>
        </div>
      </section>

      <Testimonials />

      <Industries />

      <Partners />

      <FaqBand
        faqs={whyFaqs}
        title="Questions buyers ask."
        lead="Straight answers on licensing, certifications, self-performance and response times."
        aside={
          <ButtonLink to="/contact" variant="ghost">
            Ask us anything
          </ButtonLink>
        }
      />

      <PartnerBand />
    </>
  );
}

/* --------------------------------------------------------- Case for RAS -- */

/** Shared section header: the title on the left, the lead on the right. */
function SectionHeader({
  id,
  eyebrow,
  title,
  lead,
  action,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead?: string;
  action?: ReactNode;
}) {
  return (
    <Reveal className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:items-end lg:gap-16">
      <div>
        <p className="eyebrow tracking-[0.24em]">{eyebrow}</p>
        <h2 id={id} className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-[3.1rem]">
          {title}
        </h2>
      </div>
      {lead || action ? (
        <div className="lg:pb-1">
          {lead ? (
            <p className="text-[1.02rem] leading-relaxed text-muted-foreground">{lead}</p>
          ) : null}
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      ) : null}
    </Reveal>
  );
}

/**
 * Four claims, each with the evidence behind it, as a 2 × 2 grid that reads
 * like an evaluation sheet (one column on phones).
 */
function CaseForRas() {
  const { phrases } = useCredentials();
  return (
    <section id="reasons" aria-labelledby="case-title" className="scroll-mt-28 bg-background">
      <div className="site-container py-12 sm:py-14 lg:py-16">
        <SectionHeader
          id="case-title"
          eyebrow="The case for RAS"
          title="Why clients trust RAS with high-consequence work."
          lead="Federal, military, utility, industrial and commercial clients choose RAS for the same four reasons. Each one comes with proof you can check."
        />
        <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:mt-10 lg:gap-5">
          {claims.map((claim, index) => (
            <Reveal
              as="li"
              key={claim.id}
              delay={index * 60}
              className="scroll-mt-32"
              id={claim.id}
            >
              <article className="flex h-full flex-col rounded-xl border border-border bg-white p-5 transition-[border-color,box-shadow] duration-300 hover:border-brand/40 hover:shadow-[0_24px_44px_-30px_rgb(15_25_55/0.5)] sm:p-7">
                <ul className="flex flex-wrap gap-1.5" aria-label="Covers">
                  {claim.reasons.map((reason) => (
                    <li
                      key={reason}
                      className="rounded-full bg-tint px-2.5 py-0.5 text-[0.86rem] font-medium text-brand-ink"
                    >
                      {reason}
                    </li>
                  ))}
                </ul>
                <h3 className="mt-3.5 font-display text-[1.6rem] font-bold uppercase leading-[1.04] text-brand-ink sm:text-[1.9rem]">
                  {claim.title}
                </h3>
                <p className="mt-2.5 text-[1.06rem] leading-relaxed text-muted-foreground">
                  {fillText(claim.text, phrases)}
                </p>
                <p className="mt-auto flex items-baseline gap-3 border-t border-border pt-4 text-[1.04rem] leading-snug text-foreground [&:not(:first-child)]:mt-5">
                  <span className="shrink-0 font-display text-[0.78rem] font-semibold uppercase tracking-[0.2em] text-safety-red">
                    Proof
                  </span>
                  <span>
                    {"href" in claim.proof ? (
                      <a
                        href={claim.proof.href}
                        className="font-display text-[1.1rem] font-bold text-brand-ink underline-offset-4 hover:underline"
                      >
                        {claim.proof.value}
                      </a>
                    ) : (
                      <strong className="font-display text-[1.1rem] font-bold uppercase text-brand-ink">
                        {claim.proof.value}
                      </strong>
                    )}{" "}
                    {claim.proof.text}
                  </span>
                </p>
              </article>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Testimonials -- */

/** Three quotes side by side on desktop; a swipeable row on phones. */
function Testimonials() {
  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="scroll-mt-28 border-y border-border bg-tint"
    >
      <div className="site-container py-12 sm:py-14 lg:py-16">
        <SectionHeader
          id="testimonials-title"
          eyebrow={why.testimonials.eyebrow}
          title="In our partners’ words."
          lead={why.testimonials.text}
        />
        {/* On phones this row scrolls sideways, so it takes keyboard focus for the arrow keys. */}
        <ul
          tabIndex={0}
          aria-labelledby="testimonials-title"
          className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-brand md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 lg:mt-10"
        >
          {testimonials.map((testimonial, index) => (
            <li key={testimonial.name} className="w-[85%] shrink-0 snap-center md:w-auto">
              <figure
                className={cn(
                  "flex h-full flex-col rounded-xl p-6 sm:p-7",
                  index === 0
                    ? "surface-dark bg-navy-deep text-white"
                    : "border border-border bg-white",
                )}
              >
                <Quote
                  className={cn("size-8", index === 0 ? "text-white/25" : "text-brand/20")}
                  fill="currentColor"
                  strokeWidth={0}
                  aria-hidden="true"
                />
                <blockquote
                  className={cn(
                    "mt-4 text-[1.02rem] leading-relaxed",
                    index === 0 ? "text-white" : "text-foreground",
                  )}
                >
                  “{testimonial.quote}”
                </blockquote>
                <div className="mt-auto">
                  <Attribution testimonial={testimonial} dark={index === 0} />
                </div>
              </figure>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <p className="flex items-center gap-3 text-[1.04rem] text-brand-ink">
            <span className="flex text-[#c98a12]" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} className="size-4 fill-current" strokeWidth={0} />
              ))}
            </span>
            <span>
              <span className="font-semibold">Worked with RAS?</span> Share your experience on
              Google. It helps other organizations choose with confidence.
            </span>
          </p>
          <a
            href={REVIEW_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-sm border border-brand/40 bg-white px-4 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white"
          >
            Leave a review
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

function Attribution({
  testimonial,
  dark = false,
}: {
  testimonial: (typeof testimonials)[number];
  dark?: boolean;
}) {
  return (
    <figcaption
      className={cn(
        "mt-6 flex items-center gap-3.5 border-t pt-5",
        dark ? "border-white/15" : "border-border",
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full font-display text-base font-bold",
          dark ? "bg-white text-navy-deep" : "bg-brand text-primary-foreground",
        )}
        aria-hidden="true"
      >
        {testimonial.name.charAt(0)}
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            "block font-display text-[1rem] font-semibold uppercase tracking-[0.04em]",
            dark ? "text-white" : "text-brand-ink",
          )}
        >
          {testimonial.name}
        </span>
        <span
          className={cn(
            "block text-[0.92rem] leading-snug",
            dark ? "text-white/70" : "text-muted-foreground",
          )}
        >
          {testimonial.role}
        </span>
      </span>
    </figcaption>
  );
}

/* ----------------------------------------------------------- Industries -- */

function Industries() {
  return (
    <section
      id="industries"
      aria-labelledby="industries-title"
      className="scroll-mt-28 bg-background"
    >
      <div className="site-container py-12 sm:py-14 lg:py-16">
        <SectionHeader
          id="industries-title"
          eyebrow="Who we serve"
          title={why.industries.title}
          lead={why.industries.text}
        />
        <Reveal delay={80}>
          <ul className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3">
            {industries.map((industry) => {
              const market = markets.find((item) => item.sectors.includes(industry));
              const Icon = industryIcon(industry);
              const body = (
                <>
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-mist-soft text-brand">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[1rem] font-semibold uppercase leading-tight tracking-[0.02em] text-brand-ink">
                      {industry}
                    </span>
                    {market ? (
                      <span className="mt-0.5 block text-[0.88rem] text-muted-foreground">
                        {market.title}
                      </span>
                    ) : null}
                  </span>
                  {market ? (
                    <ArrowRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  ) : null}
                </>
              );
              const box =
                "flex h-full min-h-[4.25rem] items-center gap-3.5 rounded-lg border border-border bg-white px-4 py-3";
              return (
                <li key={industry}>
                  {market ? (
                    <Link
                      to={market.path}
                      className={cn(
                        box,
                        "group transition-[border-color,box-shadow] hover:border-brand/40 hover:shadow-[0_16px_30px_-24px_rgb(15_25_55/0.5)]",
                      )}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className={box}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Partners -- */

/** Manufacturer and supplier logos, as an endless strip across the full width. */
function Partners() {
  return (
    <section
      id="partners"
      aria-labelledby="partners-title"
      className="border-t border-border bg-white"
    >
      <div className="site-container flex flex-col justify-between gap-1.5 pt-10 sm:flex-row sm:items-end sm:pt-12">
        <h2
          id="partners-title"
          className="font-display text-[1.15rem] font-semibold uppercase tracking-[0.08em] text-brand-ink"
        >
          Manufacturer &amp; supplier partners
        </h2>
        <p className="text-[1rem] text-muted-foreground">
          The equipment and building systems RAS installs and services.
        </p>
      </div>
      <LogoMarquee
        logos={supplierPartners}
        label="Manufacturer and supplier partners"
        className="py-8 sm:py-10"
      />
    </section>
  );
}
