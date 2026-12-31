import { Link } from "@tanstack/react-router";
import { AutoLink } from "./AutoLink";
import { House, Siren } from "lucide-react";
import { ArrowRight, ArrowUpRight, Check, Phone, Star } from "@/components/site/icons";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type RefObject,
} from "react";

import {
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  REVIEW_URL,
  SERVICE_REQUEST_URL,
  type SitePath,
} from "@/data/site";
import { servicePartnerCta } from "@/data/content";
import { PHONES, formatPhone, telHref } from "@/data/contact";
import { inPlacement, type PublicCredential } from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { altFor, srcSetFor } from "@/data/image-catalog";
import { useCredentials } from "./credentials/context";
import { SiteImg, useHiddenImages } from "@/components/site/images/context";

/* ------------------------------------------------------------- Buttons -- */

export function ButtonLink({
  to,
  hash,
  href,
  children,
  variant = "primary",
  className,
  icon = "arrow",
}: {
  to?: SitePath | undefined;
  /** In-page anchor on the `to` page (without "#"). */
  hash?: string | undefined;
  href?: string | undefined;
  children: ReactNode;
  variant?: "primary" | "outline" | "light" | "dark" | "ghost";
  className?: string;
  icon?: "arrow" | "external" | "none";
}) {
  const classes = cn(
    "group inline-flex min-h-12 items-center justify-center gap-4 rounded-sm px-6 py-3 font-display text-[1.04rem] font-semibold tracking-[0.09em] uppercase transition-[background-color,border-color,color,box-shadow] duration-200",
    variant === "primary" &&
      "btn-primary bg-primary text-primary-foreground shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--primary)_70%,transparent)] hover:bg-primary-hover",
    variant === "outline" &&
      "border border-on-dark/70 bg-transparent text-on-dark hover:border-on-dark hover:bg-on-dark/10",
    variant === "light" && "bg-on-dark text-navy hover:bg-mist",
    variant === "dark" && "bg-navy text-navy-foreground hover:bg-brand",
    variant === "ghost" &&
      "border border-brand/30 bg-transparent text-brand hover:border-brand hover:bg-brand/5",
    className,
  );
  const Icon = icon === "external" ? ArrowUpRight : ArrowRight;
  const content = (
    <>
      <span>{children}</span>
      {icon !== "none" ? (
        <Icon
          className="size-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-px"
          aria-hidden="true"
        />
      ) : null}
    </>
  );

  if (href) {
    const external = href.startsWith("http");
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {content}
      </a>
    );
  }

  return (
    <Link to={to ?? "/"} {...(hash ? { hash } : {})} className={classes}>
      {content}
    </Link>
  );
}

/* ------------------------------------------------------------ Headings -- */

export function SectionHeading({
  eyebrow,
  title,
  description,
  dark = false,
  align = "left",
  className,
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  dark?: boolean;
  align?: "left" | "center";
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow ? (
        <p
          className={cn("eyebrow flex items-center gap-3", align === "center" && "justify-center")}
        >
          <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
          {eyebrow}
          {align === "center" ? (
            <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
          ) : null}
        </p>
      ) : null}
      <h2
        id={id}
        className={cn(
          "display-title mt-3 text-[2.7rem] sm:text-[3.3rem] lg:text-[3.95rem]",
          dark ? "text-on-dark" : "text-brand-ink",
        )}
      >
        {title}
      </h2>
      {description ? (
        <div
          className={cn(
            "mt-5 text-lg leading-relaxed",
            dark ? "text-on-dark-muted" : "text-muted-foreground",
            align === "center" && "mx-auto max-w-2xl",
          )}
        >
          {description}
        </div>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------- Page hero -- */

export type Crumb = { label: string; to?: SitePath };

/**
 * Hero breadcrumbs: small, quiet and on one line on every device. Home is a
 * house icon (named for screen readers); a long current page truncates
 * rather than wrapping.
 */
export function HeroBreadcrumbs({ crumbs, className }: { crumbs: Crumb[]; className?: string }) {
  const linkClass =
    "inline-flex min-h-6 items-center rounded-sm outline-none transition-colors hover:text-on-dark focus-visible:text-on-dark focus-visible:underline";
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[0.86rem] font-medium leading-none tracking-[0.02em] text-on-dark/70 sm:text-[0.88rem]">
        <li className="shrink-0">
          <Link to="/" className={linkClass}>
            <House className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Home</span>
          </Link>
        </li>
        {crumbs.map((crumb, index) => {
          const current = index === crumbs.length - 1;
          return (
            <li
              key={crumb.label}
              className={cn("flex items-center gap-1.5", current ? "min-w-0" : "shrink-0")}
            >
              <span className="text-on-dark/35" aria-hidden="true">
                /
              </span>
              {crumb.to && !current ? (
                <Link to={crumb.to} className={linkClass}>
                  {crumb.label}
                </Link>
              ) : (
                <span
                  aria-current={current ? "page" : undefined}
                  className="truncate text-on-dark/90"
                >
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Stat grid for the white hero card. */
export function HeroStats({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-border bg-border">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-card p-4">
          <dt className="sr-only">{stat.label}</dt>
          <dd>
            <span className="block font-display text-[2.1rem] font-bold leading-none text-brand-ink">
              {stat.value}
            </span>
            <span className="mt-1.5 block font-display text-[0.86rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {stat.label}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Emergency call button for the white hero card. */
export function HeroCall() {
  return (
    <a
      href={EMERGENCY_TEL}
      className="flex items-center justify-between gap-3 rounded-sm bg-safety-red px-5 py-4 text-white transition-colors hover:bg-safety-red-hover"
    >
      <span>
        <span className="block font-display text-[0.86rem] font-semibold uppercase tracking-[0.2em] text-white/85">
          24/7 Emergency
        </span>
        <span className="mt-0.5 block font-display text-xl font-bold tracking-[0.03em]">
          {EMERGENCY_PHONE}
        </span>
      </span>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-safety-red">
        <Phone className="size-4" aria-hidden="true" />
      </span>
    </a>
  );
}

/* ----------------------------------------------------------- Lists etc -- */

export function CheckList({
  items,
  columns = 1,
  dark = false,
  className,
}: {
  items: string[];
  columns?: 1 | 2 | 3;
  dark?: boolean;
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "grid gap-x-8",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {items.map((item) => (
        <li
          key={item}
          className={cn(
            "flex items-start gap-3 border-b py-3.5 text-[1.02rem] leading-snug",
            dark ? "border-on-dark/12 text-on-dark" : "border-border text-foreground",
          )}
        >
          <span
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
              dark ? "bg-mist/15 text-mist" : "bg-brand/10 text-brand",
            )}
            aria-hidden="true"
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Evenly sized logo tiles; odd counts are centred so rows stay symmetrical. */
export function LogoWall({
  logos,
  size = "md",
  className,
}: {
  logos: { name: string; image: string; href?: string; dark?: boolean }[];
  size?: "md" | "lg";
  className?: string;
}) {
  // Logos hidden in /admin › Images leave the wall (no empty tile).
  const hidden = useHiddenImages();
  return (
    <ul className={cn("flex flex-wrap justify-center gap-4 sm:gap-5", className)}>
      {logos
        .filter((logo) => !hidden(logo.image))
        .map((logo) => {
          const tile = (
            <span
              className={cn(
                "flex items-center justify-center rounded-sm border px-6 transition-[border-color,box-shadow,transform] duration-300 group-hover:-translate-y-0.5 group-hover:shadow-card",
                size === "lg" ? "h-32" : "h-28",
                logo.dark
                  ? "border-navy bg-navy group-hover:border-brand"
                  : "border-border bg-card group-hover:border-brand/40",
              )}
            >
              <SiteImg
                src={logo.image}
                alt={logo.name}
                loading="lazy"
                className={cn(
                  "w-auto max-w-full object-contain transition-[filter] duration-300",
                  size === "lg" ? "max-h-28" : "max-h-14",
                  !logo.dark && "grayscale-[35%] group-hover:grayscale-0",
                )}
              />
            </span>
          );
          return (
            <li
              key={logo.name}
              className="w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.84rem)] lg:w-[calc(25%-0.94rem)]"
            >
              {logo.href ? (
                <a
                  href={logo.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group block"
                  aria-label={`${logo.name} (opens in a new tab)`}
                >
                  {tile}
                </a>
              ) : (
                <span className="group block">{tile}</span>
              )}
            </li>
          );
        })}
    </ul>
  );
}

function BadgeLogo({ badge }: { badge: PublicCredential }) {
  return (
    <img
      src={badge.logoUrl}
      alt={badge.logoAlt || badge.name}
      title={badge.name}
      loading="lazy"
      decoding="async"
      className="h-auto max-h-10 w-auto max-w-[86%] object-contain sm:max-h-10 sm:max-w-full lg:max-h-12"
    />
  );
}

/**
 * Credential and membership logos, live from /admin › Credentials (the "Logo
 * strip" placement); renders nothing when none are placed. `band` is a slim,
 * edge-to-edge scrolling row of logos (directly under a hero); `inline` is a
 * still grid of the logos framed for use inside a section; `card` is a
 * captioned 2 × 2 block.
 */
export function TrustBadges({
  layout = "band",
  eyebrow = "Safety & compliance",
  className,
}: {
  layout?: "band" | "inline" | "card";
  /** Heading for the `card` layout; the band and inline strips show logos only. */
  eyebrow?: string;
  className?: string;
}) {
  const certifications = inPlacement(useCredentials().items, "logo_strip").filter(
    (item) => item.logoUrl,
  );
  if (!certifications.length) return null;
  if (layout === "card") {
    return (
      <div className={cn("rounded-sm bg-card p-5 shadow-card sm:p-6", className)}>
        <p className="eyebrow">{eyebrow}</p>
        <ul
          className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-border bg-border"
          aria-label="Credentials and memberships"
        >
          {certifications.map((badge) => (
            <li
              key={badge.id}
              className="flex flex-col items-center justify-center gap-2.5 bg-card px-4 py-4 text-center"
            >
              <span className="flex h-14 w-full items-center justify-center">
                <BadgeLogo badge={badge} />
              </span>
              <span className="font-display text-[0.86rem] font-semibold uppercase leading-snug tracking-[0.16em] text-muted-foreground">
                {badge.shortLabel || badge.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // Inline: a 2 × 2 grid of tiles on phones, one centred, ruled row from tablets up.
  const strip = (
    <ul
      className="mx-auto grid max-w-5xl grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:items-center lg:gap-0"
      aria-label="Credentials and memberships"
    >
      {certifications.map((badge, index) => (
        <li
          key={badge.id}
          className={cn(
            "flex h-[3.75rem] items-center justify-center rounded-md border border-border bg-white px-3 shadow-[0_1px_2px_rgb(15_25_55/0.05)] sm:h-14",
            "lg:h-14 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-5 lg:shadow-none",
            index > 0 && "lg:border-l lg:border-border",
          )}
        >
          <BadgeLogo badge={badge} />
        </li>
      ))}
    </ul>
  );

  if (layout === "inline") {
    return (
      <div className={cn("rounded-sm border border-border bg-card px-5 py-4 sm:px-7", className)}>
        {strip}
      </div>
    );
  }

  // The band under a hero: an endless, slow scroll of every logo.
  return (
    <LogoMarquee
      logos={certifications.map((badge) => ({
        name: badge.logoAlt || badge.name,
        image: badge.logoUrl,
      }))}
      label="Credentials and memberships"
      seconds={45}
      className={cn("border-y border-border bg-tint py-4 lg:py-5", className)}
      // Taller than the default so round seals read as clearly as wide wordmarks;
      // the width cap keeps the wordmarks from growing with them.
      logoClassName="h-12 max-w-[9.5rem] sm:h-14 sm:max-w-[11.5rem]"
    />
  );
}

/* --------------------------------------------------- Service partner CTA -- */

export function ServicePartnerCta({
  text = servicePartnerCta.home,
  label = "Contact Us",
  title = servicePartnerCta.title,
  image = "/images/field/aerial-lift-ceiling.jpg",
}: {
  image?: string;
  text?: string;
  label?: string;
  title?: string;
}) {
  return (
    <section
      aria-labelledby="partner-cta-title"
      className="surface-dark relative isolate overflow-hidden bg-navy-deep"
    >
      <SiteImg
        src={image}
        srcSet={srcSetFor(image)}
        sizes="100vw"
        alt={altFor(image)}
        className="absolute inset-0 -z-20 size-full object-cover object-[center_40%] opacity-55"
        loading="lazy"
      />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--navy-deep)_0%,color-mix(in_oklab,var(--navy-deep)_82%,transparent)_55%,color-mix(in_oklab,var(--navy)_70%,transparent)_100%)]"
        aria-hidden="true"
      />
      <div className="site-container grid gap-8 py-11 sm:py-12 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16">
        <Reveal>
          <p className="eyebrow flex items-center gap-3">
            <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
            One accountable partner
          </p>
          <h2
            id="partner-cta-title"
            className="display-title mt-3 text-[2.8rem] text-on-dark sm:text-[4.1rem]"
          >
            {title}
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-on-dark">{text}</p>
        </Reveal>
        <Reveal delay={120} className="lg:justify-self-end">
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[30rem]">
            <ButtonLink to="/contact" className="w-full">
              {label}
            </ButtonLink>
            <ButtonLink
              href={SERVICE_REQUEST_URL}
              variant="outline"
              icon="external"
              className="w-full"
            >
              Request Service
            </ButtonLink>
            <a
              href={EMERGENCY_TEL}
              className="group flex items-center justify-center gap-3 rounded-sm bg-safety-red px-5 py-4 font-display text-[1.04rem] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-safety-red-hover sm:col-span-2"
            >
              <Phone className="size-4" aria-hidden="true" />
              24/7 Emergency: {EMERGENCY_PHONE}
            </a>
            <a
              href={REVIEW_URL}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center justify-center gap-2 py-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-on-dark-muted transition-colors hover:text-on-dark sm:col-span-2"
            >
              <span className="flex text-mist" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} className="size-3.5 fill-current" strokeWidth={0} />
                ))}
              </span>
              Leave us a review
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------ Emergency banner -- */

/**
 * The top bar: a quiet navy strip with the 24/7 line, where only the phone
 * number is red (a call button). The whole bar is a single tap-to-call link,
 * so it is easy to hit on any device.
 */
export function EmergencyBanner() {
  return (
    <a
      href={EMERGENCY_TEL}
      aria-label={`24/7 emergency service — call ${EMERGENCY_PHONE}`}
      className="emergency-bar group relative z-[60] block text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
    >
      <span className="site-container flex h-11 items-center justify-between gap-4 sm:h-10">
        <span className="flex min-w-0 items-center gap-2.5">
          <Siren className="emergency-icon size-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span className="emergency-label shrink-0 whitespace-nowrap font-display text-[0.88rem] font-semibold uppercase tracking-[0.16em]">
            <span className="sm:hidden">24/7 Emergency</span>
            <span className="hidden sm:inline">24/7 Emergency Service</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-3 font-display">
          <span className="hidden text-[0.86rem] font-semibold uppercase tracking-[0.16em] text-white/70 sm:inline">
            Call now
          </span>
          <span className="emergency-call inline-flex h-8 items-center gap-2 rounded-sm px-3 text-[1.04rem] font-bold tracking-[0.05em] sm:h-7 sm:text-base">
            <Phone className="size-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">{EMERGENCY_PHONE}</span>
            <ArrowRight
              className="hidden size-4 transition-transform group-hover:translate-x-0.5 sm:block"
              aria-hidden="true"
            />
          </span>
        </span>
      </span>
    </a>
  );
}

/* ----------------------------------------------------------- Paragraphs -- */

/** Body copy paragraphs, always shown in full (no "Read more" folding). */
export function Paragraphs({ items, className }: { items: readonly string[]; className?: string }) {
  return (
    <div
      className={cn(
        "mt-5 space-y-4 text-[1.02rem] leading-relaxed text-muted-foreground sm:mt-6 sm:space-y-5 sm:text-[1.05rem] lg:text-lg",
        className,
      )}
    >
      {items.map((paragraph) => (
        <p key={paragraph}>
          <ContactText text={paragraph} />
        </p>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Email -- */

/**
 * An email address that, when it must wrap, breaks cleanly before "@" and
 * before the final ".com" — never mid-word.
 */
export function Email({ address }: { address: string }) {
  const [local, domain = ""] = address.split("@");
  const dot = domain.lastIndexOf(".");
  return (
    <span className="[overflow-wrap:normal] [word-break:normal]">
      {local}
      <wbr />@{dot > 0 ? domain.slice(0, dot) : domain}
      {dot > 0 ? (
        <>
          <wbr />
          {domain.slice(dot)}
        </>
      ) : null}
    </span>
  );
}

/** A postal address in the site-wide format: "Street, Suite" / "City, ST ZIP". */
export function AddressText({
  lines,
  className,
}: {
  lines: readonly string[];
  className?: string;
}) {
  return (
    <span className={cn("block", className)}>
      {lines.map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      ))}
    </span>
  );
}

/**
 * A phone number in the site-wide format, always a tracked tel: link.
 * `placement` names where it sits ("Contact · Ways to connect") for analytics;
 * without it the tracker infers the placement from the page structure.
 */
export function PhoneLink({
  line,
  placement,
  className,
  children,
}: {
  line: keyof typeof PHONES;
  placement?: string;
  className?: string;
  children?: ReactNode;
}) {
  const phone = PHONES[line];
  return (
    <a
      href={phone.tel}
      className={className}
      data-placement={placement}
      aria-label={children ? undefined : `Call ${phone.label}: ${phone.display}`}
    >
      {children ?? <span className="whitespace-nowrap">{phone.display}</span>}
    </a>
  );
}

/** An email address in the site-wide format, always a mailto: link. */
export function EmailLink({
  address,
  className,
  children,
}: {
  address: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <a href={`mailto:${address}`} className={className}>
      {children ?? <Email address={address} />}
    </a>
  );
}

const CONTACT_PATTERN = /(\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}\b|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;

/**
 * Plain copy with any phone number or email address inside it turned into a
 * proper link (numbers re-written in the site-wide format).
 */
export function ContactText({ text, linkClassName }: { text: string; linkClassName?: string }) {
  const parts = text.split(CONTACT_PATTERN);
  if (parts.length === 1) return <AutoLink text={text} />;
  const linkClass = cn(
    "font-semibold text-brand underline-offset-2 hover:underline",
    linkClassName,
  );
  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 === 0) return part ? <AutoLink key={index} text={part} /> : null;
        if (part.includes("@"))
          return (
            <a key={index} href={`mailto:${part.toLowerCase()}`} className={linkClass}>
              {part.toLowerCase()}
            </a>
          );
        return (
          <a key={index} href={telHref(part)} className={cn(linkClass, "whitespace-nowrap")}>
            {formatPhone(part)}
          </a>
        );
      })}
    </>
  );
}

/* ----------------------------------------------------------- Animation -- */

/**
 * Fades its children up into place the first time they scroll into view.
 * Respects prefers-reduced-motion via the `.reveal` utility.
 */
export function Reveal({
  as: Tag = "div",
  delay = 0,
  id,
  className,
  children,
}: {
  as?: ElementType;
  delay?: number;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref);
  return (
    <Tag
      ref={ref}
      id={id}
      className={cn("reveal", visible && "is-visible", className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** True once the element has entered the viewport (stays true afterwards). */
export function useInView(ref: RefObject<Element | null>, rootMargin = "0px 0px -10% 0px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || inView) return;
    // Already on screen (or no observer support): show immediately.
    if (
      typeof IntersectionObserver === "undefined" ||
      node.getBoundingClientRect().top < window.innerHeight * 0.95
    ) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, inView, rootMargin]);
  return inView;
}

/**
 * An endless, edge-to-edge row of partner logos on white. The list is drawn
 * twice and slid left by exactly one copy, so the loop has no seam. It pauses
 * on hover or keyboard focus, and stands still (as a centred, wrapping row)
 * for visitors who prefer reduced motion.
 */
export function LogoMarquee({
  logos,
  label,
  seconds = 36,
  className,
  logoClassName,
}: {
  logos: { name: string; image: string; href?: string }[];
  label: string;
  /** Time for one full pass; longer is calmer. */
  seconds?: number;
  className?: string;
  /** Size overrides for each logo image. */
  logoClassName?: string;
}) {
  // Logos hidden in /admin › Images leave the row.
  const isHidden = useHiddenImages();
  const shown = logos.filter((logo) => !isHidden(logo.image));
  // Short lists repeat so one copy is wider than the widest screen.
  const items = shown.length < 10 ? [...shown, ...shown] : shown;
  const row = (copy: number) => (
    <ul
      className="logo-marquee-row flex shrink-0 items-center gap-14 pr-14 sm:gap-20 sm:pr-20"
      aria-hidden={copy > 0 ? true : undefined}
    >
      {items.map((logo, index) => {
        const hidden = copy > 0 || index >= shown.length;
        const image = (
          <SiteImg
            src={logo.image}
            alt={hidden ? "" : logo.name}
            loading="lazy"
            decoding="async"
            className={cn(
              "h-9 w-auto max-w-[10rem] object-contain sm:h-11 sm:max-w-[12rem]",
              logoClassName,
            )}
          />
        );
        return (
          <li key={`${logo.name}-${index}`} className="shrink-0" aria-hidden={hidden || undefined}>
            {logo.href ? (
              <a
                href={logo.href}
                target="_blank"
                rel="noreferrer"
                tabIndex={hidden ? -1 : undefined}
                className="block rounded-sm opacity-90 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4"
              >
                {image}
              </a>
            ) : (
              image
            )}
          </li>
        );
      })}
    </ul>
  );
  return (
    <div
      role="region"
      aria-label={label}
      className={cn("logo-marquee relative overflow-hidden bg-white", className)}
      style={{ ["--marquee-duration" as string]: `${seconds}s` }}
    >
      <div className="logo-marquee-track flex w-max">
        {row(0)}
        {row(1)}
      </div>
    </div>
  );
}
