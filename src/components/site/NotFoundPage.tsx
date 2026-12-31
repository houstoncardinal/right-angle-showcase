/**
 * The branded 404: an RAS field photo with a clear way home, the main
 * sections and the 24/7 line. Missing pages are logged to /admin › Analytics.
 */
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Home } from "lucide-react";
import { ArrowRight, Phone } from "@/components/site/icons";
import { useEffect, useState } from "react";

import { EMERGENCY_PHONE, EMERGENCY_TEL } from "@/data/contact";
import { SERVICE_REQUEST_URL } from "@/data/site";
import { trackEvent } from "@/lib/analytics";
import { altFor, srcSetFor } from "@/data/image-catalog";
import { SiteImg } from "@/components/site/images/context";

const QUICK_LINKS = [
  { to: "/capabilities", label: "Capabilities", text: "Eight core capabilities" },
  { to: "/divisions", label: "Divisions", text: "Six specialized divisions" },
  { to: "/about-us", label: "About RAS", text: "Who we are" },
  { to: "/careers", label: "Careers", text: "Open positions" },
  { to: "/contact", label: "Contact", text: "Offices & our team" },
] as const;

export function NotFoundPage() {
  const [path, setPath] = useState("");
  const [canGoBack, setCanGoBack] = useState(false);
  useEffect(() => {
    setPath(window.location.pathname);
    setCanGoBack(window.history.length > 1 && document.referrer.startsWith(window.location.origin));
    trackEvent("not_found", window.location.pathname);
  }, []);

  return (
    <section className="surface-dark relative isolate flex min-h-[calc(100svh-var(--header-h,7.5rem))] items-center overflow-hidden bg-navy-deep py-14 sm:py-20">
      <SiteImg
        src="/images/field/ras-truck-sunrise.jpg"
        srcSet={srcSetFor("/images/field/ras-truck-sunrise.jpg")}
        sizes="100vw"
        alt={altFor("/images/field/ras-truck-sunrise.jpg")}
        className="absolute inset-0 -z-20 size-full object-cover object-[72%_center] animate-in fade-in zoom-in-[1.04] duration-1000"
        fetchPriority="high"
      />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--navy-deep)_0%,color-mix(in_oklab,var(--navy-deep)_90%,transparent)_32%,color-mix(in_oklab,var(--navy-deep)_32%,transparent)_64%,color-mix(in_oklab,var(--navy-deep)_6%,transparent)_100%)] max-md:bg-navy-deep/70"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-[linear-gradient(0deg,var(--navy-deep),transparent)]"
        aria-hidden="true"
      />

      <div className="site-container">
        <div className="max-w-2xl">
          <p
            className="select-none bg-[linear-gradient(180deg,#fff_10%,color-mix(in_oklab,var(--mist)_70%,transparent))] bg-clip-text font-display text-[7.5rem] font-bold leading-[0.78] tracking-[-0.02em] text-transparent animate-in fade-in slide-in-from-bottom-4 duration-700 sm:text-[10rem] lg:text-[12.5rem]"
            aria-hidden="true"
          >
            404
          </p>
          <div className="mt-6 flex items-center gap-3 animate-in fade-in delay-150 duration-700 fill-mode-both">
            <span className="size-2 rounded-full bg-safety-red" aria-hidden="true" />
            <span className="font-display text-sm font-semibold uppercase tracking-[0.24em] text-mist">
              Page not found
            </span>
          </div>
          <h1 className="display-title mt-3 text-[2.8rem] text-on-dark animate-in fade-in slide-in-from-bottom-3 delay-150 duration-700 fill-mode-both sm:text-[4.1rem]">
            This page isn’t on the plans.
          </h1>
          <p className="mt-5 max-w-xl text-[1.08rem] leading-relaxed text-on-dark/85 animate-in fade-in delay-300 duration-700 fill-mode-both sm:text-lg">
            The link may be out of date, or the page has moved.
            {path && path !== "/" ? (
              <>
                {" "}
                We couldn’t find{" "}
                <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.9em] text-white [overflow-wrap:anywhere]">
                  {path}
                </code>
                .
              </>
            ) : null}
          </p>

          <div className="mt-8 flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 delay-500 duration-700 fill-mode-both sm:flex-row">
            <Link
              to="/"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-sm bg-white px-7 font-display text-sm font-semibold uppercase tracking-[0.14em] text-navy-deep shadow-[0_18px_40px_-18px_rgb(0_0_0/0.6)] transition-colors hover:bg-mist"
            >
              <Home className="size-4" aria-hidden="true" />
              Back to homepage
            </Link>
            {canGoBack ? (
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-sm border border-white/35 px-7 font-display text-sm font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white/10"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Previous page
              </button>
            ) : (
              <a
                href={SERVICE_REQUEST_URL}
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-sm border border-white/35 px-7 font-display text-sm font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white/10"
              >
                Request service
              </a>
            )}
          </div>
        </div>

        <nav
          aria-label="Popular pages"
          className="mt-14 max-w-4xl animate-in fade-in delay-700 duration-700 fill-mode-both sm:mt-16"
        >
          <p className="text-sm text-on-dark/70">Or pick up from one of these:</p>
          <ul className="mt-3 grid gap-px overflow-hidden rounded-lg bg-white/12 ring-1 ring-white/12 backdrop-blur-md sm:grid-cols-3 lg:grid-cols-5">
            {QUICK_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="group flex h-full items-center justify-between gap-3 bg-navy-deep/55 px-4 py-3.5 transition-colors hover:bg-navy-deep/30"
                >
                  <span>
                    <span className="block font-display text-[1.02rem] font-semibold uppercase tracking-[0.04em] text-white">
                      {link.label}
                    </span>
                    <span className="block text-[0.88rem] text-on-dark/65">{link.text}</span>
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-mist transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-on-dark/75">
            <Phone className="size-4 text-mist" aria-hidden="true" />
            Need help right now? Our emergency line is open 24/7:
            <a
              href={EMERGENCY_TEL}
              className="font-display text-base font-semibold tracking-[0.06em] text-white underline-offset-4 hover:underline"
            >
              {EMERGENCY_PHONE}
            </a>
          </p>
        </nav>
      </div>
    </section>
  );
}
