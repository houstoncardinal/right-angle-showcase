import {
  Award,
  BadgeCheck,
  CalendarDays,
  CircleDollarSign,
  Handshake,
  Mail,
  Phone,
  Repeat2,
  Scale,
  ShieldCheck,
} from "lucide-react";

import { capabilityStatement, companyInfo, pastPerformance } from "@/data/company";
import { about, communityPartners, values } from "@/data/content";
import { SERVICE_REQUEST_URL } from "@/data/site";
import {
  BandHeading,
  BandIcon,
  LandingHero,
  PanelStrip,
  PartnerBand,
  PillarBand,
  StatBand,
} from "./Landing";
import { ButtonLink, LogoWall, Reveal } from "./Shared";

const valueIcons = [Repeat2, Scale, ShieldCheck, Handshake];

export function AboutPage() {
  const poc = companyInfo.pointOfContact;
  return (
    <>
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
        imageAlt="RAS service trucks and crew on the road at sunrise"
        statement={[
          "Mission-focused.",
          "Self-performing.",
          "Accountable.",
          "Built for",
          "what’s next.",
        ]}
        actions={
          <>
            <ButtonLink to="/contact">Partner with RAS</ButtonLink>
            <ButtonLink href={SERVICE_REQUEST_URL} variant="outline" icon="external">
              Request Service
            </ButtonLink>
          </>
        }
      />

      <PillarBand
        id="values"
        eyebrow="Our values"
        title="The standard behind every project."
        lead="Four commitments every RAS team member brings to every site, every day."
        items={values.map((value, index) => ({
          key: value.title,
          title: value.title,
          text: value.text,
          icon: <BandIcon icon={valueIcons[index] ?? ShieldCheck} className="size-14" />,
        }))}
        cellClassName="px-6 lg:px-7"
      />

      {/* Who we are */}
      <section
        id="legacy"
        aria-labelledby="legacy-title"
        className="border-y border-border bg-card"
      >
        <div className="site-container grid gap-12 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
          <Reveal className="relative">
            <div
              className="absolute -inset-3 -z-10 rounded-sm bg-mist-soft sm:-inset-4"
              aria-hidden="true"
            />
            <img
              src="/images/hero-site-lead.jpg"
              alt="An RAS site lead in an RAS safety vest overlooking an active construction site"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-sm object-cover object-[70%_center] shadow-card"
            />
            <div className="surface-dark absolute -bottom-6 right-6 rounded-sm bg-brand px-6 py-5 shadow-card sm:right-8">
              <p className="font-display text-5xl font-bold leading-none text-on-dark">20+</p>
              <p className="mt-1 font-display text-sm font-semibold uppercase tracking-[0.18em] text-on-dark/85">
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
            <p className="mt-6 inline-flex items-center gap-2 rounded-sm bg-mist-soft px-4 py-2 font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand">
              <BadgeCheck className="size-4" aria-hidden="true" />
              NMSDC certified Minority Business Enterprise
            </p>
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
        }))}
        action={{ label: "View our capabilities", to: "/capabilities" }}
      />

      <StatBand
        label="RAS by the numbers"
        stats={[
          { icon: CalendarDays, value: "20+", label: "Years", caption: "Proven performance" },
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
            icon: BadgeCheck,
            value: "MBE",
            label: "Certified",
            caption: "NMSDC minority business",
          },
        ]}
      />

      {/* Leadership */}
      <section id="leadership" aria-labelledby="leadership-title" className="bg-background">
        <div className="site-container grid gap-12 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
          <Reveal className="order-2 lg:order-1">
            <p className="eyebrow tracking-[0.24em]">Our leadership</p>
            <h2
              id="leadership-title"
              className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-5xl"
            >
              {about.leader.name}
            </h2>
            <p className="mt-3 font-display text-lg font-semibold uppercase tracking-[0.2em] text-brand">
              Founder &amp; CEO · {poc.title}
            </p>
            <p className="mt-6 border-l-2 border-brand/40 pl-6 text-lg leading-relaxed text-muted-foreground">
              {about.leader.bio}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={`mailto:${poc.email}`} variant="ghost" icon="none">
                <span className="inline-flex items-center gap-2">
                  <Mail className="size-4" aria-hidden="true" /> {poc.email}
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
                alt=""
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
        <div className="site-container py-14 lg:py-20">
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
    </>
  );
}
