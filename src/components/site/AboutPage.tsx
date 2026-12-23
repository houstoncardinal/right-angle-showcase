import { BadgeCheck, Handshake, Repeat2, Scale, ShieldCheck } from "lucide-react";
import { Mail, Phone } from "@/components/site/icons";

import { capabilityStatement, companyInfo, pastPerformance } from "@/data/company";
import { about, communityPartners, values } from "@/data/content";
import { SERVICE_REQUEST_URL } from "@/data/site";
import { projectDetails, projectLink } from "@/data/panels";
import { BandHeading, LandingHero, PanelStrip, PartnerBand } from "./Landing";
import { ButtonLink, Email, LogoWall, Reveal, TrustBadges } from "./Shared";
import { cn } from "@/lib/utils";
import { useFill } from "./credentials/context";
import { altFor, srcSetFor } from "@/data/image-catalog";

const valueIcons = [Repeat2, Scale, ShieldCheck, Handshake];

/** Our people at work — RAS crews in RAS gear, on real projects. */
const CULTURE: { src: string; alt: string; caption: string; layout: string; position?: string }[] =
  [
    {
      src: "/images/field/crew-teamwork-loading.jpg",
      alt: "An RAS crew in RAS-branded safety vests working together to load materials on site",
      caption: "One crew, one plan",
      layout: "aspect-[3/4] lg:row-span-2 lg:aspect-auto",
    },
    {
      src: "/images/field/crate-rigging-team.jpg",
      alt: "RAS crew members working together on top of an equipment crate during a lift",
      caption: "Teamwork on every lift",
      layout: "aspect-[3/4] sm:aspect-[4/3] lg:col-span-2 lg:aspect-auto",
    },
    {
      src: "/images/field/crew-conversation.jpg",
      alt: "Three RAS crew members talking through the next task on site",
      caption: "Planning together",
      layout:
        "col-span-2 aspect-[16/10] sm:col-span-1 sm:aspect-[3/4] lg:row-span-2 lg:aspect-auto",
      position: "center 30%",
    },
    {
      src: "/images/field/aerial-lift-ceiling.jpg",
      alt: "Two RAS technicians in RAS safety vests working overhead from an aerial lift",
      caption: "Overhead work, done safely",
      layout: "aspect-[4/3] lg:aspect-auto",
    },
    {
      src: "/images/ras/safety-environmental-team.jpg",
      alt: "An RAS safety lead with team members in protective suits preparing for a hazardous entry",
      caption: "{{cred:hazwoper-40}}-trained teams",
      layout: "aspect-[4/3] lg:aspect-auto",
    },
  ];

export function AboutPage() {
  const poc = companyInfo.pointOfContact;
  const { fill } = useFill();
  const mbe = fill("{{mbe_name}}");
  return (
    <div className="compact-sections">
      <LandingHero
        crumbs={[{ label: "About" }, { label: "Who We Are" }]}
        kicker={["About RAS", "Who we are."]}
        title={
          <>
            More than a contractor.
            <br />A long-term partner.
          </>
        }
        titleClassName="lg:text-[4.4rem]"
        text={about.mission}
        image={about.images.hero}
        imageAlt="An RAS crew lead briefing team members on site, all in RAS safety vests and hard hats"
        imagePosition="center 30%"
        actions={
          <>
            <ButtonLink to="/contact" hash="partner">
              Partner with RAS
            </ButtonLink>
            <ButtonLink href={SERVICE_REQUEST_URL} variant="outline" icon="external">
              Request Service
            </ButtonLink>
          </>
        }
      />

      <TrustBadges />

      <ValuesBand />

      {/* Who we are */}
      <section
        id="legacy"
        aria-labelledby="legacy-title"
        className="scroll-mt-28 border-y border-border bg-tint"
      >
        <div className="site-container grid gap-8 py-11 sm:py-12 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16">
          <Reveal className="relative">
            <div
              className="absolute -inset-3 -z-10 rounded-sm bg-mist-soft sm:-inset-4"
              aria-hidden="true"
            />
            <img
              src="/images/field/golden-hour-walkthrough.jpg"
              srcSet={srcSetFor("/images/field/golden-hour-walkthrough.jpg")}
              sizes="(min-width: 1024px) 45vw, 100vw"
              alt="Two RAS crew members in safety vests walking through staged equipment at golden hour"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-sm object-cover shadow-card"
            />
            <div className="surface-dark absolute -bottom-6 right-6 rounded-sm bg-brand px-6 py-5 shadow-card sm:right-8">
              <p className="font-display text-5xl font-bold leading-none text-on-dark">17+</p>
              <p className="mt-1 font-display text-sm font-semibold uppercase tracking-[0.18em] text-on-dark">
                Years of proven performance
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <p className="eyebrow tracking-[0.24em]">In this for the long haul</p>
            <h2
              id="legacy-title"
              className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-5xl"
            >
              {about.legacy.title}
            </h2>
            <div className="mt-6 space-y-5 text-[1.05rem] leading-relaxed text-muted-foreground lg:text-lg">
              <p>{capabilityStatement.introduction[0]}</p>
              <p>{capabilityStatement.introduction[1]}</p>
              {about.legacy.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            {mbe ? (
              <p className="mt-6 inline-flex items-center gap-2 rounded-sm bg-mist-soft px-4 py-2 font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand">
                <BadgeCheck className="size-4" aria-hidden="true" />
                {mbe.replace(/ \(MBE\)$/, "")}
              </p>
            ) : null}
          </Reveal>
        </div>
      </section>

      {/* Culture: our people at work */}
      <section id="culture" aria-labelledby="culture-title" className="scroll-mt-28 bg-white">
        <div className="site-container py-11 sm:py-12 lg:py-16">
          <BandHeading
            id="culture-title"
            eyebrow="Our culture"
            title="People who show up."
            lead="Uniformed, trained and credentialed crews who plan together, work safely and see every job through—the culture behind every RAS project."
          />
          <Reveal
            as="ul"
            className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-10 lg:h-[36rem] lg:grid-cols-4 lg:grid-rows-2"
          >
            {CULTURE.map((photo) => (
              <li
                key={photo.src}
                className={cn("group relative overflow-hidden rounded-lg bg-navy", photo.layout)}
              >
                <img
                  src={photo.src}
                  srcSet={srcSetFor(photo.src)}
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  alt={photo.alt}
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] group-hover:scale-105"
                  style={photo.position ? { objectPosition: photo.position } : undefined}
                />
                <span
                  className="absolute inset-x-0 bottom-0 h-2/5 bg-[linear-gradient(0deg,color-mix(in_oklab,var(--navy-deep)_85%,transparent),transparent)]"
                  aria-hidden="true"
                />
                <span className="absolute inset-x-0 bottom-0 p-3.5 font-display text-[0.9rem] font-semibold uppercase leading-tight tracking-[0.08em] text-white sm:p-5 sm:text-[1rem]">
                  {fill(photo.caption) || "Hazardous-entry teams"}
                </span>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <PanelStrip
        id="proven-results"
        eyebrow="Proven results"
        title="Partners who stay."
        lead="Long-term programs for some of the most demanding organizations in the country."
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
        action={{ label: "View our capabilities", to: "/capabilities" }}
      />

      {/* Leadership */}
      <section id="leadership" aria-labelledby="leadership-title" className="bg-background">
        <div className="site-container grid gap-8 py-11 sm:py-12 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16">
          <Reveal className="order-2 lg:order-1">
            <p className="eyebrow tracking-[0.24em]">Our leadership</p>
            <h2
              id="leadership-title"
              className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-5xl"
            >
              {about.leader.name}
            </h2>
            <p className="mt-3 font-display text-lg font-semibold uppercase tracking-[0.2em] text-brand">
              Founder &amp; CEO
            </p>
            <p className="mt-6 border-l-2 border-brand/40 pl-6 text-lg leading-relaxed text-muted-foreground">
              {about.leader.bio}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={`mailto:${poc.email}`} variant="ghost" icon="none">
                <span className="inline-flex items-center gap-2">
                  <Mail className="size-4 shrink-0" aria-hidden="true" />{" "}
                  <Email address={poc.email} />
                </span>
              </ButtonLink>
              <ButtonLink href={poc.tel} variant="ghost" icon="none">
                <span className="inline-flex items-center gap-2">
                  <Phone className="size-4" aria-hidden="true" /> {poc.phone}
                </span>
              </ButtonLink>
            </div>
          </Reveal>
          <Reveal delay={120} className="order-1 lg:order-2">
            <div className="surface-dark relative isolate overflow-hidden rounded-sm bg-navy-deep shadow-card">
              <img
                src={about.images.leadership}
                srcSet={srcSetFor(about.images.leadership)}
                sizes="(min-width: 1024px) 40vw, 100vw"
                alt={altFor(about.images.leadership)}
                loading="lazy"
                className="aspect-[6/5] w-full object-cover opacity-90"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-[linear-gradient(0deg,var(--navy-deep),transparent)] p-7">
                <div>
                  <p className="font-display text-sm font-semibold uppercase tracking-[0.22em] text-mist">
                    Founder &amp; CEO
                  </p>
                  <p className="mt-1 font-display text-3xl font-semibold uppercase text-on-dark">
                    {about.leader.name}
                  </p>
                </div>
                <span className="hidden font-display text-sm font-semibold uppercase tracking-[0.18em] text-on-dark-muted sm:block">
                  Right Angle Solutions, Inc.®
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Community */}
      <section
        id="community"
        aria-labelledby="community-title"
        className="border-t border-border bg-card"
      >
        <div className="site-container py-11 sm:py-12 lg:py-16">
          <BandHeading
            id="community-title"
            eyebrow={about.community.eyebrow}
            title={about.community.title}
            lead={about.community.closing}
          />
          <Reveal className="mt-8 grid gap-5 text-lg leading-relaxed text-muted-foreground lg:grid-cols-2 lg:gap-16">
            {about.community.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Reveal>
          <Reveal delay={120}>
            <LogoWall logos={communityPartners} size="lg" className="mt-12" />
          </Reveal>
        </div>
      </section>

      <PartnerBand />
    </div>
  );
}

/**
 * Our values: four cards whose headlines and paragraphs sit on shared rows
 * (CSS subgrid), so every card lines up regardless of screen width.
 */
function ValuesBand() {
  return (
    <section id="values" aria-labelledby="values-title" className="scroll-mt-28 bg-white">
      <div className="site-container py-10 sm:py-12 lg:py-14">
        <BandHeading
          id="values-title"
          eyebrow="Our values"
          title="The standard behind every project."
          lead="Four commitments every RAS team member brings to every site, every day."
        />
        <ol className="mt-7 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {values.map((value, index) => {
            const Icon = valueIcons[index] ?? ShieldCheck;
            return (
              <Reveal
                as="li"
                key={value.title}
                delay={index * 70}
                className="group relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 overflow-hidden rounded-lg border border-border bg-card p-5 transition-[border-color,box-shadow] duration-300 hover:border-brand/30 hover:shadow-card sm:row-span-3 sm:grid-cols-1 sm:grid-rows-subgrid sm:gap-y-0 sm:p-6"
              >
                <span
                  className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-brand transition-transform duration-500 group-hover:scale-x-100"
                  aria-hidden="true"
                />
                <div className="row-span-2 flex flex-col items-center gap-2 sm:row-span-1 sm:flex-row sm:justify-between">
                  <span className="grid size-12 place-items-center rounded-md bg-tint text-brand ring-1 ring-brand/10 sm:size-14">
                    <Icon className="size-6 sm:size-7" aria-hidden="true" />
                  </span>
                  <span className="font-display text-sm font-bold tabular-nums tracking-[0.12em] text-brand/40">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="self-end font-display text-[1.3rem] font-bold uppercase leading-[1.05] tracking-[0.02em] text-brand-ink sm:mt-5 sm:self-start sm:border-b sm:border-border sm:pb-3 sm:text-[1.4rem] xl:text-[1.5rem]">
                  {value.title}
                </h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted-foreground sm:mt-3">
                  {value.text}
                </p>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
