import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, MapPin } from "@/components/site/icons";

import { capabilities, capabilityById, type Capability } from "@/data/capabilities";
import { bySlug, label, ofCategory } from "@/lib/credentials/model";
import { useCredentials, useFill } from "./credentials/context";
import { emergencyFaq, lowerTitle, startFaq } from "@/data/faqs";
import { markets } from "@/data/markets";
import { SERVICE_REQUEST_URL } from "@/data/site";
import { capabilityService, faqPage, webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";
import { FederalCredentials } from "./FederalCredentials";
import { QuestionsAside, actionPromises } from "./DivisionPage";
import {
  BandHeading,
  BandIcon,
  ExploreNavigator,
  FaqBand,
  LandingHero,
  PartnerBand,
  PhotoCredit,
  PillarBand,
  StepBadge,
} from "./Landing";
import { ButtonLink, ContactText, Reveal } from "./Shared";
import { srcSetFor } from "@/data/image-catalog";

const MOTTO = [
  "Understand the mission",
  "Remove obstacles",
  "Execute with precision",
  "Deliver results",
];

const capabilityFaqs = (capability: Capability) => [...capability.faqs, emergencyFaq, startFaq];

/** <head> for a capability route: meta, canonical and Service/FAQ/breadcrumb schema. */
export function capabilityHead(capability: Capability) {
  return pageHead({
    title: capability.metaTitle,
    description: capability.metaDescription,
    path: capability.path,
    image: capability.images.hero.src,
    imageAlt: capability.images.hero.alt,
    schema: [
      ...webPage({
        path: capability.path,
        name: capability.metaTitle,
        description: capability.metaDescription,
        image: capability.images.hero.src,
        about: `${capability.path}#service`,
        trail: [
          { name: "Capabilities", path: "/capabilities" },
          { name: capability.title, path: capability.path },
        ],
      }),
      capabilityService(capability),
      faqPage(capability.path, capabilityFaqs(capability)),
    ],
  });
}

export function CapabilityPage({ capability }: { capability: Capability }) {
  const { items } = useCredentials();
  const { fill } = useFill();
  // Copy and stats that cite a credential are filled from the live records;
  // anything whose credential isn't live is left out.
  const points = capability.overview.points.flatMap((point) => {
    const text = fill(point.text);
    return text ? [{ ...point, text }] : [];
  });
  const codes = ofCategory(items, "naics").filter((naics) =>
    capability.naics.includes(naics.number),
  );
  const credentials = capability.credentials.flatMap((slug) => {
    const item = bySlug(items, slug);
    return item ? [item] : [];
  });
  const related = capability.related
    .map((id) => capabilityById[id])
    .filter(Boolean) as Capability[];

  // Flow for a buyer: what's included → how we deliver it → proof →
  // numbers → our approach → where we work → answers → act → explore.
  return (
    <div className="compact-sections">
      <LandingHero
        crumbs={[{ label: "Capabilities", to: "/capabilities" }, { label: capability.title }]}
        kicker={[capability.kicker]}
        title={capability.title}
        titleClassName="sm:text-[3.6rem] lg:text-[4.25rem]"
        text={
          <>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-mist sm:text-base">
              {capability.summary}
            </p>
            <p className="mt-4">{capability.heroText}</p>
          </>
        }
        image={capability.images.hero.src}
        imageAlt={capability.images.hero.alt}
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

      {/* 1. What's included */}
      <PillarBand
        id="scope"
        variant="cards"
        className="bg-white"
        eyebrow="What's included"
        // The hero's sub-headline becomes this section's headline, so the page
        // reads as one argument instead of repeating the H1.
        title={
          <span className="block text-[2rem] leading-[1.02] sm:text-[2.6rem] lg:text-[2.75rem]">
            {capability.summary}
          </span>
        }
        lead={
          <>
            Each scope below can stand alone or be bundled into one program.{" "}
            <Link
              to="/contact"
              className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 transition-colors hover:text-brand-ink hover:decoration-brand"
            >
              Tell us what you need
            </Link>{" "}
            or{" "}
            <a
              href={SERVICE_REQUEST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 transition-colors hover:text-brand-ink hover:decoration-brand"
            >
              request service
            </a>
            .
          </>
        }
        items={capability.scope.map((item) => ({
          key: item.title,
          title: item.title,
          // Credential facts in scope text come from the live records.
          text: fill(item.text),
          icon: <BandIcon icon={item.icon} className="size-14" />,
        }))}
      />

      {/* 2. How RAS delivers it — headline, one-line lead, proof points; the
          photo matches the text column's height and carries the credentials. */}
      <section
        id="overview"
        aria-labelledby="overview-title"
        className="scroll-mt-28 border-y border-border bg-tint"
      >
        <div className="site-container grid gap-6 py-10 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-stretch lg:gap-12 lg:py-14">
          <Reveal className="flex flex-col">
            <p className="eyebrow tracking-[0.24em]">How RAS delivers it</p>
            <h2
              id="overview-title"
              className="display-title mt-2 text-[2rem] text-brand-ink sm:text-[2.5rem] lg:text-[2.6rem]"
            >
              {capability.overview.title}
            </h2>
            <p className="mt-3 max-w-xl text-[1.02rem] leading-relaxed text-foreground sm:text-[1.08rem]">
              <ContactText text={capability.overview.lead} />
            </p>
            <ul className="mt-5 divide-y divide-border overflow-hidden rounded-lg border border-border bg-white">
              {points.map((point) => (
                <li
                  key={point.label}
                  className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:items-baseline sm:gap-5 sm:px-5 sm:py-3.5"
                >
                  <span className="flex items-center gap-2.5 font-display text-[0.95rem] font-semibold uppercase leading-tight tracking-[0.04em] text-brand-ink">
                    <span
                      className="h-3.5 w-[3px] shrink-0 rounded-full bg-brand"
                      aria-hidden="true"
                    />
                    {point.label}
                  </span>
                  <span className="text-[0.92rem] leading-snug text-muted-foreground">
                    <ContactText text={point.text} />
                  </span>
                </li>
              ))}
            </ul>
            {codes.length ? (
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  NAICS
                </span>
                <ul className="flex flex-wrap gap-2">
                  {codes.map((code) => (
                    <li
                      key={code.id}
                      className="inline-flex items-center gap-2 rounded-sm border border-border bg-white px-2.5 py-1.5 text-[0.82rem]"
                    >
                      <span className="font-display font-bold tracking-[0.06em] text-brand">
                        {code.number}
                      </span>
                      <span className="text-foreground">{code.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Reveal>

          <Reveal delay={120} className="relative">
            <figure className="surface-dark relative overflow-hidden rounded-lg bg-navy shadow-card lg:h-full">
              <img
                src={capability.images.gallery[0].src}
                srcSet={srcSetFor(capability.images.gallery[0].src)}
                sizes="(min-width: 1024px) 50vw, 100vw"
                alt={capability.images.gallery[0].alt}
                loading="lazy"
                className="hidden aspect-[3/1] w-full object-cover sm:block lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
              />
              <span
                className="absolute inset-0 hidden bg-[linear-gradient(180deg,transparent_35%,color-mix(in_oklab,var(--navy-deep)_88%,transparent)_100%)] sm:block"
                aria-hidden="true"
              />
              <PhotoCredit src={capability.images.gallery[0].src} />
              {/* Credentials: on the photo from tablets up; a navy card on phones. */}
              {credentials.length ? (
                <figcaption className="relative bg-navy-deep p-4 sm:absolute sm:inset-x-0 sm:bottom-0 sm:bg-transparent sm:p-5 lg:p-6">
                  <p className="font-display text-[0.75rem] font-semibold uppercase tracking-[0.22em] text-mist">
                    Credentials
                  </p>
                  <ul className="mt-2.5 flex flex-wrap gap-1.5">
                    {credentials.map((credential) => (
                      <li
                        key={credential.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-on-dark/25 bg-navy-deep/60 px-2.5 py-1 text-[0.8rem] leading-tight text-on-dark backdrop-blur-sm"
                      >
                        <Check
                          className="size-3.5 shrink-0 text-mist"
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                        {label(credential)}
                      </li>
                    ))}
                  </ul>
                </figcaption>
              ) : null}
            </figure>
          </Reveal>
        </div>
      </section>

      {/* 4. How we deliver */}
      <PillarBand
        id="approach"
        variant="steps"
        eyebrow="How we deliver"
        title="Understand. Remove. Execute. Deliver."
        lead="Four commitments that guide every RAS engagement—applied to this capability."
        items={MOTTO.map((step, index) => ({
          key: step,
          title: step,
          text: capability.approach[index],
          icon: <StepBadge n={index + 1} />,
        }))}
      />

      {/* 5. Where we work */}
      <section
        id="environments"
        aria-labelledby="environments-title"
        className="scroll-mt-28 border-y border-border bg-card"
      >
        <div className="site-container py-11 sm:py-12 lg:py-16">
          <BandHeading
            id="environments-title"
            eyebrow="Where we work"
            title="Available in every market we serve."
            lead={`RAS delivers ${lowerTitle(capability.title)} for commercial and industrial, government and defense, infrastructure and sustainability clients. Operations keep running while we work.`}
          />
          <div className="mt-8 grid gap-4 sm:gap-6 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <Reveal className="overflow-hidden rounded-lg border border-border bg-white">
              <figure className="relative aspect-[16/9] overflow-hidden bg-navy">
                <img
                  src={capability.images.gallery[1].src}
                  srcSet={srcSetFor(capability.images.gallery[1].src)}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  alt={capability.images.gallery[1].alt}
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover"
                />
                <PhotoCredit src={capability.images.gallery[1].src} />
              </figure>
              <ul className="grid grid-cols-2 gap-px bg-border">
                {capability.environments.map((environment) => (
                  <li
                    key={environment}
                    className="flex items-center gap-2.5 bg-white px-3 py-3 sm:gap-3 sm:px-5 sm:py-3.5"
                  >
                    <MapPin className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span className="font-display text-[0.88rem] font-semibold uppercase leading-tight tracking-[0.04em] text-brand-ink sm:text-[0.98rem]">
                      {environment}
                    </span>
                  </li>
                ))}
                {capability.environments.length % 2 === 1 ? (
                  <li className="bg-white" aria-hidden="true" />
                ) : null}
              </ul>
            </Reveal>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4" aria-label="Markets">
              {markets.map((market, index) => (
                <Reveal as="li" key={market.path} delay={index * 80}>
                  <Link
                    to={market.path}
                    className="group relative block h-full min-h-40 overflow-hidden rounded-lg bg-navy sm:min-h-52"
                  >
                    <img
                      src={market.image}
                      srcSet={srcSetFor(market.image)}
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      alt={market.imageAlt}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span
                      className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,color-mix(in_oklab,var(--navy-deep)_90%,transparent))]"
                      aria-hidden="true"
                    />
                    <span className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5">
                      <span className="block font-display text-[0.78rem] font-semibold uppercase tracking-[0.2em] text-mist">
                        Market
                      </span>
                      <span className="mt-1 flex items-center justify-between gap-3 font-display text-base font-semibold uppercase leading-tight text-on-dark sm:text-xl">
                        {market.title}
                        <ArrowRight
                          className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-1 hidden text-sm text-on-dark sm:block">
                        {market.tagline}
                      </span>
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Federal readiness — every capability serves government clients */}
      <FederalCredentials
        placement="summary_capability_pages"
        eyebrow="Federal & government"
        lead={`Trained crews and active federal registrations behind every ${lowerTitle(capability.title)} engagement.`}
      />

      {/* 6. Answers */}
      <FaqBand
        faqs={capabilityFaqs(capability)}
        lead={`Common questions about ${lowerTitle(capability.title)} from Right Angle Solutions.`}
        aside={<QuestionsAside />}
      />

      {/* 7. Act */}
      <PartnerBand
        eyebrow="One accountable partner"
        title="Let’s scope your requirement."
        text="Tell us about the site, the mission and the timeline—our team will take it from there."
        primary={{ label: "Contact our team", to: "/contact" }}
        promises={actionPromises}
        image={capability.images.hero.src}
      />

      {/* 8. Related — and every other capability, one tap away */}
      <ExploreNavigator
        id="related"
        eyebrow="Related capabilities"
        title="Capabilities that work together."
        all={{ to: "/capabilities", label: "All eight capabilities" }}
        current={capability.path}
        items={[
          capability,
          ...related,
          ...capabilities.filter((item) => item.id !== capability.id && !related.includes(item)),
        ]
          .sort(
            (x, y) =>
              capabilities.findIndex((item) => item.id === x.id) -
              capabilities.findIndex((item) => item.id === y.id),
          )
          .map((item) => ({
            to: item.path,
            title: item.title,
            icon: item.icon,
            ...(related.includes(item) ? { tag: "Works with this" } : {}),
          }))}
      />
    </div>
  );
}
