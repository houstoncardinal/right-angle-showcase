/**
 * Markets served by Right Angle Solutions, Inc.® — the four markets from the
 * RAS landing page.
 *
 * Every division ↔ market link carries evidence: a verbatim line from the RAS
 * Capability Statement (or the landing page) and why it applies, shown in the
 * coverage matrix on /markets.
 */
import { CAPABILITY_STATEMENT_URL } from "./company";
import { testimonials } from "./content";
import type { DivisionPath, MarketPath } from "./site";

export type Evidence = {
  basis:
    | "Past performance"
    | "Core capability"
    | "Federal registration"
    | "Operating environment"
    | "Client base"
    | "Brand positioning";
  quote: string;
  source: { label: string; url?: string };
};

export type Market = {
  slug: string;
  path: MarketPath;
  title: string;
  tagline: string;
  /** One-line summary used on cards. */
  description: string;
  image: string;
  imageAlt: string;
  metaTitle: string;
  metaDescription: string;
  intro: string[];
  highlights: string[];
  /** Sector names — a subset of the published "Industries we serve". */
  sectors: string[];
  /** Divisions that deliver for this market, in order of relevance. */
  divisions: DivisionPath[];
  evidence: Partial<Record<DivisionPath, Evidence>>;
  /** Capabilities drawn from the divisions above. */
  capabilities: string[];
  /** Past performance ids (see company.ts) that prove this market. */
  proof: string[];
  testimonial?: (typeof testimonials)[number] | undefined;
  showRegistrations?: boolean;
};

const CAPABILITY: Evidence["source"] = {
  label: "RAS Capability Statement",
  url: CAPABILITY_STATEMENT_URL,
};
const LANDING: Evidence["source"] = { label: "RAS landing page" };

const byName = (name: string) => testimonials.find((testimonial) => testimonial.name === name);

const ACTIVE_ENVIRONMENTS =
  "Our teams routinely perform work in active manufacturing facilities, distribution centers, utility systems, government installations, and mission-critical environments where operations must continue while work is performed.";

export const markets: Market[] = [
  {
    slug: "commercial-industrial",
    path: "/markets/commercial-industrial",
    title: "Commercial & Industrial",
    tagline: "Keeping operations moving.",
    description: "Integrated facility solutions for demanding, always-on operations.",
    image: "/images/market-industrial.jpg",
    imageAlt: "Industrial processing facility at sunset",
    metaTitle: "Commercial & Industrial Facility Services | RAS",
    metaDescription:
      "Facility operations, maintenance, construction, and multi-site programs for manufacturing, distribution, aerospace, and venue operators—trusted by PepsiCo and Disneyland.",
    intro: [
      "Downtime isn’t an option for manufacturing plants, distribution centers, aerospace facilities, and live venues. RAS keeps them safe, compliant, and productive—working inside active operations where the line keeps running while the work gets done.",
      "Our record speaks for itself: more than $38 million in nationwide facility operations, maintenance, and construction for PepsiCo; 13+ years and $22.6 million-plus at the Disneyland Resort; design-build improvements for General Dynamics Aerospace; and a $7.2 million EV charging program across Frito-Lay manufacturing sites.",
    ],
    highlights: ["Fortune 50 clients.", "Multi-site programs.", "Active facilities."],
    sectors: [
      "Warehousing & Logistics",
      "Automotive Manufacturing",
      "Commercial & Industrial",
      "Aerospace & Defense",
      "Retail Facilities",
      "Hospitality",
      "Amusement & Novel Venues",
      "Commercial Fleet Repair & Service Centers",
    ],
    divisions: [
      "/divisions/services",
      "/divisions/specialty",
      "/divisions/strategic",
      "/divisions/support",
      "/divisions/safety",
    ],
    evidence: {
      "/divisions/services": {
        basis: "Past performance",
        quote:
          "PepsiCo — Nationwide Facility Operations, Maintenance, Construction Services & Multi-Site Programs",
        source: CAPABILITY,
      },
      "/divisions/specialty": {
        basis: "Past performance",
        quote:
          "General Dynamics Aerospace — Design-Build Facility Improvements, Tenant Improvements & Construction Management Services",
        source: CAPABILITY,
      },
      "/divisions/strategic": {
        basis: "Past performance",
        quote:
          "Frito-Lay — Design-Build EV Charging Infrastructure Program Across Multiple Manufacturing Sites",
        source: CAPABILITY,
      },
      "/divisions/support": {
        basis: "Client base",
        quote:
          "RAS supports federal, military, utility, industrial, and commercial clients through a combination of self-performed services, multi-trade expertise, and disciplined project execution.",
        source: CAPABILITY,
      },
      "/divisions/safety": {
        basis: "Operating environment",
        quote: ACTIVE_ENVIRONMENTS,
        source: CAPABILITY,
      },
    },
    capabilities: [
      "Facility operations & maintenance",
      "Construction, renovation & tenant improvements",
      "Design-build facility improvements",
      "Multi-site program management",
      "Live-venue & attraction projects",
      "24/7/365 emergency response",
    ],
    proof: ["pepsico", "disneyland-resort", "general-dynamics-aerospace", "frito-lay"],
    testimonial: byName("Rudy P."),
  },
  {
    slug: "federal-defense",
    path: "/markets/federal-defense",
    title: "Federal & Defense",
    tagline: "Mission-critical capability.",
    description: "Accountable execution for mission-critical public-sector facilities.",
    image: "/images/market-federal.webp",
    imageAlt: "The U.S. Capitol at sunrise reflected in the Capitol Reflecting Pool",
    metaTitle: "Federal & Defense Contractor | SAM, CAGE 6BTA7 | RAS",
    metaDescription:
      "Facility support, construction, emergency response, and OCONUS support for federal agencies and military installations. Active SAM, CAGE 6BTA7, CMMC Level 1, MBE.",
    intro: [
      "Federal agencies and military installations need a contractor that understands the mission. RAS supports federal, military, and defense clients with facility support, construction, emergency response, and expeditionary and OCONUS capability—delivered through a single point of accountability.",
      "We are contract-ready: active SAM registration (UEI TZGZZKMX8T44, CAGE 6BTA7), PIEE and SPRS registered, CMMC Level 1 with NIST 800-171 compliance planning, and an NMSDC-certified Minority Business Enterprise. Our past performance includes the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton.",
    ],
    highlights: ["SAM active.", "CAGE 6BTA7.", "CMMC Level 1.", "NMSDC MBE."],
    sectors: ["Local, State and Federal Government", "Aerospace & Defense"],
    divisions: [
      "/divisions/services",
      "/divisions/safety",
      "/divisions/strategic",
      "/divisions/support",
      "/divisions/sustainables",
    ],
    evidence: {
      "/divisions/services": {
        basis: "Core capability",
        quote:
          "Facility Support Services — O&M, repairs, renovations, sustainment & facility operations support",
        source: CAPABILITY,
      },
      "/divisions/safety": {
        basis: "Federal registration",
        quote:
          "OSHA 10 & 30 · HAZWOPER 40 · Confined Space · TWIC Credential Holders · CPR / First Aid AED · FEMA Incident Mgmt Training",
        source: CAPABILITY,
      },
      "/divisions/strategic": {
        basis: "Federal registration",
        quote:
          "Active SAM Registration · PIEE Registered · SPRS Registered · NIST 800-171 Compliance Planning · CMMC Level 1",
        source: CAPABILITY,
      },
      "/divisions/support": {
        basis: "Core capability",
        quote:
          "Expeditionary & OCONUS Support — Remote, contingency, expeditionary and international support",
        source: CAPABILITY,
      },
      "/divisions/sustainables": {
        basis: "Past performance",
        quote:
          "United States Marine Corps — Stormwater Infrastructure Program, Asset Inventory, Master Planning & Design — Camp Pendleton",
        source: CAPABILITY,
      },
    },
    capabilities: [
      "Facility support services & sustainment",
      "Construction & renovation",
      "Emergency response & disaster recovery",
      "Expeditionary & OCONUS support",
      "Stormwater infrastructure & master planning",
      "Program & project management",
    ],
    proof: ["usmc-camp-pendleton", "general-dynamics-aerospace"],
    testimonial: byName("Tom J."),
    showRegistrations: true,
  },
  {
    slug: "infrastructure",
    path: "/markets/infrastructure",
    title: "Infrastructure",
    tagline: "Building stronger communities.",
    description: "Resilient water systems, civil work, and rapid field response.",
    image: "/images/market-infrastructure.jpg",
    imageAlt: "Aerial view of a hydroelectric dam releasing water through its spillway",
    metaTitle: "Civil, Utility & Water Infrastructure | Right Angle Solutions",
    metaDescription:
      "Civil and utility infrastructure, stormwater and water systems, pump stations, pipelines, and infrastructure failure response—from site work to emergency repair.",
    intro: [
      "Stormwater networks, water and sewer lines, pump stations, and underground utilities are the backbone of every community and installation. RAS builds, inspects, maintains, and restores them—from site work and grading to CCTV pipeline inspection and repair.",
      "When infrastructure fails, our 24/7/365 emergency response team mobilizes for infrastructure failure response and disaster recovery, with confined space–qualified crews for vaults, lift stations, and stormwater systems.",
    ],
    highlights: ["Civil & utility.", "Stormwater.", "Pipelines.", "Rapid response."],
    sectors: [
      "Local, State and Federal Government",
      "Commercial & Industrial",
      "Warehousing & Logistics",
    ],
    divisions: ["/divisions/sustainables", "/divisions/specialty", "/divisions/safety"],
    evidence: {
      "/divisions/sustainables": {
        basis: "Core capability",
        quote:
          "Stormwater & Water Systems — Drainage, stormwater management, pump stations, pipelines",
        source: CAPABILITY,
      },
      "/divisions/specialty": {
        basis: "Core capability",
        quote:
          "Civil & Utility Infrastructure — Site work, utility systems, underground utilities, earthwork, grading",
        source: CAPABILITY,
      },
      "/divisions/safety": {
        basis: "Core capability",
        quote:
          "Emergency Response — 24/7/365 response, disaster recovery, infrastructure failure response",
        source: CAPABILITY,
      },
    },
    capabilities: [
      "Site work, earthwork & grading",
      "Underground utilities & utility systems",
      "Drainage, stormwater & pump stations",
      "CCTV pipeline inspection & repair",
      "Confined space entry & rescue",
      "Infrastructure failure response",
    ],
    proof: ["usmc-camp-pendleton", "disneyland-resort"],
    testimonial: byName("Glenn R."),
  },
  {
    slug: "sustainability",
    path: "/markets/sustainability",
    title: "Sustainability",
    tagline: "Resilient solutions for the future.",
    description: "Cleaner energy, protected water, and compliance that lasts.",
    image: "/images/market-sustainability.jpg",
    imageAlt: "Rows of solar panels across a utility-scale photovoltaic array",
    metaTitle: "EV Charging, Water & Environmental Services | RAS",
    metaDescription:
      "Design-build EV charging programs, stormwater and water conservation, remediation, and environmental compliance that build resilient, sustainable operations.",
    intro: [
      "Resilience starts with protecting critical resources. RAS helps organizations electrify, conserve, and comply—from a $7.2 million design-build EV charging infrastructure program across multiple Frito-Lay manufacturing sites to stormwater programs and water systems that protect watersheds.",
      "Paired with program management and lifecycle planning, we help clients reduce waste, extend asset life, and build operations ready for what’s next.",
    ],
    highlights: ["EV charging.", "Water stewardship.", "Remediation.", "Compliance."],
    sectors: [
      "Commercial & Industrial",
      "Automotive Manufacturing",
      "Local, State and Federal Government",
      "Amusement & Novel Venues",
    ],
    divisions: ["/divisions/sustainables", "/divisions/strategic"],
    evidence: {
      "/divisions/sustainables": {
        basis: "Past performance",
        quote:
          "Frito-Lay — Design-Build EV Charging Infrastructure Program Across Multiple Manufacturing Sites",
        source: CAPABILITY,
      },
      "/divisions/strategic": {
        basis: "Brand positioning",
        quote: "Planning for continuity. Designing for resilience.",
        source: LANDING,
      },
    },
    capabilities: [
      "Design-build EV charging programs",
      "Water use, reuse & conservation",
      "Clean Water Act / NPDES compliance",
      "Remediation & waste management",
      "Lifecycle & capital planning",
      "Multi-site program management",
    ],
    proof: ["frito-lay", "usmc-camp-pendleton"],
  },
];

export const marketBySlug = Object.fromEntries(
  markets.map((market) => [market.slug, market]),
) as Record<string, Market>;

export function getMarket(slug: string): Market {
  const market = marketBySlug[slug];
  if (!market) throw new Error(`Unknown market slug: ${slug}`);
  return market;
}

/** Markets a division serves — the inverse of `market.divisions`. */
export function marketsForDivision(path: DivisionPath): Market[] {
  return markets.filter((market) => market.divisions.includes(path));
}
