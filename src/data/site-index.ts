/**
 * The index of every public page on the site — the single source for
 * /sitemap.xml and /llms.txt (and the "Pages & SEO" list in /admin).
 *
 * Built from the same data the pages render, so a new division, capability or
 * market appears in the sitemap and llms.txt automatically. Core pages are
 * listed in `searchItems` (src/data/site.ts). `site-index.test.ts` compares
 * this index with the route files in src/routes and fails when a public page
 * is added or removed without updating it, so both documents stay current.
 *
 * Blog articles and open jobs are added at request time by the sitemap route.
 */
import { capabilities } from "./capabilities";
import { about, contact, why } from "./content";
import { markets } from "./markets";
import { serviceLineDescription, serviceLines } from "./service-lines";
import { divisions, searchItems, type SitePath } from "./site";

export type PageGroup =
  "core" | "division" | "service" | "capability" | "market" | "company" | "legal";

export type IndexedPage = {
  /** A core page, or a service-line page (/divisions/…/…, a dynamic route). */
  path: SitePath | `/divisions/${string}/${string}`;
  title: string;
  description: string;
  group: PageGroup;
  /** Sitemap priority, 0.1–1.0: how central the page is to winning work. */
  priority: number;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  /** Representative photo, listed in the image sitemap. */
  image?: string | undefined;
};

/** Photos for pages that aren't built from division/capability/market data. */
const CORE_IMAGES: Partial<Record<string, string>> = {
  "/": "/images/hero-site-lead.jpg",
  "/about-us": about.images.hero,
  "/why-choose-us": why.images.hero,
  "/divisions": "/images/ras/safety-environmental-team.jpg",
  "/capabilities": "/images/field/crane-lift-wide.jpg",
  "/markets": "/images/field/crew-trio-golden-hour.jpg",
  "/contact": contact.images.hero,
  "/careers": "/images/field/crew-huddle.jpg",
  "/blog": "/images/field/crew-sunrise-equipment.jpg",
};

const LEGAL = new Set(["/privacy-policy", "/terms-conditions", "/accessibility", "/site-map"]);
const COMPANY = new Set(["/about-us", "/why-choose-us", "/contact", "/careers", "/blog"]);

const imageFor = (path: string) =>
  CORE_IMAGES[path] ??
  divisions.find((item) => item.path === path)?.images.hero ??
  capabilities.find((item) => item.path === path)?.images.hero.src ??
  markets.find((item) => item.path === path)?.image;

function groupFor(path: string): PageGroup {
  if (path.startsWith("/divisions/")) return "division";
  if (path.startsWith("/capabilities/")) return "capability";
  if (path.startsWith("/markets/")) return "market";
  if (LEGAL.has(path)) return "legal";
  if (COMPANY.has(path)) return "company";
  return "core";
}

const PRIORITY: Record<PageGroup, number> = {
  core: 0.9,
  capability: 0.8,
  division: 0.8,
  service: 0.7,
  market: 0.8,
  company: 0.7,
  legal: 0.3,
};

const corePages: IndexedPage[] = searchItems.map((item) => {
  const group = groupFor(item.path);
  return {
    path: item.path,
    title: item.title,
    description: item.description,
    group,
    priority: item.path === "/" ? 1 : item.path === "/contact" ? 0.9 : PRIORITY[group],
    changefreq:
      item.path === "/" || item.path === "/careers" || item.path === "/blog"
        ? "weekly"
        : group === "legal"
          ? "yearly"
          : "monthly",
    image: imageFor(item.path),
  };
});

/** One page per division service line (src/data/service-lines.ts). */
const servicePages: IndexedPage[] = serviceLines.map((line) => ({
  path: line.path as IndexedPage["path"],
  title: `${line.capability.title} — ${line.division.title}`,
  description: serviceLineDescription(line),
  group: "service",
  priority: PRIORITY.service,
  changefreq: "monthly",
  image: line.capability.image,
}));

/** Service lines follow their division in the list. */
export const publicPages: IndexedPage[] = corePages.flatMap((page) => [
  page,
  ...servicePages.filter(
    (service) => service.path.startsWith(`${page.path}/`) && page.group === "division",
  ),
]);

/** Day the site was built (YYYY-MM-DD): the honest "last modified" for static pages. */
export const BUILD_DATE: string =
  typeof __BUILD_DATE__ === "string" ? __BUILD_DATE__ : new Date().toISOString().slice(0, 10);
