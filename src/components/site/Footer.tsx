import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Linkedin, Mail, MapPin, Phone, Star } from "lucide-react";

import {
  CAREERS_URL,
  CONTACT_EMAIL,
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
  registrations,
} from "@/data/site";
import { CAPABILITY_STATEMENT_URL, companyInfo, coreCapabilities } from "@/data/company";

const linkClass =
  "group inline-flex items-center gap-2 text-[0.95rem] text-muted-foreground transition-colors hover:text-brand";
const headingClass =
  "font-display text-[0.95rem] font-semibold uppercase tracking-[0.18em] text-brand-ink";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card text-foreground">
      <div className="site-container grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_1.1fr_1.1fr_1.1fr] lg:gap-8 lg:py-16 xl:gap-10">
        <div>
          <Link to="/" aria-label="Right Angle Solutions home" className="inline-block">
            <img
              src="/brand/ras-logo.svg"
              alt="RAS — Right Angle Solutions"
              width={176}
              height={87}
              className="h-[4.5rem] w-auto"
              loading="lazy"
            />
          </Link>
          <p className="mt-5 font-display text-[0.9rem] font-semibold uppercase tracking-[0.18em] text-brand">
            People. Solutions. A stronger tomorrow.
          </p>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-muted-foreground">
            Integrated construction, technical services, and workforce solutions for the most
            demanding commercial, industrial, and government organizations. Built for what’s next.
          </p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Federal registrations">
            {[
              { label: "UEI", value: companyInfo.uei },
              { label: "CAGE", value: companyInfo.cage },
              ...registrations,
            ].map((registration) => (
              <li
                key={registration.label}
                className="rounded-sm border border-border bg-background px-2.5 py-1 font-display text-xs font-semibold uppercase tracking-[0.08em] text-brand-ink"
              >
                {registration.label} {registration.value}
              </li>
            ))}
          </ul>
          <a
            href={CAPABILITY_STATEMENT_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.16em] text-brand hover:text-brand-ink"
          >
            Capability statement (PDF) <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </div>

        <nav aria-label="Quick links">
          <h2 className={headingClass}>Quick Links</h2>
          <ul className="mt-5 space-y-3">
            <li>
              <Link to="/" className={linkClass}>
                Home
              </Link>
            </li>
            <li>
              <Link to="/about-us" className={linkClass}>
                About
              </Link>
            </li>
            <li>
              <Link to="/why-choose-us" className={linkClass}>
                Why Choose Us
              </Link>
            </li>
            <li>
              <Link to="/divisions" className={linkClass}>
                Divisions
              </Link>
            </li>
            <li>
              <Link to="/capabilities" className={linkClass}>
                Capabilities
              </Link>
            </li>
            <li>
              <Link to="/markets" className={linkClass}>
                Markets
              </Link>
            </li>
            <li>
              <a href={CAREERS_URL} target="_blank" rel="noreferrer" className={linkClass}>
                Careers <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <Link to="/contact" className={linkClass}>
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Divisions">
          <h2 className={headingClass}>Divisions</h2>
          <ul className="mt-5 space-y-3">
            {divisions.map((division) => (
              <li key={division.path}>
                <Link to={division.path} className={linkClass}>
                  <img
                    src={division.icon.dark}
                    alt=""
                    width={36}
                    height={50}
                    className="h-5 w-auto shrink-0"
                  />
                  <span>
                    {division.title}
                    <span className="block text-xs text-muted-foreground/80">
                      {division.tagline}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Capabilities">
          <h2 className={headingClass}>Capabilities</h2>
          <ul className="mt-5 space-y-3">
            {coreCapabilities.map((capability) => (
              <li key={capability.id}>
                <Link to={capability.path} className={linkClass}>
                  {capability.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={headingClass}>Request Services</h2>
          <a
            href={SERVICE_REQUEST_URL}
            target="_blank"
            rel="noreferrer"
            className="group mt-5 flex items-center justify-between gap-3 rounded-sm bg-brand px-5 py-4 font-display font-semibold uppercase tracking-[0.1em] text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            24/7 Service
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </a>
          <ul className="mt-5 space-y-3.5 text-[0.95rem]">
            <li>
              <a
                href={EMERGENCY_TEL}
                className="flex items-start gap-3 text-muted-foreground transition-colors hover:text-brand"
              >
                <Phone className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
                <span>
                  <span className="block font-semibold text-foreground">24/7 Emergency</span>
                  {EMERGENCY_PHONE}
                </span>
              </a>
            </li>
            <li>
              <a
                href={OFFICE_TEL}
                className="flex items-start gap-3 text-muted-foreground transition-colors hover:text-brand"
              >
                <Phone className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
                <span>
                  <span className="block font-semibold text-foreground">Office</span>
                  {OFFICE_PHONE}
                </span>
              </a>
            </li>
            <li>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex items-start gap-3 break-all text-muted-foreground transition-colors hover:text-brand"
              >
                <Mail className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
                {CONTACT_EMAIL}
              </a>
            </li>
            <li>
              <a
                href={MAP_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 text-muted-foreground transition-colors hover:text-brand"
              >
                <MapPin className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
                <span>
                  {HEADQUARTERS_LINES.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border bg-background">
        <div className="site-container flex flex-col gap-6 py-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <p className="text-sm text-muted-foreground">
              ©{year} Right Angle Solutions. All rights reserved.
            </p>
            <nav
              aria-label="Legal"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground"
            >
              <Link to="/privacy-policy" className="transition-colors hover:text-brand">
                Privacy Policy
              </Link>
              <span aria-hidden="true" className="text-border">
                |
              </span>
              <Link to="/terms-conditions" className="transition-colors hover:text-brand">
                Terms &amp; Conditions
              </Link>
              <span aria-hidden="true" className="text-border">
                |
              </span>
              <Link to="/site-map" className="transition-colors hover:text-brand">
                Site Map
              </Link>
              <span aria-hidden="true" className="text-border">
                |
              </span>
              <a
                href={REVIEW_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-brand"
              >
                <Star
                  className="size-3.5 fill-current text-brand"
                  strokeWidth={0}
                  aria-hidden="true"
                />
                Leave us a review
              </a>
            </nav>
          </div>
          <div className="flex items-center gap-5">
            <p className="flex items-center gap-5 font-display text-[0.95rem] font-semibold uppercase tracking-[0.16em] text-brand-ink">
              <span className="hidden h-px w-16 bg-brand/40 sm:block lg:w-24" aria-hidden="true" />
              Built to solve what’s next.
            </p>
            {LINKEDIN_URL ? (
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Right Angle Solutions on LinkedIn"
                className="grid size-10 shrink-0 place-items-center rounded-sm bg-brand text-primary-foreground transition-colors hover:bg-primary-hover"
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
      </div>
    </footer>
  );
}
