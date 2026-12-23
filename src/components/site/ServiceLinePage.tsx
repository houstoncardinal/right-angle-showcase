/**
 * A service-line landing page (/divisions/safety/confined-space-entry-rescue).
 *
 * Everything on it comes from the division's own data: the service line's
 * description and scope, the division's delivery approach and overview, the
 * live credentials and offices, and the sibling service lines. Nothing is
 * written here that the division page doesn't already say, so the page can
 * go deep on one service without making new claims.
 */
import { Link } from "@tanstack/react-router";

import { ArrowRight, ArrowUpRight, Phone } from "@/components/site/icons";
import { serviceLineFaqs } from "@/data/faqs";
import { serviceLineContent } from "@/data/service-line-content";
import { serviceLineMedia } from "@/data/service-line-media";
import { altFor, srcSetFor } from "@/data/image-catalog";
import { siblingsOf, type ServiceLine } from "@/data/service-lines";
import { EMERGENCY_PHONE, EMERGENCY_TEL, SERVICE_REQUEST_URL } from "@/data/site";
import { useFill } from "./credentials/context";
import { actionPromises, QuestionsAside } from "./DivisionPage";
import { FaqBand, PartnerBand, PhotoCredit } from "./Landing";
import { ButtonLink, CheckList, ContactText, HeroBreadcrumbs, Reveal, TrustBadges } from "./Shared";

const STEPS = [
  "Understand the mission",
  "Remove obstacles",
  "Execute with precision",
  "Deliver results",
];

export function ServiceLinePage({ line }: { line: ServiceLine }) {
  const { capability, division } = line;
  const { list, fill } = useFill();
  const paragraphs = list(capability.paragraphs);
  const items = list(capability.items);
  const siblings = siblingsOf(line);
  const Icon = capability.icon;
  const content = serviceLineContent(division.slug, capability.id);
  const media = serviceLineMedia(division.slug, capability.id) ?? {
    hero: capability.image,
    detail: division.images.feature,
    closing: division.images.hero,
  };
  const subtitle = items
    .filter((item) => item.length < 48)
    .slice(0, 2)
    .join(" · ");

  return (
    <div>
      <ServiceLineHero
        line={line}
        subtitle={subtitle}
        text={paragraphs[0] ?? division.heroText}
        image={media.hero}
        imagePosition={media.heroPosition}
      />

      {/* Overview and scope */}
      <section aria-labelledby="scope-title" className="bg-background">
        <div className="site-container grid gap-10 py-12 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16 lg:py-20">
          <Reveal>
            <p className="eyebrow tracking-[0.24em]">Scope &amp; approach</p>
            <h2
              id="scope-title"
              className="display-title mt-2 text-[2rem] text-brand-ink sm:text-[2.5rem]"
            >
              {capability.lines.join(" ")}
            </h2>
            {content || paragraphs.length > 1 ? (
              <div className="mt-5 space-y-4 text-[1.05rem] leading-relaxed text-muted-foreground">
                {content ? (
                  <p>
                    <ContactText text={fill(content.intro)} />
                  </p>
                ) : null}
                {paragraphs.slice(1).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            ) : null}
            {content?.sections.length ? (
              <div className="mt-7 space-y-6">
                {content.sections.map((section) => (
                  <div key={section.title} className="border-l-2 border-brand/30 pl-5">
                    <h3 className="font-display text-[1.2rem] font-bold uppercase leading-tight tracking-[0.02em] text-brand-ink">
                      {section.title}
                    </h3>
                    <p className="mt-1.5 text-[1rem] leading-relaxed text-muted-foreground">
                      <ContactText text={fill(section.text)} />
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="mt-6 rounded-lg border border-border bg-white p-5 sm:p-6">
              <p className="flex items-center gap-2.5 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand-ink">
                <Icon className="size-4 text-brand" aria-hidden="true" />
                Scope of work
              </p>
              <CheckList items={items} columns={2} className="mt-2" />
            </div>
            <p className="mt-6 text-[1rem] leading-relaxed text-muted-foreground">
              <strong className="font-semibold text-brand-ink">
                Part of the {division.title} division.
              </strong>{" "}
              <ContactText text={fill(division.overview)} />
            </p>
            <Link
              to={division.path}
              className="group mt-4 inline-flex min-h-11 items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand underline-offset-4 hover:underline"
            >
              Explore the {division.title} division
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Reveal>

          <Reveal className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
            <figure className="relative aspect-[16/10] overflow-hidden rounded-lg bg-navy lg:aspect-[4/5]">
              <img
                src={media.detail}
                srcSet={srcSetFor(media.detail)}
                sizes="(min-width: 1024px) 45vw, 100vw"
                alt={altFor(media.detail, `${capability.title} by Right Angle Solutions`)}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 size-full object-cover"
              />
              <PhotoCredit src={media.detail} className="bottom-2 right-2" />
            </figure>
          </Reveal>
        </div>
      </section>

      {/* How RAS delivers: the division's four-step approach */}
      <section aria-labelledby="approach-title" className="surface-dark bg-navy-deep">
        <div className="site-container py-12 sm:py-14 lg:py-16">
          <Reveal className="max-w-2xl">
            <p className="eyebrow tracking-[0.24em] text-mist">How we deliver</p>
            <h2
              id="approach-title"
              className="display-title mt-2 text-[2.1rem] text-on-dark sm:text-[2.5rem]"
            >
              One plan, one accountable team.
            </h2>
          </Reveal>
          <ol className="mt-8 grid gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {division.approach.map((text, index) => (
              <li key={text} className="bg-navy-deep p-5 sm:p-6">
                <span className="font-display text-sm font-bold tabular-nums text-mist">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="mt-2 font-display text-[1.15rem] font-semibold uppercase leading-tight text-on-dark">
                  {STEPS[index]}
                </p>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-on-dark-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {content?.prepare.length ? (
        <section aria-labelledby="prepare-title" className="bg-background">
          <div className="site-container grid gap-8 py-12 sm:py-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:py-16">
            <Reveal>
              <p className="eyebrow tracking-[0.24em]">Before you reach out</p>
              <h2
                id="prepare-title"
                className="display-title mt-2 text-[2rem] text-brand-ink sm:text-[2.4rem]"
              >
                What helps us scope it.
              </h2>
              <p className="mt-3 text-[1rem] leading-relaxed text-muted-foreground">
                None of this is required to get started, but the more we know, the faster we can
                plan the work, staff it correctly and give you a clear proposal.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={SERVICE_REQUEST_URL} icon="external">
                  Request this service
                </ButtonLink>
                <ButtonLink to="/contact" variant="ghost">
                  Talk to our team
                </ButtonLink>
              </div>
            </Reveal>
            <Reveal delay={60}>
              <div className="rounded-xl border border-border bg-white px-5 py-2 sm:px-6">
                <CheckList items={content.prepare} columns={2} />
              </div>
            </Reveal>
          </div>
        </section>
      ) : null}

      <TrustBadges />

      {/* Related service lines */}
      <section aria-labelledby="related-title" className="border-t border-border bg-tint">
        <div className="site-container py-12 sm:py-14">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow tracking-[0.24em]">More from {division.title}</p>
              <h2
                id="related-title"
                className="display-title mt-2 text-[2rem] text-brand-ink sm:text-[2.4rem]"
              >
                Related service lines.
              </h2>
            </div>
            <a
              href={EMERGENCY_TEL}
              className="inline-flex min-h-11 items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-safety-red"
            >
              <Phone className="size-4" aria-hidden="true" /> 24/7: {EMERGENCY_PHONE}
            </a>
          </Reveal>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {siblings.map((other) => {
              const OtherIcon = other.capability.icon;
              return (
                <li key={other.slug}>
                  <Link
                    to="/divisions/$division/$service"
                    params={{ division: other.division.slug, service: other.slug }}
                    className="group flex h-full flex-col rounded-lg border border-border bg-white p-5 outline-none transition-[border-color,box-shadow] duration-300 hover:border-brand/50 hover:shadow-[0_20px_40px_-30px_rgb(15_25_55/0.6)] focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <OtherIcon className="size-6 text-brand" aria-hidden="true" />
                    <span className="mt-3 font-display text-[1.1rem] font-semibold uppercase leading-tight text-brand-ink">
                      {other.capability.title}
                    </span>
                    <span className="mt-1.5 text-[0.9rem] leading-snug text-muted-foreground">
                      {other.capability.lines.join(" ")}
                    </span>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 font-display text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-brand">
                      Learn more
                      <ArrowUpRight
                        className="size-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <FaqBand
        faqs={serviceLineFaqs(line)}
        lead={`Answers to common questions about RAS ${capability.title.toLowerCase()}.`}
        aside={<QuestionsAside />}
        asideClassName="hidden lg:block"
      />

      <PartnerBand
        eyebrow="One accountable partner"
        title={division.cta.title}
        text={division.cta.text}
        primary={{ label: division.cta.label, to: "/contact", hash: `interest-${division.slug}` }}
        promises={actionPromises}
        panelLabel="Three ways to reach us"
        image={media.closing}
      />
    </div>
  );
}

/**
 * The service-line hero: a short, split band. Copy sits on navy at the left;
 * the photo fills the right side behind a squared, angled edge (the photo
 * runs full-bleed behind the copy on phones). About 40% shorter than a
 * division hero, so the scope of work starts above the fold.
 */
function ServiceLineHero({
  line,
  subtitle,
  text,
  image,
  imagePosition = "center",
}: {
  line: ServiceLine;
  subtitle: string;
  text: string;
  image: string;
  imagePosition?: string | undefined;
}) {
  const { capability, division } = line;
  return (
    <section className="surface-dark relative isolate overflow-hidden bg-navy-deep">
      {/* Photo: full-bleed under a scrim on phones, a squared panel on the right from lg. */}
      <div className="absolute inset-0 -z-20 lg:left-auto lg:w-[45%] lg:[clip-path:polygon(9%_0,100%_0,100%_100%,0_100%)]">
        <img
          src={image}
          srcSet={srcSetFor(image)}
          sizes="(min-width: 1024px) 45vw, 100vw"
          alt={altFor(image, `${capability.title} by Right Angle Solutions`)}
          className="size-full object-cover animate-in fade-in duration-700"
          style={{ objectPosition: imagePosition }}
          fetchPriority="high"
        />
        <PhotoCredit src={image} className="bottom-2 right-2" />
        <div
          className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--navy-deep)_88%,transparent),color-mix(in_oklab,var(--navy-deep)_62%,transparent))] lg:bg-[linear-gradient(90deg,color-mix(in_oklab,var(--navy-deep)_55%,transparent),transparent_38%)]"
          aria-hidden="true"
        />
      </div>
      {/* Drafting grid behind the copy, fading toward the photo. */}
      <div
        className="absolute inset-0 -z-10 hidden bg-[linear-gradient(to_right,rgb(255_255_255/0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.045)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_right,black,transparent_55%)] lg:block"
        aria-hidden="true"
      />
      {/* A right-angle mark where the photo panel meets the floor of the band. */}
      <span
        className="pointer-events-none absolute bottom-6 left-[calc(55%+1.5rem)] hidden size-7 border-b-2 border-l-2 border-mist/80 lg:block"
        aria-hidden="true"
      />

      <div className="site-container relative py-7 sm:py-9 lg:py-10 xl:py-12">
        <div className="max-w-[42rem] lg:max-w-[min(42rem,51%)]">
          <HeroBreadcrumbs
            crumbs={[
              { label: "Divisions", to: "/divisions" },
              { label: division.title, to: division.path },
              { label: capability.title },
            ]}
            className="animate-in fade-in duration-500"
          />

          <p className="mt-4 flex items-center gap-2.5 font-display text-[0.74rem] font-semibold uppercase leading-none tracking-[0.2em] animate-in fade-in slide-in-from-bottom-2 duration-500 sm:mt-5 sm:text-[0.8rem]">
            <img src={division.icon.light} alt="" width={16} height={22} className="h-5 w-auto" />
            <Link to={division.path} className="text-mist transition-colors hover:text-on-dark">
              {division.title} division
            </Link>
            <span className="h-3 w-px bg-on-dark/30" aria-hidden="true" />
            <span className="font-medium tracking-[0.16em] text-on-dark/60">
              {line.index} of {line.total}
            </span>
          </p>

          <h1 className="display-title mt-3 text-[clamp(1.95rem,1.2rem+2.5vw,3.1rem)] text-on-dark animate-in fade-in slide-in-from-bottom-3 delay-100 duration-600 fill-mode-both">
            <span className="block">{capability.title}</span>
            {subtitle ? (
              <span className="mt-2 block font-display text-[0.8rem] font-semibold uppercase leading-snug tracking-[0.12em] text-mist sm:text-[0.95rem]">
                {subtitle}
              </span>
            ) : null}
          </h1>

          <p className="mt-3.5 max-w-[38rem] text-[0.95rem] leading-[1.6] text-on-dark/85 animate-in fade-in delay-200 duration-600 fill-mode-both sm:text-[1.02rem]">
            {text}
          </p>

          <div className="hero-cta mt-5 grid grid-cols-2 gap-2.5 animate-in fade-in delay-300 duration-600 fill-mode-both sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <ButtonLink
              href={SERVICE_REQUEST_URL}
              icon="external"
              className="max-sm:min-h-11 max-sm:gap-2 max-sm:px-3 max-sm:text-[0.78rem]"
            >
              Request service
            </ButtonLink>
            <ButtonLink
              to="/contact"
              hash={`interest-${division.slug}`}
              variant="outline"
              className="max-sm:min-h-11 max-sm:gap-2 max-sm:px-3 max-sm:text-[0.78rem]"
            >
              Talk to our team
            </ButtonLink>
            <a
              href={EMERGENCY_TEL}
              className="hidden min-h-11 items-center gap-2 font-display text-[0.82rem] font-semibold uppercase tracking-[0.14em] text-on-dark/80 transition-colors hover:text-on-dark sm:ml-2 sm:inline-flex"
            >
              <Phone className="size-4 text-safety-red" aria-hidden="true" />
              24/7: {EMERGENCY_PHONE}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
