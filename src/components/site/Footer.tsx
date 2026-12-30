import { Link } from "@tanstack/react-router";
import { useId, useState, type ReactNode } from "react";
import { ChevronDown, Linkedin, Siren } from "lucide-react";
import { ArrowUpRight, Mail, MapPin, Phone, Star } from "@/components/site/icons";

import {
  CONTACT_EMAIL,
  INFO_EMAIL,
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  HEADQUARTERS_LINES,
  LINKEDIN_URL,
  MAP_URL,
  OFFICE_PHONE,
  OFFICE_TEL,
  REVIEW_URL,
  SERVICE_REQUEST_URL,
  divisions,
  type SitePath,
} from "@/data/site";
import { coreCapabilities } from "@/data/company";
import { inPlacement, label, shownNumber } from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { useCredentials } from "./credentials/context";
import { CredentialText } from "./credentials/parts";
import { AddressText, Email } from "./Shared";

/** Footer link; styles live in styles.css (.footer-link, recoloured by .site-footer). */
const linkClass = "footer-link";
const headingClass =
  "font-display text-[0.86rem] font-semibold uppercase tracking-[0.2em] text-mist";

const company: { label: string; to?: SitePath; href?: string }[] = [
  { label: "About", to: "/about-us" },
  { label: "Why Choose Us", to: "/why-choose-us" },
  { label: "Divisions", to: "/divisions" },
  { label: "Markets", to: "/markets" },
  { label: "Capabilities", to: "/capabilities" },
  { label: "Careers", to: "/careers" },
  { label: "Blog", to: "/blog" },
  { label: "Contact", to: "/contact" },
];

/** A link group: a tap-to-open row on phones, an always-open column from lg. */
function LinkGroup({
  title,
  rows,
  className,
  children,
}: {
  title: string;
  /** From xl the list runs down this many rows, then into a second column. */
  rows?: "min-[85rem]:grid-rows-3" | "min-[85rem]:grid-rows-4";
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <nav aria-label={title} className={cn("border-b border-border lg:border-0", className)}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className={cn(
            headingClass,
            "flex min-h-12 w-full items-center justify-between text-left lg:pointer-events-none lg:min-h-0 lg:cursor-default",
          )}
        >
          {title}
          <ChevronDown
            className={cn("size-4 text-mist transition-transform lg:hidden", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </h2>
      <ul
        id={id}
        className={cn(
          "pb-3 lg:mt-2.5 lg:block lg:pb-0",
          open ? "block" : "hidden",
          rows && [
            "sm:columns-2 sm:gap-x-8 lg:columns-auto min-[85rem]:grid min-[85rem]:grid-flow-col min-[85rem]:gap-x-6",
            rows,
          ],
        )}
      >
        {children}
      </ul>
    </nav>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  // License and registration numbers, live from /admin › Credentials (Footer placement).
  const ids = inPlacement(useCredentials().items, "footer").flatMap((item) => {
    const value = shownNumber(item);
    return value ? [{ id: item.id, label: label(item), value, name: item.name }] : [];
  });

  // Dark band in the logo's own colours: its deep navy, a glow of its blue,
  // and the droplet's light blue for headings and icons (styles.css).
  return (
    <footer className="site-footer surface-dark text-white">
      <div className="site-container py-7 lg:py-8">
        {/* Brand and the two numbers people need, on one line from lg (the
            description drops out between lg and xl to make room). */}
        <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div className="flex items-center gap-5 sm:gap-6">
            <Link to="/" aria-label="Right Angle Solutions home" className="shrink-0">
              <img
                src="/brand/ras-logo-white.svg"
                alt="RAS — Right Angle Solutions"
                width={176}
                height={87}
                className="h-11 w-auto sm:h-12"
                loading="lazy"
              />
            </Link>
            <div className="border-l border-border pl-5 text-[0.92rem] leading-snug text-white/80 sm:pl-6 lg:hidden xl:block">
              <p className="max-w-[24rem]">
                Integrated construction, technical services and workforce solutions for government,
                industrial and commercial clients.
              </p>
              <CredentialText
                className="mt-1 hidden font-display text-[0.82rem] font-semibold uppercase tracking-[0.14em] text-mist sm:block"
                text="{{mbe}} · Anaheim, California"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3 lg:shrink-0 lg:flex-nowrap">
            <a
              href={EMERGENCY_TEL}
              className="group flex min-h-12 items-center gap-2.5 rounded-sm bg-safety-red px-3 text-white transition-colors hover:bg-safety-red-hover sm:px-4"
            >
              <Siren className="size-4 shrink-0" aria-hidden="true" />
              <span className="leading-none">
                <span className="block font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-white/85">
                  24/7 Emergency
                </span>
                <span className="mt-1 block whitespace-nowrap font-display text-[1.06rem] font-semibold tracking-[0.02em]">
                  {EMERGENCY_PHONE}
                </span>
              </span>
            </a>
            <a
              href={OFFICE_TEL}
              className="group flex min-h-12 items-center gap-2.5 rounded-sm border border-white/25 px-3 text-white transition-colors hover:border-white/60 hover:bg-white/5 sm:px-4"
            >
              <Phone className="size-4 shrink-0 text-mist" aria-hidden="true" />
              <span className="leading-none">
                <span className="block font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-mist">
                  Office
                </span>
                <span className="mt-1 block whitespace-nowrap font-display text-[1.06rem] font-semibold tracking-[0.02em]">
                  {OFFICE_PHONE}
                </span>
              </span>
            </a>
            <a
              href={SERVICE_REQUEST_URL}
              target="_blank"
              rel="noreferrer"
              className="group col-span-2 inline-flex min-h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-sm bg-brand px-5 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18)] transition-colors hover:bg-primary-hover"
            >
              Request service
              <ArrowUpRight
                className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
            {LINKEDIN_URL ? (
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Right Angle Solutions on LinkedIn"
                className="grid size-12 shrink-0 place-items-center rounded-sm border border-white/25 text-mist transition-colors hover:border-white/60 hover:bg-brand hover:text-white"
              >
                <Linkedin
                  className="size-5"
                  fill="currentColor"
                  strokeWidth={0}
                  aria-hidden="true"
                />
              </a>
            ) : null}
          </div>
        </div>

        {/* Directory: four aligned columns from lg; tap-to-open groups on phones. */}
        <div className="grid lg:grid-cols-[repeat(4,auto)] lg:justify-between lg:gap-x-8 lg:pt-6">
          <LinkGroup title="Company" rows="min-[85rem]:grid-rows-4">
            {company.map((item) => (
              <li key={item.label} className="break-inside-avoid">
                {item.href ? (
                  <a href={item.href} target="_blank" rel="noreferrer" className={linkClass}>
                    {item.label}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <Link to={item.to!} className={linkClass}>
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </LinkGroup>

          <LinkGroup title="Divisions" rows="min-[85rem]:grid-rows-3">
            {divisions.map((division) => (
              <li key={division.path} className="break-inside-avoid">
                <Link to={division.path} className={cn(linkClass, "gap-2")}>
                  <img
                    src={division.icon.light}
                    alt=""
                    width={36}
                    height={50}
                    className="h-[0.95rem] w-3.5 shrink-0 object-contain"
                  />
                  {division.title}
                </Link>
              </li>
            ))}
          </LinkGroup>

          <LinkGroup title="Capabilities" rows="min-[85rem]:grid-rows-4">
            {coreCapabilities.map((capability) => (
              <li key={capability.id} className="break-inside-avoid">
                <Link to={capability.path} className={linkClass}>
                  {capability.title}
                </Link>
              </li>
            ))}
          </LinkGroup>

          <address className="pt-5 not-italic lg:pt-0">
            <h2 className={headingClass}>Headquarters</h2>
            <ul className="mt-2.5 space-y-1.5 text-[0.92rem]">
              <li>
                <a
                  href={MAP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-2.5 leading-snug text-white/80 transition-colors hover:text-white"
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-mist" aria-hidden="true" />
                  <AddressText lines={HEADQUARTERS_LINES} />
                </a>
              </li>
              {[CONTACT_EMAIL, INFO_EMAIL].map((address) => (
                <li key={address}>
                  <a
                    href={`mailto:${address}`}
                    className={cn(linkClass, "min-h-7 gap-2.5 text-[0.92rem]")}
                  >
                    <Mail className="size-4 shrink-0 text-mist" aria-hidden="true" />
                    <Email address={address} />
                  </a>
                </li>
              ))}
            </ul>
          </address>
        </div>
      </div>

      {/* Legal bar: copyright, live license and registration numbers, policies. */}
      <div className="site-footer__legal border-t border-border">
        <div className="site-container flex flex-col gap-2.5 py-4 text-[0.88rem] text-white/75 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div className="flex flex-col gap-1.5 xl:flex-row xl:items-center xl:gap-6">
            <p className="whitespace-nowrap">©{year} Right Angle Solutions, Inc.</p>
            {ids.length ? (
              <ul
                className="flex flex-wrap gap-x-4 gap-y-1 font-display text-[0.82rem] font-semibold uppercase tracking-[0.12em]"
                aria-label="Licenses and registrations"
              >
                {ids.map((id) => (
                  <li key={id.id} className="whitespace-nowrap" title={id.name}>
                    {id.label} <span className="text-white">{id.value}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
            <Link
              to="/privacy-policy"
              className="inline-flex min-h-8 items-center hover:text-white"
            >
              Privacy
            </Link>
            <Link
              to="/terms-conditions"
              className="inline-flex min-h-8 items-center hover:text-white"
            >
              Terms
            </Link>
            <Link to="/accessibility" className="inline-flex min-h-8 items-center hover:text-white">
              Accessibility
            </Link>
            <Link to="/site-map" className="inline-flex min-h-8 items-center hover:text-white">
              Site map
            </Link>
            <a
              href={REVIEW_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-8 items-center gap-1.5 hover:text-white"
            >
              <Star
                className="size-3.5 fill-current text-mist"
                strokeWidth={0}
                aria-hidden="true"
              />
              Leave a review
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
