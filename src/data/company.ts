/**
 * Facts from the RAS Capability Statement (RAS_Final_Capability_Statement.pdf),
 * supplied by Right Angle Solutions. Every figure, code and registration here
 * is transcribed from that document — edit it here and it updates sitewide.
 */

import type { DivisionPath } from "./site";

/** The downloadable capability statement (public/documents). */
export const CAPABILITY_STATEMENT_URL = "/documents/RAS-Capability-Statement.pdf";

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
    "RAS supports federal, military, utility, industrial, and commercial clients through a combination of self-performed services, multi-trade expertise, and disciplined project execution. We are structured to rapidly assess complex challenges, mobilize resources, and execute solutions in active operational environments where safety, schedule, and mission success cannot be compromised.",
    "Built for environments where timelines are compressed, information is incomplete, and failure carries real consequences, RAS excels in the assessment, coordination, and execution of complex facility, infrastructure, maintenance, construction, and operational requirements. Our teams routinely perform work in active manufacturing facilities, distribution centers, utility systems, government installations, and mission-critical environments where operations must continue while work is performed.",
    "Unlike traditional contractors focused on a single trade, RAS approaches every challenge from a mission perspective. We evaluate operational impacts, stakeholder requirements, safety considerations, schedule constraints, regulatory obligations, and long-term consequences to identify root causes and execute lasting solutions.",
    "Whether restoring critical infrastructure, supporting installation operations, managing multi-site programs, responding to emergency events, or executing complex construction projects, RAS remains focused on one objective: understand the mission, remove obstacles, execute with precision, and deliver results.",
  ],
} as const;

/** Company information block. */
export const companyInfo = {
  uei: "TZGZZKMX8T44",
  cage: "6BTA7",
  sam: "Active",
  classification: "Minority Business Enterprise (MBE)",
  cmmc: "Level 1",
  address: { street: "3818 East Coronado Street", city: "Anaheim", region: "CA", postal: "92807" },
  pointOfContact: {
    name: "Duane E. Cook",
    title: "Government Point of Contact",
    email: "dcook@rightanglesolutionsinc.com",
    phone: "(951) 532-8607",
    tel: "tel:9515328607",
  },
  website: "www.rightanglesolutionsinc.com",
} as const;

export const governmentIdentifiers = [
  { label: "UEI", value: companyInfo.uei },
  { label: "CAGE Code", value: companyInfo.cage },
  { label: "SAM Registration", value: companyInfo.sam },
  { label: "Business Classification", value: companyInfo.classification },
  { label: "CMMC Level", value: companyInfo.cmmc },
] as const;

/** The eight core capabilities, in capability-statement order (full pages in ./capabilities). */
export {
  capabilities as coreCapabilities,
  type Capability as CoreCapability,
} from "./capabilities";

/** "Why federal clients choose RAS." */
export const federalReasons = [
  "Mission-First Execution",
  "Rapid Mobilization of Labor, Equipment & Resources",
  "Multi-Trade Self Performance & Coordination",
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
  /** Divisions whose work this engagement demonstrates. */
  divisions: DivisionPath[];
};

/** Past performance — proven results, as listed on the capability statement. */
export const pastPerformance: PastPerformance[] = [
  {
    id: "disneyland-resort",
    client: "The Disneyland Resort",
    scope:
      "Facility Operations, Infrastructure Management, Emergency Response, Water Systems & Special Projects",
    metric: { value: "$22.6M+", label: "13+ years of support" },
    image: "/images/projects/disneyland-resort.jpg",
    divisions: [
      "/divisions/specialty",
      "/divisions/services",
      "/divisions/safety",
      "/divisions/sustainables",
      "/divisions/support",
    ],
  },
  {
    id: "pepsico",
    client: "PepsiCo",
    scope:
      "Nationwide Facility Operations, Maintenance, Construction Services & Multi-Site Programs",
    metric: { value: "$38M+", label: "Revenue generated" },
    image: "/images/projects/pepsico.jpg",
    divisions: ["/divisions/services", "/divisions/strategic", "/divisions/support"],
  },
  {
    id: "usmc-camp-pendleton",
    client: "United States Marine Corps",
    scope:
      "Stormwater Infrastructure Program, Asset Inventory, Master Planning & Design — Camp Pendleton",
    metric: { value: "Federal", label: "Government experience" },
    image: "/images/projects/camp-pendleton-stormwater.jpg",
    divisions: ["/divisions/sustainables", "/divisions/strategic"],
  },
  {
    id: "frito-lay",
    client: "Frito-Lay",
    scope: "Design-Build EV Charging Infrastructure Program Across Multiple Manufacturing Sites",
    metric: { value: "$7.2M", label: "Program value" },
    image: "/images/projects/ev-charging.jpg",
    divisions: ["/divisions/sustainables", "/divisions/strategic", "/divisions/specialty"],
  },
  {
    id: "general-dynamics-aerospace",
    client: "General Dynamics Aerospace",
    scope:
      "Design-Build Facility Improvements, Tenant Improvements & Construction Management Services",
    metric: { value: "Trusted", label: "Partner" },
    image: "/images/projects/gulfstream-long-beach.jpg",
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

export type Naics = { code: string; title: string; division: DivisionPath };

export const naicsCodes: Naics[] = [
  { code: "561210", title: "Facility Support Services", division: "/divisions/services" },
  {
    code: "237110",
    title: "Water & Sewer Line and Related Structures",
    division: "/divisions/sustainables",
  },
  {
    code: "238990",
    title: "All Other Specialty Trade Contractors",
    division: "/divisions/specialty",
  },
  {
    code: "236220",
    title: "Commercial & Institutional Building Construction",
    division: "/divisions/services",
  },
  { code: "562910", title: "Remediation Services", division: "/divisions/sustainables" },
  {
    code: "237990",
    title: "Other Heavy & Civil Engineering Construction",
    division: "/divisions/specialty",
  },
  { code: "561990", title: "All Other Support Services", division: "/divisions/support" },
  {
    code: "237310",
    title: "Highway, Street & Bridge Construction",
    division: "/divisions/specialty",
  },
  {
    code: "562998",
    title: "All Other Miscellaneous Waste Management Services",
    division: "/divisions/sustainables",
  },
  {
    code: "541990",
    title: "All Other Professional, Scientific & Technical Services",
    division: "/divisions/strategic",
  },
];

export const naicsFor = (path: DivisionPath) =>
  naicsCodes.filter((naics) => naics.division === path);

/** Certifications & compliance. */
export const credentials = [
  { short: "NMSDC", title: "MBE Certified" },
  { short: "OSHA", title: "10 & 30" },
  { short: "HAZWOPER", title: "40" },
  { short: "Confined", title: "Space" },
  { short: "TWIC", title: "Credential Holders" },
  { short: "CPR /", title: "First Aid AED" },
  { short: "FEMA", title: "Incident Mgmt Training" },
] as const;

/** Readable credential names, e.g. "OSHA 10 & 30". */
export const credentialNames = [
  "NMSDC MBE Certified",
  "OSHA 10 & 30",
  "HAZWOPER 40",
  "Confined Space",
  "TWIC Credential Holders",
  "CPR / First Aid AED",
  "FEMA Incident Management Training",
] as const;

/** Additional government registrations. */
export const governmentRegistrations = [
  "Active SAM Registration",
  "PIEE Registered",
  "SPRS Registered",
  "NIST 800-171 Compliance Planning",
  "CMMC Level 1",
] as const;

/** The capability statement's closing figures. */
export const headlineFigures = [
  { value: "13+", label: "Years supporting the Disneyland Resort" },
  { value: "$68M+", label: "Combined client program value" },
  { value: "Nationwide", label: "Deployment capability" },
  { value: "24/7/365", label: "Emergency response & support" },
] as const;
