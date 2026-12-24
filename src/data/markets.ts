/**
 * Markets served by Right Angle Solutions, Inc.® — the four markets from the
 * RAS landing page.
 *
 * Markets are not paired with individual divisions: every market is served by
 * all six. Only add a division ↔ market pairing when the owner explicitly
 * asks for it.
 */
import { testimonials } from "./content";
import type { MarketPath } from "./site";

export type MarketImage = {
  src: string;
  alt: string;
  /** CSS object-position used when the photo is cropped (default centre). */
  focus?: string;
};

export type Market = {
  slug: string;
  path: MarketPath;
  title: string;
  tagline: string;
  /** One-line summary used on cards. */
  description: string;
  /**
   * The description split into phrases that never break inside, so the
   * overview headline wraps between ideas ("civil work," stays together).
   * Joined with spaces they must equal `description`.
   */
  headline: string[];
  /**
   * Market cards: a one-line summary and one highly relevant photo, plus the
   * two photos the diagonal market strip shows together (both specific to
   * the market's work).
   */
  card: { summary: string; image: MarketImage; photos: [MarketImage, MarketImage] };
  image: string;
  imageAlt: string;
  /** A second photo for the page's overview — never the same as the hero. */
  overview: MarketImage;
  metaTitle: string;
  metaDescription: string;
  /** Second line of the page's H1, in search terms. */
  heading: string;
  intro: string[];
  highlights: string[];
  /** Sector names — a subset of the published "Industries we serve". */
  sectors: string[];
  /** What RAS delivers in this market. */
  capabilities: string[];
  /** Past performance ids (see company.ts) that prove this market. */
  proof: string[];
  testimonial?: (typeof testimonials)[number] | undefined;
  showRegistrations?: boolean;
};

const byName = (name: string) => testimonials.find((testimonial) => testimonial.name === name);

export const markets: Market[] = [
  {
    slug: "commercial-industrial",
    path: "/markets/commercial-industrial",
    title: "Commercial & Industrial",
    tagline: "Keeping operations moving.",
    description: "Integrated facility solutions for demanding, always-on operations.",
    headline: ["Integrated facility", "solutions for", "demanding,", "always-on operations."],
    card: {
      summary: "Manufacturing, processing and industrial facility solutions.",
      image: {
        src: "/images/field/ras-truck-sunrise.jpg",
        alt: "An RAS service truck at an industrial processing facility at sunrise",
      },
      photos: [
        {
          src: "/images/field/ras-truck-sunrise.jpg",
          alt: "An RAS service truck at an industrial processing facility at sunrise",
        },
        {
          src: "/images/field/warehouse-dock-fans.jpg",
          alt: "Loading dock doors inside a busy distribution warehouse, with dock fans and safety bollards",
        },
      ],
    },
    image: "/images/field/ras-truck-sunrise.jpg",
    imageAlt: "An RAS service truck at an industrial processing facility at sunrise",
    overview: {
      src: "/images/field/plant-walkthrough.jpg",
      alt: "An RAS technician walking through an active industrial process facility",
    },
    metaTitle: "Commercial & Industrial Facility Services | RAS",
    heading: "Facility services for manufacturing, distribution & aerospace",
    metaDescription:
      "Industrial services, facility maintenance, MRO, construction and multi-site programs for commercial and industrial facilities—trusted by Fortune 50 clients.",
    intro: [
      "Downtime isn’t an option for manufacturing plants, distribution centers, aerospace facilities, and live venues. RAS keeps commercial and industrial facilities safe, compliant, and productive—with facility maintenance, MRO, industrial services and construction delivered inside active operations where the line keeps running while the work gets done.",
      "Our record speaks for itself: nationwide facility operations, maintenance, and construction programs for a global food and beverage manufacturer; more than 13 years of support at a major theme park resort; design-build improvements for an aerospace manufacturer; and a multi-site EV charging program across manufacturing plants.",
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
    capabilities: [
      "Facility maintenance, O&M & MRO",
      "General construction, renovation & tenant improvements",
      "Design-build & EPC facility improvements",
      "Multi-site program & construction management",
      "Live-venue & attraction projects",
      "24/7/365 emergency response",
    ],
    proof: [
      "food-beverage-programs",
      "theme-park-resort",
      "aerospace-design-build",
      "ev-charging-program",
    ],
    testimonial: byName("Rudy P."),
  },
  {
    slug: "federal-defense",
    path: "/markets/federal-defense",
    title: "Government & Defense",
    tagline: "Mission-critical capability.",
    description: "Accountable execution for mission-critical public-sector facilities.",
    headline: ["Accountable execution", "for mission-critical", "public-sector facilities."],
    card: {
      summary: "Supporting public infrastructure and mission-critical operations.",
      image: {
        src: "/images/field/night-crew-perimeter.jpg",
        alt: "An RAS crew reviewing work at night along a secured perimeter fence",
      },
      photos: [
        {
          src: "/images/field/night-crew-perimeter.jpg",
          alt: "An RAS crew reviewing work at night along a secured perimeter fence",
        },
        {
          src: "/images/field/crane-modular-building.jpg",
          alt: "A mobile crane setting a modular building unit into place beside an RAS trailer",
        },
      ],
    },
    image: "/images/field/crew-mobilization-walk.jpg",
    imageAlt: "An RAS crew in hard hats and RAS safety vests mobilizing on site",
    overview: {
      src: "/images/field/night-crew-perimeter.jpg",
      alt: "RAS crew members coordinating a night operation at a secured perimeter",
    },
    metaTitle: "Government & Defense: Base Operations Support | RAS",
    heading: "Base operations & facility support for federal installations",
    metaDescription:
      "Base operations support, facility sustainment, construction, range maintenance and emergency response for federal agencies and mission-critical facilities.",
    intro: [
      "Federal, state, and local agencies and military installations need a contractor that understands the mission. RAS supports government, military, and defense clients with base operations support, facility sustainment, construction, range maintenance and range operations, emergency response, and expeditionary and OCONUS capability for mission-critical facilities—delivered through a single point of accountability.",
      "We are contract-ready. Federal registrations and compliance include {{federal}}. RAS is an {{mbe_name}}. Our past performance includes a stormwater infrastructure program for a federal military installation.",
    ],
    highlights: ["{{!sam_active}}.", "CAGE {{!cage}}.", "{{!cmmc}}.", "{{!mbe}}."],
    sectors: ["Local, State and Federal Government", "Aerospace & Defense"],
    capabilities: [
      "Base operations support & facility sustainment",
      "Construction & renovation",
      "Emergency & disaster response",
      "Expeditionary, OCONUS & range operations support",
      "Stormwater infrastructure & master planning",
      "Program & project management",
    ],
    proof: ["federal-stormwater", "aerospace-design-build"],
    testimonial: byName("Tom J."),
    showRegistrations: true,
  },
  {
    slug: "infrastructure",
    path: "/markets/infrastructure",
    title: "Infrastructure",
    tagline: "Building stronger communities.",
    description: "Resilient water systems, civil work, and rapid field response.",
    headline: ["Resilient water systems,", "civil work,", "and rapid field response."],
    card: {
      summary: "Building and maintaining the essential systems that power our communities.",
      image: {
        src: "/images/field/grader-sitework.jpg",
        alt: "A motor grader shaping the subgrade for new site infrastructure",
      },
      photos: [
        {
          src: "/images/field/loader-asphalt-removal.jpg",
          alt: "A wheel loader clearing broken asphalt into a dump truck beneath high-voltage power lines",
        },
        {
          src: "/images/field/night-utility-work.jpg",
          alt: "A hydro-excavation truck and crew on underground utility work at night behind traffic control",
        },
      ],
    },
    image: "/images/field/treatment-plant-crane-lift.jpg",
    imageAlt:
      "A crane lift at a treatment plant as RAS crews stage equipment beside a clarifier tank",
    overview: {
      src: "/images/field/night-utility-work.jpg",
      alt: "An RAS utility crew working a roadway infrastructure job at night behind traffic control",
    },
    metaTitle: "Critical Infrastructure: Civil, Utility & Water | RAS",
    heading: "Critical, civil & utility infrastructure contractor",
    metaDescription:
      "Critical infrastructure support: civil and utility infrastructure, infrastructure maintenance, water and wastewater systems, pump stations and failure response.",
    intro: [
      "Water and wastewater systems, stormwater networks, water and sewer lines, pump stations, and underground utilities are the critical infrastructure behind every community and installation. RAS builds, inspects, maintains, and restores them—infrastructure support from site development and grading to utility maintenance and CCTV pipeline inspection and repair.",
      "When infrastructure fails, our 24/7/365 emergency response team mobilizes for infrastructure failure response and disaster response, with crews trained for confined space entry into vaults, lift stations, and stormwater systems.",
    ],
    highlights: ["Civil & utility.", "Water & wastewater.", "Pipelines.", "Rapid response."],
    sectors: [
      "Local, State and Federal Government",
      "Commercial & Industrial",
      "Warehousing & Logistics",
    ],
    capabilities: [
      "Site development, earthwork & grading",
      "Utility infrastructure & utility maintenance",
      "Water & wastewater systems",
      "Stormwater systems, pump & lift stations",
      "CCTV pipeline inspection & repair",
      "Confined space entry & rescue",
      "Critical infrastructure failure response",
    ],
    proof: ["federal-stormwater", "theme-park-resort"],
    testimonial: byName("William A."),
  },
  {
    slug: "sustainability",
    path: "/markets/sustainability",
    title: "Sustainability",
    tagline: "Resilient solutions for the future.",
    description: "Water reuse, wastewater management, cleaner energy, and compliance that lasts.",
    headline: [
      "Water reuse,",
      "wastewater management,",
      "cleaner energy,",
      "and compliance that lasts.",
    ],
    card: {
      summary: "Water, energy and resource solutions for a more resilient future.",
      image: {
        src: "/images/field/crew-sunrise-equipment.jpg",
        alt: "RAS crew members reviewing pump equipment at a treatment plant at sunrise",
      },
      photos: [
        {
          src: "/images/field/membrane-cassette.jpg",
          alt: "A technician beside a membrane filtration cassette at a water reuse plant",
        },
        {
          src: "/images/field/guardrails-charging.jpg",
          alt: "Electric vehicle chargers with protective guardrails from a design-build EV charging program",
        },
      ],
    },
    image: "/images/field/tank-catwalk.jpg",
    imageAlt: "An RAS technician on the catwalk of a treatment tank",
    overview: {
      src: "/images/field/membrane-lift-sky.jpg",
      alt: "A membrane filtration module lifted into place for a water reuse system",
    },
    metaTitle: "Environmental Services: Water Reuse & EV Charging | RAS",
    heading: "Environmental services, water reuse & EV charging",
    metaDescription:
      "Environmental services and remediation, wastewater management, water reuse, stormwater systems, design-build EV charging and environmental compliance.",
    intro: [
      "Resilience starts with protecting critical resources—and water comes first. RAS provides environmental services and environmental remediation, and helps organizations manage wastewater, put water reuse to work, and conserve what they draw, alongside stormwater programs that protect watersheds and a design-build EV charging program delivered across multiple manufacturing sites.",
      "Paired with program management and lifecycle planning, we help clients reduce waste, extend asset life, and build operations ready for what’s next.",
    ],
    highlights: ["Water reuse.", "Wastewater.", "EV charging.", "Compliance."],
    sectors: [
      "Commercial & Industrial",
      "Automotive Manufacturing",
      "Local, State and Federal Government",
      "Amusement & Novel Venues",
    ],
    capabilities: [
      "Wastewater management & discharge compliance",
      "Water reuse, recycling & conservation",
      "Design-build EV charging programs",
      "Clean Water Act / NPDES compliance",
      "Environmental remediation & waste management",
      "Lifecycle & capital planning",
    ],
    proof: ["ev-charging-program", "federal-stormwater"],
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
