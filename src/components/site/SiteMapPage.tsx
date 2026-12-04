import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { CAREERS_URL, SERVICE_REQUEST_URL, divisions, type SitePath } from "@/data/site";
import { coreCapabilities } from "@/data/company";
import { imageCredits } from "@/data/credits";
import { markets } from "@/data/markets";
import { LandingHero, PartnerBand } from "./Landing";

const groups: { title: string; links: { label: string; to: SitePath }[] }[] = [
  {
    title: "Company",
    links: [
      { label: "Home", to: "/" },
      { label: "Who we are", to: "/about-us" },
      { label: "Why choose us", to: "/why-choose-us" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    title: "Divisions",
    links: [
      { label: "All divisions", to: "/divisions" },
      ...divisions.map((division) => ({ label: division.title, to: division.path as SitePath })),
    ],
  },
  {
    title: "Capabilities",
    links: [
      { label: "All capabilities", to: "/capabilities" },
      ...coreCapabilities.map((capability) => ({
        label: capability.title,
        to: capability.path as SitePath,
      })),
    ],
  },
  {
    title: "Markets",
    links: [
      { label: "All markets", to: "/markets" },
      ...markets.map((market) => ({ label: market.title, to: market.path as SitePath })),
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", to: "/privacy-policy" },
      { label: "Terms of use", to: "/terms-conditions" },
    ],
  },
];

export function SiteMapPage() {
  return (
    <>
      <LandingHero
        crumbs={[{ label: "Site map" }]}
        kicker={["Find your way", "Every page."]}
        title="Site map"
        text="Every page on the Right Angle Solutions website, in one place."
        image="/images/partner-mountains.jpg"
        imageAlt=""
      />
      <section className="section-space bg-background">
        <div className="site-container grid gap-10 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="eyebrow">{group.title}</h2>
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="group flex items-center justify-between gap-4 py-3.5 font-display text-lg font-semibold uppercase text-foreground transition-colors hover:text-brand"
                    >
                      {link.label}
                      <ArrowRight
                        className="size-4 shrink-0 text-brand transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="site-container mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
          <a
            href={SERVICE_REQUEST_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-brand"
          >
            Request service <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={CAREERS_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-brand"
          >
            Careers <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </div>
        <div className="site-container mt-14 border-t border-border pt-10" id="image-credits">
          <h2 className="eyebrow">Image credits</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Field photography is Right Angle Solutions’ own. The following third-party photographs
            are used under the licenses shown.
          </p>
          <ul className="mt-5 grid gap-3 text-sm md:grid-cols-2">
            {imageCredits.map((credit) => (
              <li key={credit.src} className="rounded-sm border border-border bg-card p-4">
                <span className="block font-semibold text-brand-ink">{credit.subject}</span>
                <span className="mt-1 block text-muted-foreground">
                  {credit.author} ·{" "}
                  {credit.licenseUrl ? (
                    <a
                      href={credit.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand hover:underline"
                    >
                      {credit.license}
                    </a>
                  ) : (
                    credit.license
                  )}{" "}
                  ·{" "}
                  <a
                    href={credit.source}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand hover:underline"
                  >
                    Source
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <PartnerBand />
    </>
  );
}
