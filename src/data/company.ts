/**
 * Facts from the RAS Capability Statement, supplied by Right Angle Solutions.
 *
 * Licenses, registrations, certifications, training and NAICS codes are NOT
 * here: they live in Supabase and are edited in /admin › Credentials (see
 * src/lib/credentials), so the website always shows the current records.
 */

import { HQ_ADDRESS, INFO_EMAIL, OFFICE_PHONE, OFFICE_TEL } from "./contact";
import type { DivisionPath } from "./site";

export const capabilityStatement = {
  headline: "Mission-critical facilities, infrastructure & operational support",
  disciplines: [
    "Construction",
    "Operations & Maintenance",
    "Emergency Response",
    "OCONUS Capability",
  ],
  supporting:
    "Supporting federal agencies, military installations, critical infrastructure, industrial facilities, and high-consequence operational environments.",
  motto: [
    "Understand the mission.",
    "Remove obstacles.",
    "Execute with precision.",
    "Deliver results.",
  ],
  introduction: [
    "Right Angle Solutions, Inc. (RAS) is a mission-focused facilities, infrastructure, construction, and operational support contractor specializing in high-trust, high-consequence environments where operational continuity, responsiveness, and execution are critical.",
    "RAS supports federal, military, utility, industrial, and commercial clients through a combination of self-performed services, broad technical expertise, and disciplined project execution. We are structured to rapidly assess complex challenges, mobilize resources, and execute solutions in active operational environments where safety, schedule, and mission success cannot be compromised.",
    "Built for environments where timelines are compressed, information is incomplete, and failure carries real consequences, RAS excels in the assessment, coordination, and execution of complex facility, infrastructure, maintenance, construction, and operational requirements. Our teams routinely perform work in active manufacturing facilities, distribution centers, utility systems, government installations, and mission-critical environments where operations must continue while work is performed.",
    "Unlike traditional contractors focused on a single trade, RAS approaches every challenge from a mission perspective. We evaluate operational impacts, stakeholder requirements, safety considerations, schedule constraints, regulatory obligations, and long-term consequences to identify root causes and execute lasting solutions.",
    "Whether restoring critical infrastructure, supporting installation operations, managing multi-site programs, responding to emergency events, or executing complex construction projects, RAS remains focused on one objective: understand the mission, remove obstacles, execute with precision, and deliver results.",
  ],
} as const;

/** Company information block. */
export const companyInfo = {
  address: HQ_ADDRESS,
  /**
   * Government contracting point of contact ("POC") — the company's direct
   * lines, not an individual (per the client: "remove Duane's information;
   * put POC direct"). Always spelled out on the site, with "POC" in brackets
   * for contracting officers who look for it.
   */
  pointOfContact: {
    title: "Government Contracting",
    label: "Direct point of contact (POC)",
    email: INFO_EMAIL,
    phone: OFFICE_PHONE,
    tel: OFFICE_TEL,
  },
  website: "www.rightanglesolutionsinc.com",
} as const;

/** The eight core capabilities, in capability-statement order (full pages in ./capabilities). */
export {
  capabilities as coreCapabilities,
  type Capability as CoreCapability,
} from "./capabilities";

/** "Why federal clients choose RAS." */
export const federalReasons = [
  "Mission-First Execution",
  "Rapid Mobilization of Labor, Equipment & Resources",
  "Self-Performed Work & Coordination",
  "Active Facility & High-Consequence Environment Expertise",
  "Single Point of Accountability",
  "Safety-Driven Operations",
  "24/7/365 Response Capability",
  "OCONUS & Nationwide Deployment Capability",
] as const;

export type PastPerformance = {
  id: string;
  client: string;
  scope: string;
  metric: { value: string; label: string };
  image: string;
  /** A second photo of the same kind of work: proof cards show both, split on the diagonal. */
  secondImage: string;
  /** Divisions whose work this engagement demonstrates. */
  divisions: DivisionPath[];
};

/**
 * Past performance — proven results from the capability statement. Client
 * names and contract values are intentionally not published on the website.
 */
export const pastPerformance: PastPerformance[] = [
  {
    id: "theme-park-resort",
    client: "Major Theme Park & Resort",
    scope:
      "Facility Operations, Infrastructure Management, Emergency Response, Water Systems & Special Projects",
    metric: { value: "13+", label: "Years with our longest-standing client" },
    image: "/images/field/venue-night-washdown.jpg",
    secondImage: "/images/field/bypass-pump-night.jpg",
    divisions: [
      "/divisions/specialty",
      "/divisions/services",
      "/divisions/safety",
      "/divisions/sustainables",
      "/divisions/support",
    ],
  },
  {
    id: "food-beverage-programs",
    client: "Global Food & Beverage Manufacturer",
    scope:
      "Nationwide Facility Operations, Maintenance, Construction Services & Multi-Site Programs",
    metric: { value: "Nationwide", label: "Multi-site program" },
    image: "/images/field/pump-skid-crew.jpg",
    secondImage: "/images/field/ras-fleet.jpg",
    divisions: ["/divisions/services", "/divisions/strategic", "/divisions/support"],
  },
  {
    id: "federal-stormwater",
    client: "Federal Military Installation",
    scope: "Stormwater Infrastructure Program, Asset Inventory, Master Planning & Design",
    metric: { value: "Federal", label: "Government experience" },
    image: "/images/ras/water-stormwater.jpg",
    secondImage: "/images/field/storm-drain-inlet.jpg",
    divisions: ["/divisions/sustainables", "/divisions/strategic"],
  },
  {
    id: "ev-charging-program",
    client: "National Snack Food Manufacturer",
    scope: "Design-Build EV Charging Infrastructure Program Across Multiple Manufacturing Sites",
    metric: { value: "Multi-site", label: "Design-build program" },
    image: "/images/field/guardrails-charging.jpg",
    secondImage: "/images/field/forklift-charging.jpg",
    divisions: ["/divisions/sustainables", "/divisions/strategic", "/divisions/specialty"],
  },
  {
    id: "aerospace-design-build",
    client: "Aerospace Manufacturer",
    scope:
      "Design-Build Facility Improvements, Tenant Improvements & Construction Management Services",
    metric: { value: "Trusted", label: "Aerospace partner" },
    image: "/images/field/distribution-center-interior.jpg",
    secondImage: "/images/field/concrete-crew.jpg",
    divisions: ["/divisions/services", "/divisions/specialty"],
  },
];

export const getPastPerformance = (id: string) => {
  const item = pastPerformance.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown past performance: ${id}`);
  return item;
};

export const pastPerformanceFor = (path: DivisionPath) =>
  pastPerformance.filter((item) => item.divisions.includes(path));

/**
 * Which division page each NAICS code belongs to (site structure only: the
 * codes shown, and their titles, come from /admin › Credentials).
 */
export const naicsDivision: Record<string, DivisionPath> = {
  "236220": "/divisions/services",
  "236210": "/divisions/services",
  "237110": "/divisions/sustainables",
  "237990": "/divisions/specialty",
  "238110": "/divisions/specialty",
  "238160": "/divisions/services",
  "238190": "/divisions/specialty",
  "238210": "/divisions/services",
  "238220": "/divisions/services",
  "238290": "/divisions/services",
  "238990": "/divisions/specialty",
  "541620": "/divisions/sustainables",
  "541990": "/divisions/strategic",
  "561210": "/divisions/services",
  "561790": "/divisions/services",
  "562910": "/divisions/sustainables",
  "811310": "/divisions/services",
  // On the capability statement; shown only once added to SAM.gov.
  "561990": "/divisions/support",
  "237310": "/divisions/specialty",
  "562998": "/divisions/sustainables",
};

/** The capability statement's closing figures. */
export const headlineFigures = [
  { value: "17+", label: "Years of proven performance" },
  { value: "13+", label: "Years with our longest-standing client" },
  { value: "Nationwide", label: "Deployment capability" },
  { value: "24/7/365", label: "Emergency response & support" },
] as const;

/** Special equipment and materials, as described on the RAS SBA profile. */
export const specialEquipment = {
  summary:
    "RAS maintains specialized commercial and industrial equipment supporting facility operations, infrastructure construction, utility maintenance, environmental response, and emergency services.",
  items: [
    "Portable power generation",
    "Pumping and dewatering systems",
    "Material handling equipment",
    "Welding and fabrication equipment",
    "Compressed air systems",
    "Specialized field tools",
  ],
  outcome: "rapid mobilization, self-performance, and reliable execution of complex projects",
};
