/**
 * The homepage's section system, reusable on every page: a full-bleed hero,
 * a white capability band, a dark diagonal panel strip, a stats band and the
 * partner band. Each page composes these and customizes the content.
 */
import { Link } from "@tanstack/react-router";
import {
  ChevronsUp,
  Clock3,
  Cog,
  FerrisWheel,
  Gauge,
  AlarmClock,
  Globe,
  Mountain,
  Target,
  type LucideIcon,
} from "lucide-react";
import { ArrowRight, ArrowUpRight, Phone, Plus } from "@/components/site/icons";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { creditLine } from "@/data/credits";
import type { PanelDetails } from "@/data/panels";
import { SERVICE_REQUEST_URL, type SitePath } from "@/data/site";
import { cn } from "@/lib/utils";
import { FaqAccordion } from "./Enterprise";
import { ButtonLink, HeroBreadcrumbs, Reveal } from "./Shared";
import { altFor, srcSetFor } from "@/data/image-catalog";
import { SiteImg, useShownImage } from "@/components/site/images/context";

/* -------------------------------------------------------- Photo credit -- */

/** Attribution for third-party photos (renders nothing for RAS's own photos). */
export function PhotoCredit({ src, className }: { src: string; className?: string | undefined }) {
  // Credits the photo actually shown (it may have been swapped in /admin › Images).
  const shown = useShownImage(src);
  const line = shown ? creditLine(shown) : undefined;
  if (!line) return null;
  return (
    <span
      className={cn(
        "pointer-events-none absolute z-10 rounded-sm bg-black/45 px-1.5 py-0.5 text-[0.86rem] leading-none text-white/85 backdrop-blur-sm",
        className ?? "right-2 top-2",
      )}
    >
      {line}
    </span>
  );
}

/* ------------------------------------------------------------- Heading -- */

/** Eyebrow + display title with a bordered lead beside it (the homepage pattern). */
export function BandHeading({
  eyebrow,
  title,
  lead,
  dark = false,
  id,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode | undefined;
  dark?: boolean | undefined;
  id?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <Reveal
      className={cn(
        "grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center lg:gap-12 xl:grid-cols-[minmax(0,auto)_minmax(0,1fr)] xl:gap-14",
        className,
      )}
    >
      <div className="max-w-3xl">
        <p className="eyebrow tracking-[0.24em]">{eyebrow}</p>
        <h2
          id={id}
          className={cn(
            "display-title mt-2 text-[2.6rem] sm:text-[3.3rem]",
            dark ? "text-on-dark" : "text-brand-ink",
          )}
        >
          {title}
        </h2>
      </div>
      {lead ? (
        <div
          className={cn(
            "max-w-lg border-l-2 pl-6 text-[1.15rem] leading-relaxed sm:text-[1.2rem] lg:justify-self-end",
            dark ? "border-mist/50 text-on-dark-muted" : "border-brand/50 text-muted-foreground",
          )}
        >
          {lead}
        </div>
      ) : null}
    </Reveal>
  );
}

/* ---------------------------------------------------------------- Hero -- */

export type HeroCrumb = { label: string; to?: SitePath };

export function LandingHero({
  kicker,
  title,
  text,
  actions,
  image,
  imageAlt,
  imagePosition = "center",
  crumbs,
  icon,
  titleClassName,
  subtitle,
  compact = false,
  children,
}: {
  /** One or two short uppercase lines above the title, e.g. ["Complex challenges.", "Real solutions."] */
  kicker: [string, string] | [string];
  title: ReactNode;
  text: ReactNode;
  actions?: ReactNode;
  /** Background photo. Leave out for a plain branded band (legal pages). */
  image?: string | undefined;
  /** Defaults to the photo's description in the image catalog. */
  imageAlt?: string | undefined;
  imagePosition?: string;
  crumbs?: HeroCrumb[];
  /** Division icon (light variant). */
  icon?: string;
  titleClassName?: string;
  /**
   * A descriptive second line inside the H1 (e.g. the services a division
   * covers), so the page's main heading says what it offers in search terms.
   */
  subtitle?: string | undefined;
  /** A shorter, calmer hero (detail pages): less height, tighter rhythm. */
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      className={cn(
        "surface-dark relative isolate flex items-center overflow-hidden bg-navy-deep",
        compact
          ? "min-h-[420px] py-10 sm:min-h-[460px] sm:py-12 lg:min-h-[500px]"
          : "min-h-[480px] py-12 sm:min-h-[540px] sm:py-16 lg:min-h-[580px] 2xl:min-h-[620px]",
      )}
    >
      {image ? (
        <>
          <div className="absolute inset-0 -z-20 overflow-hidden">
            <SiteImg
              src={image}
              srcSet={srcSetFor(image)}
              sizes="100vw"
              alt={imageAlt || altFor(image)}
              className="size-full object-cover animate-in fade-in zoom-in-[1.03] duration-1000"
              style={{ objectPosition: imagePosition }}
              fetchPriority="high"
            />
            <PhotoCredit src={image} className="bottom-2 right-2" />
          </div>
          <div className="hero-overlay absolute inset-0 -z-10" aria-hidden="true" />
          <div className="absolute inset-0 -z-10 bg-navy-deep/45 md:hidden" aria-hidden="true" />
        </>
      ) : (
        // No photo: the navy band with a faint drafting grid fading out to the left.
        <div
          className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_85%_20%,color-mix(in_oklab,var(--brand)_45%,transparent),transparent_60%)]"
          aria-hidden="true"
        >
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_left,black,transparent_75%)]" />
        </div>
      )}
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,color-mix(in_oklab,var(--navy-deep)_55%,transparent),transparent_35%)]"
        aria-hidden="true"
      />

      <div className="site-container relative">
        <div className="max-w-[44rem] xl:max-w-[46rem]">
          {crumbs ? (
            <HeroBreadcrumbs
              crumbs={crumbs}
              className={cn("animate-in fade-in duration-700", compact ? "mb-4" : "mb-5")}
            />
          ) : null}

          <div className="flex items-center gap-5 animate-in fade-in slide-in-from-bottom-3 duration-700">
            {icon ? (
              <>
                <img src={icon} alt="" width={36} height={50} className="h-12 w-auto sm:h-14" />
                <span className="h-12 w-px bg-on-dark/25" aria-hidden="true" />
              </>
            ) : null}
            <p className="font-display text-base font-medium uppercase leading-snug tracking-[0.26em] text-on-dark sm:text-lg">
              {kicker[0]}
              {kicker[1] ? (
                <>
                  <br />
                  <span className="text-mist">{kicker[1]}</span>
                </>
              ) : null}
            </p>
          </div>
          <h1
            className={cn(
              "display-title mt-4 text-[3.25rem] text-on-dark animate-in fade-in slide-in-from-bottom-4 delay-150 duration-700 fill-mode-both sm:text-[4.1rem] lg:text-[5.05rem]",
              titleClassName,
            )}
          >
            {subtitle ? (
              <>
                <span className="block">{title}</span>
                <span className="mt-3 block font-display text-[1.05rem] font-semibold uppercase leading-snug tracking-[0.12em] text-mist sm:text-[1.3rem] lg:text-[1.45rem]">
                  {subtitle}
                </span>
              </>
            ) : (
              title
            )}
          </h1>
          <div
            className={cn(
              "h-1 w-14 bg-mist animate-in fade-in delay-300 duration-700 fill-mode-both",
              compact ? "mt-5" : "mt-7",
            )}
            aria-hidden="true"
          />
          <div
            className={cn(
              "max-w-xl leading-relaxed text-on-dark animate-in fade-in slide-in-from-bottom-3 delay-300 duration-700 fill-mode-both",
              compact ? "mt-5 text-[1.05rem] sm:text-[1.1rem]" : "mt-7 text-lg sm:text-[1.15rem]",
            )}
          >
            {text}
          </div>
          {actions ? (
            <div
              className={cn(
                "hero-cta flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-3 delay-500 duration-700 fill-mode-both sm:flex-row sm:flex-wrap sm:gap-4",
                compact ? "mt-7" : "mt-9",
              )}
            >
              {actions}
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- Pillar band -- */

export type PillarItem = {
  key: string;
  title: string;
  lines?: [string, string] | undefined;
  text?: ReactNode | undefined;
  /** Small line under the text, e.g. "6 capabilities". */
  meta?: string | undefined;
  icon: ReactNode;
  to?: SitePath | undefined;
  /** In-page anchor ("#id") or external URL. */
  href?: string | undefined;
  cta?: string | undefined;
  ariaLabel?: string | undefined;
  /** "emergency" renders the cell in safety red (24/7 emergency service). */
  tone?: "emergency" | undefined;
};

/** Icons whose outer shape would hide their inner detail if filled. */
const unfilled = new Set<LucideIcon>([FerrisWheel, Globe, Target, Clock3, Gauge, AlarmClock]);

/** Line icon in the landing-page pillar style (brand stroke, mist fill). */
export function BandIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <Icon
      className={cn("text-brand", className)}
      strokeWidth={1.6}
      fill={unfilled.has(Icon) ? "none" : "var(--mist-soft)"}
      aria-hidden="true"
    />
  );
}

/** Accent node used in place of an icon for process steps (no numbers, by design). */
export function StepBadge() {
  return (
    <span className="grid size-14 place-items-center rounded-full border-2 border-brand/25 bg-mist-soft">
      <span className="size-3.5 rounded-full bg-brand" />
    </span>
  );
}

/** Column classes per item count, plus the class that undoes the mobile odd-cell span. */
const gridFor = (count: number): { grid: string; reset: string } => {
  if (count === 6 || count === 12) return { grid: "sm:grid-cols-3 xl:grid-cols-6", reset: "" };
  if (count === 9) return { grid: "sm:grid-cols-3", reset: "sm:col-span-1" };
  if (count === 8 || count === 4) return { grid: "lg:grid-cols-4", reset: "" };
  if (count === 5) return { grid: "lg:grid-cols-5", reset: "lg:col-span-1" };
  if (count === 3) return { grid: "sm:grid-cols-3", reset: "sm:col-span-1" };
  return { grid: "", reset: "" };
};

/**
 * The homepage's "Six divisions" band: a heading row, then evenly divided
 * icon cells with a title, two short lines and an Explore cue.
 */
export function PillarBand({
  id,
  eyebrow,
  title,
  lead,
  items,
  footer,
  className,
  cellClassName,
  variant = "cells",
}: {
  id?: string | undefined;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode | undefined;
  items: PillarItem[];
  footer?: ReactNode;
  className?: string | undefined;
  cellClassName?: string;
  /** "cells": divided icon cells (default). "cards": lifted link cards. "steps": a timeline of stages. */
  variant?: "cells" | "cards" | "steps";
}) {
  const headingId = id ? `${id}-title` : undefined;
  if (variant !== "cells") {
    return (
      <section
        id={id}
        aria-labelledby={headingId}
        className={cn("scroll-mt-28 bg-background", className)}
      >
        <div className="site-container py-11 sm:py-12 lg:py-16">
          <BandHeading eyebrow={eyebrow} title={title} lead={lead} id={headingId} />
          {variant === "steps" ? <StepList items={items} /> : <CardGrid items={items} />}
          {footer ? <div className="mt-10">{footer}</div> : null}
        </div>
      </section>
    );
  }
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("scroll-mt-28 bg-background", className)}
    >
      <div className="site-container py-11 sm:py-12 lg:py-16">
        <BandHeading eyebrow={eyebrow} title={title} lead={lead} id={headingId} />

        <ul
          className={cn(
            "mt-8 grid grid-cols-2 gap-px overflow-hidden bg-border lg:mt-10",
            items.length === 1 && "grid-cols-1",
            gridFor(items.length).grid,
          )}
        >
          {items.map((item, index) => {
            const odd = items.length % 2 === 1 && index === items.length - 1;
            const emergency = item.tone === "emergency";
            const body = (
              <>
                <span
                  className={cn(
                    "absolute inset-x-6 top-0 h-0.5 origin-center transition-transform duration-300",
                    emergency
                      ? "inset-x-0 h-1 scale-x-100 bg-safety-red"
                      : "scale-x-0 bg-brand group-hover:scale-x-100",
                  )}
                  aria-hidden="true"
                />
                <span className="grid h-14 place-items-center transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
                  {item.icon}
                </span>
                <h3
                  className={cn(
                    "mt-5 font-display text-[1.6rem] font-bold uppercase leading-[1.04] transition-colors sm:text-[1.8rem]",
                    emergency
                      ? "text-safety-red group-hover:text-safety-red-hover"
                      : "text-brand-ink group-hover:text-brand",
                  )}
                >
                  {item.title}
                </h3>
                {item.lines ? (
                  <p className="mt-2.5 text-[1.04rem] leading-snug text-muted-foreground">
                    <span className="block">{item.lines[0]}</span>
                    <span className="block">{item.lines[1]}</span>
                  </p>
                ) : null}
                {item.text ? (
                  <div className="mt-2.5 text-[1.04rem] leading-snug text-muted-foreground">
                    {item.text}
                  </div>
                ) : null}
                {item.meta ? (
                  <p className="mt-3 font-display text-[0.86rem] font-semibold uppercase tracking-[0.18em] text-brand/70">
                    {item.meta}
                  </p>
                ) : null}
                {item.to || item.href ? (
                  emergency ? (
                    <span className="mt-auto pt-6">
                      <span className="inline-flex items-center gap-2 rounded-sm bg-safety-red px-4 py-2 font-display text-[0.92rem] font-semibold uppercase tracking-[0.16em] text-white shadow-[0_8px_20px_-10px_var(--safety-red)] transition-colors group-hover:bg-safety-red-hover">
                        <Phone className="size-3.5" aria-hidden="true" />
                        {item.cta ?? "Call now"}
                      </span>
                    </span>
                  ) : (
                    <span className="mt-auto inline-flex items-center gap-2 pt-6 font-display text-[0.92rem] font-semibold uppercase tracking-[0.16em] text-brand-ink">
                      <span className="text-lg leading-none transition-transform duration-300 group-hover:rotate-90">
                        +
                      </span>
                      <span className="transition-colors group-hover:text-brand">
                        {item.cta ?? "Explore"}
                      </span>
                    </span>
                  )
                ) : null}
              </>
            );
            const cellClass = cn(
              "group relative flex h-full flex-col items-center bg-white px-3 pb-6 pt-6 text-center transition-colors duration-300 hover:bg-tint focus-visible:bg-tint sm:px-4 sm:pb-7 sm:pt-8",
              cellClassName,
              emergency && "bg-[#fdf2f4] hover:bg-[#fbe6ea] focus-visible:bg-[#fbe6ea]",
            );
            return (
              <Reveal
                as="li"
                key={item.key}
                delay={index * 70}
                className={cn(
                  "bg-background",
                  odd && "col-span-2",
                  odd && gridFor(items.length).reset,
                )}
              >
                {item.to ? (
                  <Link to={item.to} className={cellClass} aria-label={item.ariaLabel}>
                    {body}
                  </Link>
                ) : item.href ? (
                  <a
                    href={item.href}
                    className={cellClass}
                    aria-label={item.ariaLabel}
                    {...(item.href.startsWith("http")
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                  >
                    {body}
                  </a>
                ) : (
                  <div className={cn(cellClass, "hover:bg-tint")}>{body}</div>
                )}
              </Reveal>
            );
          })}
        </ul>
        {footer ? <div className="mt-10">{footer}</div> : null}
      </div>
    </section>
  );
}

const cardCols: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-2 lg:grid-cols-5",
  6: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6",
};

/** PillarBand "cards": each item a lifted white card that links onward. */
function CardGrid({ items }: { items: PillarItem[] }) {
  return (
    <ul
      className={cn(
        "mt-8 grid gap-3 sm:gap-4 lg:mt-10",
        cardCols[items.length] ?? "sm:grid-cols-2",
      )}
    >
      {items.map((item, index) => {
        const body = (
          <>
            <span
              className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 rounded-t-lg bg-brand transition-transform duration-300 group-hover:scale-x-100"
              aria-hidden="true"
            />
            <span className="grid size-14 place-items-center rounded-lg bg-tint transition-colors duration-300 group-hover:bg-mist-soft [&>svg]:size-9">
              {item.icon}
            </span>
            <h3 className="mt-5 font-display text-[1.55rem] font-bold uppercase leading-[1.05] text-brand-ink transition-colors group-hover:text-brand">
              {item.title}
            </h3>
            {item.lines ? (
              <p className="mt-2 text-[1rem] leading-snug text-muted-foreground">
                {item.lines[0]} {item.lines[1]}
              </p>
            ) : null}
            {item.text ? (
              <div className="mt-2 text-[1rem] leading-snug text-muted-foreground">{item.text}</div>
            ) : null}
            {item.meta ? (
              <span className="mt-4 inline-flex w-fit items-center rounded-full bg-mist-soft px-2.5 py-1 font-display text-[0.82rem] font-semibold uppercase tracking-[0.16em] text-brand">
                {item.meta}
              </span>
            ) : null}
            {item.to || item.href ? <span className="min-h-5 flex-1" aria-hidden="true" /> : null}
            {item.to || item.href ? (
              <span className="flex items-center justify-between gap-3 border-t border-border pt-4 font-display text-[0.88rem] font-semibold uppercase tracking-[0.16em] text-brand-ink transition-colors group-hover:text-brand">
                {item.cta ?? "Explore"}
                <span className="grid size-8 place-items-center rounded-full border border-border text-brand transition-all duration-300 group-hover:translate-x-0.5 group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </span>
            ) : null}
          </>
        );
        const className =
          "group relative flex h-full flex-col rounded-lg border border-border bg-white p-6 text-left shadow-[0_1px_2px_rgb(15_25_55/0.04)] transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-[0_22px_44px_-26px_rgb(15_25_55/0.5)]";
        return (
          <Reveal as="li" key={item.key} delay={index * 60} className="h-full">
            {item.to ? (
              <Link to={item.to} className={className} aria-label={item.ariaLabel}>
                {body}
              </Link>
            ) : item.href ? (
              <a href={item.href} className={className} aria-label={item.ariaLabel}>
                {body}
              </a>
            ) : (
              <div className={className}>{body}</div>
            )}
          </Reveal>
        );
      })}
    </ul>
  );
}

/** PillarBand "steps": a timeline of stages joined by a line on desktop. */
function StepList({ items }: { items: PillarItem[] }) {
  return (
    <ol
      className={cn(
        "relative mt-8 grid gap-6 sm:grid-cols-2 sm:gap-8 lg:mt-12",
        items.length === 4 && "lg:grid-cols-4",
        items.length === 3 && "lg:grid-cols-3",
      )}
    >
      {/* Joins the step badges: from the first badge's centre to the last one's. */}
      <span
        className={cn(
          "absolute left-7 top-7 hidden h-px bg-[linear-gradient(90deg,var(--brand),color-mix(in_oklab,var(--brand)_35%,transparent))] lg:block",
          items.length === 4 && "right-[calc(25%-3.25rem)]",
          items.length === 3 && "right-[calc(33.333%-3.083rem)]",
          items.length !== 3 && items.length !== 4 && "right-7",
        )}
        aria-hidden="true"
      />
      {items.map((item, index) => (
        <Reveal as="li" key={item.key} delay={index * 90} className="relative flex gap-4 lg:block">
          <span className="relative z-10 grid size-14 shrink-0 place-items-center rounded-full bg-brand shadow-[0_12px_24px_-12px_rgb(51_74_118/0.9)] ring-8 ring-white">
            <span className="size-3.5 rounded-full bg-white" />
          </span>
          <span className="block min-w-0 lg:mt-6">
            <h3 className="font-display text-[1.55rem] font-bold uppercase leading-[1.05] text-brand-ink">
              {item.title}
            </h3>
            {item.text ? (
              <span className="mt-2 block text-[1.04rem] leading-relaxed text-muted-foreground">
                {item.text}
              </span>
            ) : null}
          </span>
        </Reveal>
      ))}
    </ol>
  );
}

/* --------------------------------------------------------- Panel strip -- */

export type Panel = {
  key: string;
  title: string;
  tagline: string;
  description?: string | undefined;
  /** The card's main photo, highly relevant to the card. */
  image: string;
  imageAlt?: string | undefined;
  /** A second, equally relevant photo: the card shows both, split on the brand diagonal. */
  secondImage?: string | undefined;
  secondImageAlt?: string | undefined;
  to?: SitePath | undefined;
  /** A division's service-line page, e.g. { division: "sustainables", service: "…" }. */
  service?: { division: string; service: string } | undefined;
  /** In-page anchor on the `to` page, e.g. "water-wastewater-reuse". */
  hash?: string | undefined;
  href?: string | undefined;
  /** Label beside the index number, e.g. "Market" or "Project". */
  tag?: string | undefined;
  /** Large figure shown in the bar, e.g. { value: "13+", label: "Years of support" }. */
  metric?: { value: string; label: string } | undefined;
  cta?: string | undefined;
  /** "At a glance" details shown when the card is opened (desktop). */
  details?: PanelDetails | undefined;
};

/**
 * A card's photos. With a second photo the two share the card, divided by a
 * white seam on the brand diagonal (rising left to right): stacked top and
 * bottom in the tall desktop cards (`split="rows"`), side by side in the wide
 * phone and tablet bands (`split="columns"`). Each photo sits in its own box,
 * so it is cropped around its own centre rather than cut from one big image.
 */
function PanelPhotos({
  panel,
  split,
  sizes,
  photoClassName,
  decorative = false,
}: {
  panel: Panel;
  split: "rows" | "columns";
  sizes: string;
  photoClassName: string;
  /** Inside a control already named by the card title: hide the photos from assistive tech. */
  decorative?: boolean;
}) {
  const photo = (src: string, alt: string | undefined, half?: "a" | "b") => {
    const sizesFor = half && split === "columns" ? sizes.replace(/100vw/g, "60vw") : sizes;
    return (
      <SiteImg
        src={src}
        srcSet={srcSetFor(src)}
        sizes={sizesFor}
        alt={decorative ? "" : (alt ?? altFor(src))}
        loading="lazy"
        decoding="async"
        className={cn(photoClassName, "absolute inset-0 size-full object-cover")}
      />
    );
  };
  if (!panel.secondImage) return photo(panel.image, panel.imageAlt);
  return (
    <span className="photo-split absolute inset-0 block" data-split={split}>
      <span className="photo-split-a absolute block overflow-hidden">
        {photo(panel.image, panel.imageAlt, "a")}
      </span>
      <span className="photo-split-b absolute block overflow-hidden">
        {photo(panel.secondImage, panel.secondImageAlt, "b")}
      </span>
      <svg
        className="pointer-events-none absolute inset-0 size-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {split === "rows" ? (
          <line x1="0" y1="62" x2="100" y2="38" className="photo-split-seam" />
        ) : (
          <line x1="60" y1="0" x2="44" y2="100" className="photo-split-seam" />
        )}
      </svg>
    </span>
  );
}

/** The card's destination: a site page, a division service-line page or an outside link. */
function PanelAnchor({
  panel,
  className,
  ariaLabel,
  children,
}: {
  panel: Panel;
  className: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const label = ariaLabel ? { "aria-label": ariaLabel } : {};
  if (panel.service)
    return (
      <Link
        to="/divisions/$division/$service"
        params={panel.service}
        className={className}
        {...label}
      >
        {children}
      </Link>
    );
  if (panel.to)
    return (
      <Link
        to={panel.to}
        {...(panel.hash ? { hash: panel.hash } : {})}
        className={className}
        {...label}
      >
        {children}
      </Link>
    );
  if (panel.href)
    return (
      <a
        href={panel.href}
        className={className}
        {...label}
        {...(panel.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {children}
      </a>
    );
  return null;
}

const panelLinked = (panel: Panel) => Boolean(panel.service || panel.to || panel.href);

/**
 * A row of photo cards. Phones: one column; tablets: two. On desktop the row
 * is cut on a shared diagonal and hovering (or focusing) a card opens it to
 * about half the row: a light "at a glance" card rises over the photo with a
 * clear button into the detail page, while the other cards narrow beside it.
 *
 * Each state (resting, narrowed, open) has its own layer laid out at that
 * state's final width, so text never reflows while the cards animate — the
 * outgoing layer fades away and the incoming one fades in once there is room.
 */
export function PanelStrip({
  id,
  eyebrow,
  title,
  lead,
  panels,
  action,
  background = "/images/field/plant-panorama.jpg",
  label,
  tone = "dark",
  footer,
  accent,
}: {
  id?: string | undefined;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode | undefined;
  panels: Panel[];
  action?: { label: string; to?: SitePath; href?: string };
  background?: string;
  label?: string;
  /** "light" sets the same dark cards on a light band (to alternate sections). */
  tone?: "dark" | "light";
  /** Rendered under the cards, e.g. an index of related links. */
  footer?: ReactNode;
  /** The RAS droplet set softly into the band's lower-right corner. */
  accent?: boolean;
}) {
  const headingId = id ? `${id}-title` : undefined;
  const light = tone === "light";

  const [active, setActive] = useState<number | null>(null);
  const stripRef = useRef<HTMLUListElement>(null);
  const enterTimer = useRef<number | undefined>(undefined);

  // Desktop: every resting card's title bar matches the tallest one in the
  // row, so headlines line up and nothing has to be cut short.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        strip.style.removeProperty("--rest-bar");
        if (!desktop.matches) return;
        const bars = strip.querySelectorAll<HTMLElement>(".market-layer-rest > .market-bar");
        const tallest = Math.max(0, ...Array.from(bars, (bar) => bar.offsetHeight));
        if (tallest) strip.style.setProperty("--rest-bar", `${Math.ceil(tallest)}px`);
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    desktop.addEventListener("change", measure);
    void document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      desktop.removeEventListener("change", measure);
    };
  }, [panels]);
  const leaveTimer = useRef<number | undefined>(undefined);
  const canExpand = () =>
    typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  const onEnter = (index: number, pointerType: string) => {
    if (pointerType !== "mouse" || !canExpand()) return;
    window.clearTimeout(leaveTimer.current);
    window.clearTimeout(enterTimer.current);
    if (index === active) return;
    enterTimer.current = window.setTimeout(() => setActive(index), active === null ? 90 : 170);
  };
  const onLeaveCard = () => window.clearTimeout(enterTimer.current);
  const onLeaveStrip = () => {
    window.clearTimeout(enterTimer.current);
    leaveTimer.current = window.setTimeout(() => setActive(null), 220);
  };
  useEffect(
    () => () => {
      window.clearTimeout(enterTimer.current);
      window.clearTimeout(leaveTimer.current);
    },
    [],
  );

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        "relative isolate scroll-mt-28 overflow-hidden",
        // Dark bands turn into a light mist band below lg (see .panel-band-mist).
        light ? "border-y border-border bg-white" : "surface-dark panel-band-mist bg-navy-deep",
      )}
    >
      {light ? null : (
        <>
          <SiteImg
            src={background}
            srcSet={srcSetFor(background)}
            sizes="100vw"
            alt={altFor(background)}
            className="absolute inset-x-0 bottom-0 -z-20 h-full w-full object-cover object-bottom opacity-35 max-lg:hidden"
            loading="lazy"
          />
          <div
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--navy-deep)_0%,color-mix(in_oklab,var(--navy-deep)_80%,transparent)_45%,color-mix(in_oklab,var(--navy)_70%,transparent)_100%)] max-lg:hidden"
            aria-hidden="true"
          />
          <div className="panel-band-texture absolute inset-0 -z-10 lg:hidden" aria-hidden="true" />
        </>
      )}

      {accent ? (
        <DropletAccent
          shadow={false}
          className="pointer-events-none absolute bottom-5 right-[max(1rem,calc((100%-86rem)/2))] -z-10 w-20 select-none mix-blend-multiply sm:bottom-4 sm:w-24 lg:w-28"
        />
      ) : null}
      <div
        className={cn(
          "site-container py-11 sm:py-12 lg:py-16",
          // Phones: room under the full-width button for the droplet.
          accent && action && "max-sm:pb-28",
        )}
      >
        <Reveal className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end lg:gap-12 xl:grid-cols-[minmax(0,auto)_minmax(0,1fr)] xl:gap-16">
          <div className="max-w-3xl">
            <p className="eyebrow tracking-[0.24em]">{eyebrow}</p>
            <h2
              id={headingId}
              className={cn(
                "display-title mt-2 text-[2.6rem] sm:text-[3.3rem]",
                light ? "text-brand-ink" : "text-on-dark max-lg:text-brand-ink",
              )}
            >
              {title}
            </h2>
          </div>
          {lead ? (
            <div
              className={cn(
                "max-w-xl text-[1.05rem] leading-snug lg:justify-self-end lg:border-l lg:py-1 lg:pl-8",
                light
                  ? "text-muted-foreground lg:border-border"
                  : "text-on-dark-muted max-lg:text-muted-foreground lg:border-on-dark/25",
              )}
            >
              {lead}
            </div>
          ) : null}
        </Reveal>

        <Reveal delay={120} className="mt-8 lg:mt-10">
          <PanelStack
            panels={panels}
            label={label ?? (typeof title === "string" ? title : eyebrow)}
          />
          {/* Desktop: the diagonal hover strip. */}
          <div className="max-lg:hidden">
            <ul
              ref={stripRef}
              className={cn("market-strip", panels.length % 2 === 1 && "market-strip-odd")}
              style={{ ["--n" as string]: panels.length }}
              data-metrics={panels.some((panel) => panel.metric) ? "" : undefined}
              data-dense={panels.length >= 5 ? "" : undefined}
              aria-label={label ?? (typeof title === "string" ? title : eyebrow)}
              data-expanded={active !== null ? "" : undefined}
              onPointerLeave={onLeaveStrip}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                  setActive(null);
              }}
            >
              {panels.map((panel, index) => (
                <StripPanel
                  key={panel.key}
                  panel={panel}
                  index={index}
                  state={active === null ? "rest" : active === index ? "open" : "narrow"}
                  onPointerEnter={(pointerType) => onEnter(index, pointerType)}
                  onPointerLeave={onLeaveCard}
                  onFocus={() => {
                    if (canExpand()) setActive(index);
                  }}
                />
              ))}
            </ul>
          </div>
          {action ? (
            <div
              className={cn("mt-6 sm:mt-8 sm:flex", accent ? "sm:justify-start" : "sm:justify-end")}
            >
              <ButtonLink
                to={action.to}
                href={action.href}
                variant={light ? "dark" : "outline"}
                className={cn(
                  "w-full sm:w-auto",
                  !light &&
                    "max-lg:border-brand max-lg:bg-brand max-lg:text-white max-lg:hover:bg-primary-hover",
                )}
              >
                {action.label}
              </ButtonLink>
            </div>
          ) : null}
        </Reveal>
        {footer}
      </div>
    </section>
  );
}

/**
 * Phones & tablets: the strip becomes a stack of diagonal photo bands, all
 * visible at once — no sideways swiping and no long column of tall cards.
 * One band is open at a time (the first, to start): its photo grows and its
 * summary and call to action appear. Tapping another band opens that one,
 * the touch equivalent of hovering on desktop. Built as an accessible
 * accordion: each band is a button that controls its own region.
 */
function PanelStack({
  panels,
  label,
  light = false,
}: {
  panels: Panel[];
  label: string;
  /** Light bands with dark titles, for dark sections (contrast with the band). */
  light?: boolean;
}) {
  const [open, setOpen] = useState(0);
  const baseId = useId();
  return (
    <ul
      className="panel-stack lg:hidden"
      data-tone={light ? "light" : undefined}
      aria-label={label}
    >
      {panels.map((panel, index) => {
        const isOpen = open === index;
        const headId = `${baseId}-head-${index}`;
        const bodyId = `${baseId}-body-${index}`;
        const summary = panel.details?.summary ?? panel.description ?? panel.tagline;
        const cta = panel.cta ?? `Explore ${panel.title}`;
        const ctaClass = cn(
          "group/cta flex min-h-12 w-full items-center justify-between gap-3 rounded-sm px-5 font-display text-[0.92rem] font-semibold uppercase tracking-[0.14em] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 sm:w-auto sm:min-w-[16rem]",
          light
            ? "bg-navy-deep text-white hover:bg-brand focus-visible:ring-brand focus-visible:ring-offset-white"
            : "bg-white text-navy-deep hover:bg-mist focus-visible:ring-mist focus-visible:ring-offset-navy-deep",
        );
        const ctaInner = (
          <>
            <span className="min-w-0 truncate">{cta}</span>
            <ArrowRight
              className="size-4 shrink-0 transition-transform group-hover/cta:translate-x-1"
              aria-hidden="true"
            />
          </>
        );
        return (
          <li
            key={panel.key}
            className="panel-stack-item group/item"
            data-open={isOpen ? "" : undefined}
          >
            <h3>
              <button
                type="button"
                id={headId}
                aria-expanded={isOpen}
                aria-controls={bodyId}
                onClick={() => setOpen(isOpen ? -1 : index)}
                className={cn(
                  "panel-stack-head relative flex w-full items-center gap-3.5 overflow-hidden px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset group-data-[open]/item:items-end sm:gap-4 sm:px-6",
                  light ? "focus-visible:ring-brand" : "focus-visible:ring-mist",
                )}
              >
                <PanelPhotos
                  panel={panel}
                  split="columns"
                  sizes="100vw"
                  photoClassName="panel-stack-photo"
                  decorative
                />
                <span className="panel-stack-shade absolute inset-0" aria-hidden="true" />
                <span className="relative flex min-w-0 flex-1 items-baseline">
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block font-display text-[1.35rem] font-bold uppercase leading-[1.05] tracking-[0.01em] group-data-[open]/item:text-[1.7rem] sm:text-[1.55rem] sm:group-data-[open]/item:text-[2.05rem]",
                        light
                          ? "text-brand-ink"
                          : "text-on-dark [text-shadow:0_1px_10px_rgb(0_0_0/0.45)]",
                      )}
                    >
                      {panel.title}
                    </span>
                  </span>
                </span>
                {/* A small plus that turns into a close mark; the whole row is the button. */}
                <span
                  className={cn(
                    "relative grid size-8 shrink-0 place-items-center rounded-full border transition-[background-color,border-color,color] duration-300 motion-reduce:transition-none",
                    light
                      ? "border-brand-ink/25 bg-white/70 text-brand-ink group-hover/item:border-brand-ink/50 group-data-[open]/item:border-navy-deep group-data-[open]/item:bg-navy-deep group-data-[open]/item:text-white"
                      : "border-on-dark/45 bg-navy-deep/30 text-on-dark group-hover/item:border-on-dark/80 group-data-[open]/item:border-white group-data-[open]/item:bg-white group-data-[open]/item:text-navy-deep",
                  )}
                  aria-hidden="true"
                >
                  <Plus
                    className="size-3.5 transition-transform duration-300 group-data-[open]/item:rotate-45 motion-reduce:transition-none"
                    strokeWidth={2.5}
                  />
                </span>
              </button>
            </h3>
            <div
              id={bodyId}
              role="region"
              aria-labelledby={headId}
              inert={!isOpen}
              className="panel-stack-body"
            >
              <div className="min-h-0 overflow-hidden">
                <div className="panel-stack-pad px-4 pt-4 sm:flex sm:items-end sm:justify-between sm:gap-8 sm:px-6 sm:pt-5">
                  <div className="min-w-0 sm:max-w-xl">
                    {panel.metric ? (
                      <p className="mb-2 flex items-baseline gap-2">
                        <span
                          className={cn(
                            "font-display text-[1.6rem] font-bold leading-none",
                            light ? "text-brand" : "text-mist",
                          )}
                        >
                          {panel.metric.value}
                        </span>
                        <span
                          className={cn(
                            "font-display text-[0.86rem] font-semibold uppercase tracking-[0.16em]",
                            light ? "text-brand-ink" : "text-on-dark",
                          )}
                        >
                          {panel.metric.label}
                        </span>
                      </p>
                    ) : null}
                    <p
                      className={cn(
                        "text-[1.04rem] leading-relaxed",
                        light ? "text-brand-ink/85" : "text-on-dark",
                      )}
                    >
                      {summary}
                    </p>
                  </div>
                  <PanelAnchor panel={panel} className={cn(ctaClass, "mt-4 shrink-0 sm:mt-0")}>
                    {ctaInner}
                  </PanelAnchor>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function StripPanel({
  panel,
  index,
  state,
  onPointerEnter,
  onPointerLeave,
  onFocus,
}: {
  panel: Panel;
  index: number;
  state: "rest" | "open" | "narrow";
  onPointerEnter: (pointerType: string) => void;
  onPointerLeave: () => void;
  onFocus: () => void;
}) {
  const details = panel.details ?? (panel.description ? { summary: panel.description } : undefined);
  const linked = panelLinked(panel);
  // The resting card keeps a short cue; long labels ("Explore the Services
  // division") stay on the open card, where there is room for them.
  const cta = panel.cta && panel.cta.length <= 18 ? panel.cta : "Explore";

  const inner = (
    <>
      <span className="market-media">
        <PanelPhotos
          panel={panel}
          split="rows"
          sizes="(min-width: 1024px) 50vw, 100vw"
          photoClassName="market-photo"
        />
        <span className="market-scrim absolute inset-0" aria-hidden="true" />
      </span>

      {/* Resting card (every device). */}
      <span className="market-layer market-layer-rest">
        <span className="market-bar block">
          <span className="market-pad block">
            {panel.metric ? (
              <span className="market-metric mb-1.5 flex items-baseline gap-2 sm:mb-2 lg:flex-col lg:items-start lg:gap-1">
                <span className="font-display text-[1.6rem] font-bold leading-none text-mist sm:text-[1.9rem]">
                  {panel.metric.value}
                </span>
                <span className="market-metric-label font-display text-[0.86rem] font-semibold uppercase tracking-[0.16em] text-on-dark lg:min-h-[2.5em] lg:leading-[1.25]">
                  {panel.metric.label}
                </span>
              </span>
            ) : null}
            <span className="market-rest-title font-display text-[1.6rem] font-bold uppercase leading-[1.04] tracking-[0.01em] text-on-dark [text-shadow:0_1px_12px_rgb(0_0_0/0.35)] sm:text-[1.7rem] xl:text-[1.9rem]">
              {panel.title}
            </span>
            <span className="market-rest-tagline mb-4 mt-1.5 line-clamp-3 text-[1rem] leading-snug text-on-dark">
              {panel.tagline}
            </span>
            {linked ? (
              <span className="mt-auto flex min-h-11 items-center justify-between gap-2.5 border-t border-on-dark/20 pt-3.5 font-display text-[0.92rem] font-semibold uppercase tracking-[0.16em] text-on-dark transition-colors group-hover:text-mist">
                {cta}
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-on-dark/60 transition-[background-color,border-color,color] duration-300 group-hover:border-white group-hover:bg-white group-hover:text-navy-deep"
                  aria-hidden="true"
                >
                  <ArrowRight className="size-4" />
                </span>
              </span>
            ) : null}
          </span>
        </span>
      </span>

      {/* Desktop: narrowed beside the open card — title first, nothing cramped. */}
      <span className="market-layer market-layer-narrow" aria-hidden="true">
        <span className="market-bar block">
          <span className="market-pad block">
            <span className="block font-display text-[1.2rem] font-bold uppercase leading-[1.08] tracking-[0.02em] text-on-dark [hyphens:auto]">
              {panel.title}
            </span>
            <span className="mt-1.5 line-clamp-2 text-[0.88rem] leading-snug text-on-dark">
              {panel.tagline}
            </span>
            {linked ? (
              <span className="mt-3 flex items-center gap-2 font-display text-[0.86rem] font-semibold uppercase tracking-[0.2em] text-mist">
                View
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </span>
            ) : null}
          </span>
        </span>
      </span>

      {/* Desktop: the open card — headline, an excerpt from the page itself
          and one clear way in. Nothing else competes for attention. */}
      <span className="market-layer market-layer-open" aria-hidden="true">
        <span className="market-card surface-light block overflow-hidden rounded-md bg-white text-left shadow-[0_30px_60px_-24px_rgb(5_10_25/0.65)]">
          <span className="block p-6 xl:p-7">
            <span className="block font-display text-[2rem] font-bold uppercase leading-[1.02] tracking-[0.005em] text-brand-ink xl:text-[2.3rem]">
              {panel.title}
            </span>
            <span className="mt-3 line-clamp-3 text-[1rem] leading-relaxed text-foreground">
              {details?.summary ?? panel.tagline}
            </span>
            {linked ? (
              <span className="mt-5 flex w-full items-center justify-between gap-3 rounded-sm bg-brand px-5 py-3.5 font-display text-[0.92rem] font-semibold uppercase tracking-[0.14em] text-white shadow-[0_12px_26px_-14px_rgb(51_74_118/0.95)] transition-colors group-hover:bg-primary-hover">
                <span className="min-w-0 truncate">{panel.cta ?? `Explore ${panel.title}`}</span>
                <ArrowRight
                  className="size-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            ) : null}
          </span>
        </span>
      </span>
    </>
  );

  const linkClass =
    "group relative flex h-full flex-col bg-navy-deep outline-offset-[-6px] lg:absolute lg:inset-0 lg:block";
  const aria = `${panel.title}: ${panel.tagline}`;
  return (
    <li
      data-state={state}
      onPointerEnter={(event) => onPointerEnter(event.pointerType)}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      className="market-panel lg:h-[34rem]"
    >
      {linked ? (
        <PanelAnchor panel={panel} className={linkClass} ariaLabel={aria}>
          {inner}
        </PanelAnchor>
      ) : (
        <div className={linkClass}>{inner}</div>
      )}
    </li>
  );
}

/* -------------------------------------------------------- Partner band -- */

export type PartnerPromise = {
  icon: ReactNode;
  title: string;
  text: string;
  to?: SitePath;
  href?: string;
  /** "emergency" shows the icon on a safety-red disc. */
  tone?: "emergency";
};

export const defaultPromises: PartnerPromise[] = [
  {
    icon: <Mountain className="size-9" strokeWidth={1.6} />,
    title: "People",
    text: "A team that shows up.",
    to: "/about-us",
  },
  {
    icon: <Cog className="size-9" strokeWidth={1.6} />,
    title: "Solutions",
    text: "Results that last.",
    to: "/divisions",
  },
  {
    icon: <ChevronsUp className="size-9" strokeWidth={2} />,
    title: "A stronger tomorrow",
    text: "Built together.",
    to: "/why-choose-us",
  },
];

/**
 * The closing call to action: the pitch on the left, and on the right one
 * frosted action panel — every way to reach RAS as an equal, tappable row.
 */
export function PartnerBand({
  eyebrow = "More than a contractor.",
  title = "A long-term partner.",
  text = (
    <>
      Challenging environments. High expectations. Critical outcomes.
      <br />
      That’s where we deliver.
    </>
  ),
  primary = { label: "Start a conversation", to: "/contact" as SitePath },
  promises = defaultPromises,
  panelLabel,
  image = "/images/field/plant-panorama.jpg",
}: {
  eyebrow?: string;
  title?: ReactNode;
  text?: ReactNode | undefined;
  primary?: { label: string; to?: SitePath; hash?: string; href?: string };
  promises?: PartnerPromise[];
  /** Small heading over the action panel, e.g. "Three ways to reach us". */
  panelLabel?: string;
  image?: string;
}) {
  // The panel already offers these, so the buttons on the left don't repeat them.
  const panelHasRequest = promises.some((item) => item.href === SERVICE_REQUEST_URL);
  const panelHasEmergency = promises.some((item) => item.tone === "emergency");
  return (
    <section
      aria-labelledby="partner-title"
      className="surface-dark relative isolate overflow-hidden bg-navy-deep"
    >
      <SiteImg
        src={image}
        srcSet={srcSetFor(image)}
        sizes="100vw"
        alt={altFor(image)}
        className="absolute inset-0 -z-30 size-full object-cover object-[center_70%]"
        loading="lazy"
      />
      {/* Navy wash: solid behind the copy, opening up toward the panel. */}
      <div
        className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--navy-deep)_90%,transparent)_0%,color-mix(in_oklab,var(--navy-deep)_82%,transparent)_55%,color-mix(in_oklab,var(--navy-deep)_94%,transparent)_100%)] lg:bg-[linear-gradient(90deg,color-mix(in_oklab,var(--navy-deep)_95%,transparent)_0%,color-mix(in_oklab,var(--navy-deep)_80%,transparent)_48%,color-mix(in_oklab,var(--navy)_55%,transparent)_100%)]"
        aria-hidden="true"
      />
      {/* Blueprint grid, fading out from the upper left. */}
      <div
        className="absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(var(--mist)_1px,transparent_1px),linear-gradient(90deg,var(--mist)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_18%_30%,black,transparent_70%)]"
        aria-hidden="true"
      />
      {/* Hairline brand rules along both edges. */}
      <div
        className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--mist)_60%,transparent)_28%,transparent_80%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent_20%,color-mix(in_oklab,var(--mist)_30%,transparent)_75%,transparent)]"
        aria-hidden="true"
      />

      <div className="site-container grid gap-8 py-12 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-16 xl:gap-16 xl:py-[4.5rem]">
        <Reveal className="lg:col-span-6 xl:col-span-6">
          <p className="eyebrow flex items-center gap-3 tracking-[0.24em]">
            {/* A right angle: the mark the company is named for. */}
            <span
              className="size-3 shrink-0 border-b-2 border-l-2 border-mist"
              aria-hidden="true"
            />
            {eyebrow}
          </p>
          <h2
            id="partner-title"
            className="display-title mt-3 text-balance text-[2.35rem] leading-[0.98] text-on-dark sm:text-[3.3rem] lg:text-[3.6rem] xl:text-[4rem]"
          >
            {title}
          </h2>
          <div className="mt-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-[3px] w-12 bg-mist" />
            <span className="h-px w-24 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--mist)_55%,transparent),transparent)]" />
          </div>
          <div className="mt-5 max-w-[34rem] text-pretty text-[1.04rem] leading-relaxed text-on-dark/90 sm:text-[1.1rem]">
            {text}
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <ButtonLink to={primary.to} hash={primary.hash} href={primary.href}>
              {primary.label}
            </ButtonLink>
            {panelHasRequest ? null : (
              <ButtonLink
                href={SERVICE_REQUEST_URL}
                variant="outline"
                icon="external"
                className="border-on-dark/40 backdrop-blur-sm"
              >
                Request service
              </ButtonLink>
            )}
          </div>
        </Reveal>

        <Reveal delay={140} className="lg:col-span-6 xl:col-start-7">
          {/* Right-angle brackets frame the panel at each corner. */}
          <div className="relative p-2 sm:p-2.5">
            {(
              [
                "left-0 top-0 border-l-2 border-t-2",
                "right-0 top-0 border-r-2 border-t-2",
                "bottom-0 left-0 border-b-2 border-l-2",
                "bottom-0 right-0 border-b-2 border-r-2",
              ] as const
            ).map((corner) => (
              <span
                key={corner}
                className={cn(
                  "pointer-events-none absolute size-3.5 border-mist/80 sm:size-4",
                  corner,
                )}
                aria-hidden="true"
              />
            ))}

            <div className="overflow-hidden rounded-[6px] border border-on-dark/[0.14] bg-[linear-gradient(160deg,color-mix(in_oklab,var(--navy)_55%,transparent),color-mix(in_oklab,var(--navy-deep)_80%,transparent))] shadow-[inset_0_1px_0_rgb(255_255_255/0.09),0_40px_90px_-40px_rgb(0_0_0/0.9)] backdrop-blur-xl">
              {panelLabel ? (
                <p className="hidden items-center justify-between gap-3 border-b border-on-dark/10 px-5 py-3 font-display text-[0.8rem] font-semibold uppercase tracking-[0.22em] text-mist sm:flex sm:px-6">
                  {panelLabel}
                  <span
                    className="h-px flex-1 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--mist)_35%,transparent),transparent)]"
                    aria-hidden="true"
                  />
                </p>
              ) : null}
              <ul className="divide-y divide-on-dark/[0.09]">
                {promises.map((item) => {
                  const linked = Boolean(item.to || item.href);
                  const emergency = item.tone === "emergency";
                  const content = (
                    <>
                      {/* Accent rule that draws in on hover. */}
                      <span
                        className={cn(
                          "absolute inset-y-3 left-0 w-[3px] origin-center scale-y-0 transition-transform duration-300 group-hover:scale-y-100 group-focus-visible:scale-y-100 motion-reduce:transition-none",
                          emergency ? "bg-safety-red" : "bg-mist",
                        )}
                        aria-hidden="true"
                      />
                      <span
                        className={cn(
                          "relative grid size-11 shrink-0 place-items-center rounded-[5px] transition-[background-color,border-color,box-shadow] duration-300 sm:size-12 [&_svg]:size-[1.2rem] sm:[&_svg]:size-[1.3rem]",
                          emergency
                            ? "bg-[linear-gradient(160deg,#e0243f,var(--safety-red))] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_24px_-10px_rgb(200_16_46/0.9)] group-hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_12px_28px_-8px_rgb(200_16_46/1)]"
                            : "border border-on-dark/[0.18] bg-[linear-gradient(160deg,rgb(255_255_255/0.12),rgb(255_255_255/0.03))] text-on-dark shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] group-hover:border-mist/60 group-hover:bg-[linear-gradient(160deg,rgb(255_255_255/0.18),rgb(255_255_255/0.06))]",
                        )}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[1.02rem] font-semibold uppercase leading-tight tracking-[0.06em] text-on-dark sm:text-[1.1rem]">
                          {item.title}
                        </span>
                        <span className="mt-1 block text-[0.93rem] leading-snug text-on-dark/75 transition-colors duration-300 group-hover:text-on-dark/95 sm:text-[0.98rem]">
                          {item.text}
                        </span>
                      </span>
                      {linked ? (
                        <span
                          className="grid size-9 shrink-0 place-items-center rounded-full border border-on-dark/20 text-on-dark transition-[background-color,border-color,color,transform] duration-300 group-hover:translate-x-0.5 group-hover:border-white group-hover:bg-white group-hover:text-navy-deep group-focus-visible:border-white group-focus-visible:bg-white group-focus-visible:text-navy-deep motion-reduce:transition-none"
                          aria-hidden="true"
                        >
                          {item.href?.startsWith("http") ? (
                            <ArrowUpRight className="size-4" />
                          ) : (
                            <ArrowRight className="size-4" />
                          )}
                        </span>
                      ) : null}
                    </>
                  );
                  const rowClass =
                    "group relative flex min-h-[4.5rem] items-center gap-4 px-4 py-3.5 outline-none transition-colors duration-300 hover:bg-on-dark/[0.05] focus-visible:bg-on-dark/[0.08] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-mist sm:gap-5 sm:px-6 sm:py-4";
                  return (
                    <li key={item.title}>
                      {item.to ? (
                        <Link to={item.to} className={rowClass}>
                          {content}
                        </Link>
                      ) : item.href ? (
                        <a
                          href={item.href}
                          className={rowClass}
                          {...(item.href.startsWith("http")
                            ? { target: "_blank", rel: "noreferrer" }
                            : {})}
                        >
                          {content}
                        </a>
                      ) : (
                        <div className={cn(rowClass, "hover:bg-transparent")}>{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {panelHasEmergency ? (
                <p className="flex items-center border-t border-on-dark/10 bg-black/15 font-display text-[0.74rem] font-semibold uppercase tracking-[0.14em] text-on-dark">
                  <span className="flex min-w-0 flex-1 items-center gap-2.5 px-4 py-3 sm:px-6">
                    <span className="relative flex size-2 shrink-0" aria-hidden="true">
                      <span className="absolute inset-0 animate-ping rounded-full bg-[#5fd17a]/70 motion-reduce:animate-none" />
                      <span className="relative size-2 rounded-full bg-[#5fd17a]" />
                    </span>
                    24/7/365 emergency response & support
                  </span>
                  <span className="hidden shrink-0 self-stretch border-l border-on-dark/10 px-5 py-3 text-on-dark/75 sm:flex sm:items-center lg:hidden xl:flex">
                    Nationwide deployment
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ FAQ band -- */

export function FaqBand({
  faqs,
  title = "Frequently asked questions.",
  lead,
  aside,
  limit,
  asideClassName,
}: {
  faqs: { question: string; answer: string }[];
  title?: string;
  lead?: ReactNode | undefined;
  aside?: ReactNode;
  /** Questions shown before "Show all". */
  limit?: number;
  asideClassName?: string;
}) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-28 bg-background">
      <div className="site-container grid gap-8 py-11 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16 lg:py-16">
        <Reveal>
          <p className="eyebrow tracking-[0.24em]">Questions & answers</p>
          <h2
            id="faq-title"
            className="display-title mt-2 text-[2.6rem] text-brand-ink sm:text-[3.3rem]"
          >
            {title}
          </h2>
          {lead ? (
            <p className="mt-5 max-w-md border-l-2 border-brand/50 pl-6 text-lg leading-snug text-muted-foreground">
              {lead}
            </p>
          ) : null}
          {aside ? <div className={cn("mt-8", asideClassName)}>{aside}</div> : null}
        </Reveal>
        <Reveal delay={120}>
          <FaqAccordion faqs={faqs} limit={limit} />
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------ Explore navigator -- */

export type NavigatorItem = { to: SitePath; title: string; icon: LucideIcon; tag?: string };

/**
 * The last section on market and capability pages: every sibling page in one
 * compact grid (the current one marked), so visitors can move on without
 * scrolling back up — the same pattern as the divisions navigator.
 */
export function ExploreNavigator({
  id,
  eyebrow,
  title,
  all,
  items,
  current,
}: {
  id: string;
  eyebrow: string;
  title: string;
  all: { to: SitePath; label: string };
  items: NavigatorItem[];
  current: string;
}) {
  const many = items.length > 6;
  return (
    <section aria-labelledby={`${id}-title`} className="border-t border-border bg-white">
      <div className="site-container py-9 lg:py-11">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="eyebrow tracking-[0.24em]">{eyebrow}</p>
            <h2
              id={`${id}-title`}
              className="mt-1.5 font-display text-[1.75rem] font-semibold uppercase leading-tight text-brand-ink sm:text-[2rem]"
            >
              {title}
            </h2>
          </div>
          <Link
            to={all.to}
            className="group inline-flex min-h-11 items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-brand"
          >
            {all.label}
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
        <ul
          className={cn(
            "mt-5 grid gap-2.5",
            many ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" : "grid-cols-2 lg:grid-cols-4",
          )}
        >
          {items.map((item) => {
            const active = item.to === current;
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex h-full items-center gap-3 rounded-lg border p-3 transition-[border-color,background-color,box-shadow] duration-200 sm:p-3.5",
                    // Two to a row on phones: icon above the name, so long
                    // names ("Infrastructure") get the full tile width.
                    !many && "max-sm:flex-col max-sm:items-start max-sm:gap-2.5",
                    active
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-white hover:border-brand/40 hover:shadow-[0_12px_28px_-20px_rgb(15_25_55/0.6)]",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-md",
                      active ? "bg-white text-brand" : "bg-tint text-brand",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block font-display text-[1rem] font-semibold uppercase leading-tight tracking-[0.03em]",
                        active ? "text-white" : "text-brand-ink group-hover:text-brand",
                      )}
                    >
                      {item.title}
                    </span>
                    {active ? (
                      <span className="mt-0.5 block font-display text-[0.82rem] font-semibold uppercase tracking-[0.14em] text-mist">
                        You’re here
                      </span>
                    ) : item.tag ? (
                      <span className="mt-0.5 block font-display text-[0.82rem] font-semibold uppercase tracking-[0.14em] text-brand/75">
                        {item.tag}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/**
 * The RAS droplet as a background accent: the mark in faint logo navy and its
 * soft "shadow" ellipse a touch stronger, so the whole shape reads — fully in
 * view — without competing with the content over it.
 */
function DropletAccent({ className, shadow = true }: { className?: string; shadow?: boolean }) {
  return (
    <svg viewBox="52 -1 72.5 73" aria-hidden="true" focusable="false" className={className}>
      <g transform="translate(-1701.105 336.221)">
        {shadow ? (
          <path
            d="M105.568,68.949a24.885,24.885,0,0,1-25.049,0c-13.19.558-22.555,1.969-22.555,3.621,0,2.141,15.724,3.876,35.12,3.876S128.2,74.715,128.2,72.574c0-1.656-9.4-3.07-22.635-3.625"
            transform="translate(1696.172 -342.089)"
            fill="#b9c0d8"
            fillOpacity="0.55"
          />
        ) : null}
        <g fill="#334a76" fillOpacity="0.1">
          <path
            d="M79.718,49.789c3.058-10.4,7.511-9.112,23.643-9.112-10.836,2.894-17.424,2.709-23.643,9.112"
            transform="translate(1694.321 -339.678)"
          />
          <path
            d="M94.146,0h0l0,.006V.189h0V.006l0-.006C65.432,35.551,66.8,49.058,77.53,59.6h0c-7.693-9.56,1.844-25.618,9.564-36.864,2.984-4.348,5.7-8.175,7.037-10.232h.007v0h0v0h.007c1.337,2.058,4.053,5.885,7.037,10.232,7.72,11.246,17.258,27.3,9.564,36.864h0c10.733-10.544,12.1-24.051-16.606-59.6"
            transform="translate(1695.108 -336.221)"
          />
        </g>
      </g>
    </svg>
  );
}
