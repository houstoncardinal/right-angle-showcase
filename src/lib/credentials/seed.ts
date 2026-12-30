/**
 * Starting credentials, written once into Supabase by
 * docs/supabase/credentials.sql (generated from this file by
 * scripts/credentials-sql.ts). The website never reads this file: after the
 * SQL runs, /admin › Credentials is the only source of truth.
 *
 * Used only by the SQL generator, the tests and the local-development
 * preview (before the SQL has been run). Unknown fields stay blank.
 */
import type { AdminCredential, Category, PlacementKey, VerificationStatus } from "./model";

export type SeedCredential = {
  slug: string;
  category: Category;
  name: string;
  shortLabel?: string;
  issuer?: string;
  state?: string;
  number?: string;
  classifications?: string[];
  description?: string;
  issueDate?: string;
  expirationDate?: string;
  icon?: string;
  logoUrl?: string;
  logoAlt?: string;
  verifyUrl?: string;
  isFeatured?: boolean;
  showNumber?: boolean;
  placements: PlacementKey[];
  verification: VerificationStatus;
  source?: string;
  notes?: string;
  /** Shown on the website (default true). */
  published?: boolean;
};

/** The federal band (and compact summaries) as it is on the site today. */
const SUMMARIES: PlacementKey[] = [
  "summary_home",
  "summary_capabilities",
  "summary_government",
  "summary_capability_pages",
  "summary_contact",
];
const VERIFIED_SOURCE = "Verified by RAS (credentials brief)";
const CAP_STATEMENT = "RAS capability statement";
const SAM_SOURCE = "SAM.gov via SBA Small Business Search (profile updated 09/16/2026)";
const CSLB_SOURCE = "CSLB license detail (checked 12/23/2026)";
const NAICS_NOTE =
  "From the RAS capability statement; confirmed by RAS and shown on the website (12/23/2026). Not in the SAM.gov record yet: add it in SAM.gov so the two match.";

const license = (
  slug: string,
  state: string,
  issuer: string,
  number: string,
  classifications: string[],
  dates: { issued?: string; expires: string },
  name = `${state} Contractor License`,
  extra: Partial<SeedCredential> = {},
): SeedCredential => ({
  slug,
  category: "contractor_license",
  name,
  shortLabel: `${state} ${/registration/i.test(name) ? "Registration" : "License"}`,
  issuer,
  state,
  number,
  classifications,
  ...(dates.issued ? { issueDate: dates.issued } : {}),
  expirationDate: dates.expires,
  icon: "hard-hat",
  placements: ["wcu_licenses"],
  verification: "verified",
  source: VERIFIED_SOURCE,
  ...extra,
});

const naics = (code: string, title: string, inSam: boolean, description = ""): SeedCredential => ({
  slug: `naics-${code}`,
  category: "naics",
  name: title,
  number: code,
  icon: "hash",
  ...(description ? { description } : {}),
  placements: ["wcu_naics", "summary_capabilities"],
  verification: "verified",
  source: inSam ? SAM_SOURCE : `${CAP_STATEMENT}, confirmed by RAS (12/23/2026)`,
  ...(inSam ? {} : { notes: NAICS_NOTE }),
});

const training = (
  slug: string,
  name: string,
  shortLabel: string,
  icon: string,
  extra: Partial<SeedCredential> = {},
): SeedCredential => ({
  slug,
  category: "training",
  name,
  shortLabel,
  icon,
  placements: ["wcu_safety", ...SUMMARIES],
  verification: "needs_confirmation",
  source: CAP_STATEMENT,
  ...extra,
});

export const SEED_CREDENTIALS: SeedCredential[] = [
  /* Featured row, in this order. */
  {
    slug: "sam-registration",
    category: "government_registration",
    name: "SAM.gov Registration",
    shortLabel: "SAM.gov Active",
    issuer: "SAM.gov",
    description: "Active registration in the System for Award Management.",
    expirationDate: "2027-09-16",
    icon: "landmark",
    isFeatured: true,
    placements: ["wcu_government", ...SUMMARIES],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },
  {
    slug: "cage-code",
    category: "government_registration",
    name: "CAGE Code",
    shortLabel: "CAGE",
    issuer: "SAM.gov",
    number: "6BTA7",
    description: "Commercial and Government Entity code.",
    icon: "building",
    isFeatured: true,
    placements: ["wcu_government", ...SUMMARIES, "footer"],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },
  license(
    "ca-cslb-946386",
    "California",
    "Contractors State License Board (CSLB)",
    "946386",
    [
      "A General Engineering",
      "B General Building",
      "C-36 Plumbing",
      "C-42 Sanitation System",
      "HAZ Hazardous Substances Removal certification",
    ],
    { issued: "2010-04-27", expires: "2028-04-30" },
    "California Contractor License",
    {
      shortLabel: "California CSLB",
      isFeatured: true,
      placements: ["wcu_licenses", ...SUMMARIES, "footer"],
    },
  ),
  {
    slug: "nmsdc-mbe",
    category: "certification",
    name: "NMSDC MBE Certified",
    shortLabel: "NMSDC MBE",
    issuer: "National Minority Supplier Development Council (NMSDC)",
    description: "Certified Minority Business Enterprise.",
    icon: "award",
    isFeatured: true,
    placements: ["wcu_identifiers", ...SUMMARIES],
    verification: "verified",
    source: "SBA Small Business Search: non-federal certifications",
  },
  {
    slug: "cmmc-level-1",
    category: "compliance",
    name: "CMMC Level 1",
    shortLabel: "CMMC Level 1",
    description: "Cybersecurity Maturity Model Certification, Level 1.",
    icon: "lock",
    isFeatured: true,
    placements: ["wcu_government", ...SUMMARIES],
    verification: "needs_confirmation",
    source: CAP_STATEMENT,
  },
  training("osha-10-30", "OSHA 10 & 30", "OSHA 10 & 30", "shield-check", { isFeatured: true }),

  /* Government ready. */
  {
    slug: "uei",
    category: "government_registration",
    name: "Unique Entity ID (UEI)",
    shortLabel: "UEI",
    issuer: "SAM.gov",
    number: "TZGZZKMX8T44",
    icon: "id-card",
    placements: ["wcu_government", ...SUMMARIES, "footer"],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },
  {
    slug: "piee-registered",
    category: "government_registration",
    name: "PIEE Registered",
    shortLabel: "PIEE",
    description: "Procurement Integrated Enterprise Environment.",
    icon: "badge-check",
    placements: ["wcu_government", ...SUMMARIES],
    verification: "needs_confirmation",
    source: CAP_STATEMENT,
  },
  {
    slug: "sprs-registered",
    category: "government_registration",
    name: "SPRS Registered",
    shortLabel: "SPRS",
    description: "Supplier Performance Risk System.",
    icon: "badge-check",
    placements: ["wcu_government", ...SUMMARIES],
    verification: "needs_confirmation",
    source: CAP_STATEMENT,
  },
  {
    slug: "nist-800-171-planning",
    category: "compliance",
    name: "NIST 800-171 Compliance Planning",
    shortLabel: "NIST 800-171 Compliance Planning",
    icon: "lock",
    placements: ["wcu_government", ...SUMMARIES],
    verification: "needs_confirmation",
    source: CAP_STATEMENT,
  },

  /* Contractor licenses and registrations, by state. */
  license(
    "az-roc-319319",
    "Arizona",
    "Arizona Registrar of Contractors (ROC)",
    "319319",
    ["A General Engineering"],
    { issued: "2018-04-25", expires: "2028-04-30" },
  ),
  license(
    "az-roc-319322",
    "Arizona",
    "Arizona Registrar of Contractors (ROC)",
    "319322",
    ["B-1 General Commercial"],
    { issued: "2018-04-25", expires: "2028-04-30" },
  ),
  license(
    "az-roc-319321",
    "Arizona",
    "Arizona Registrar of Contractors (ROC)",
    "319321",
    ["C-37 Plumbing"],
    { issued: "2018-04-25", expires: "2028-04-30" },
  ),
  license(
    "la-lslbc-cl-75636",
    "Louisiana",
    "Louisiana State Licensing Board for Contractors",
    "CL.75636",
    ["Building Construction"],
    { issued: "2023-01-23", expires: "2029-01-23" },
  ),
  license(
    "or-ccb-220911",
    "Oregon",
    "Oregon Construction Contractors Board (CCB)",
    "220911",
    ["Commercial General Contractor Level 1"],
    { expires: "2028-05-17" },
  ),
  license(
    "wa-lni-rightas820jd",
    "Washington",
    "Washington State Department of Labor & Industries (L&I)",
    "RIGHTAS820JD",
    ["General construction contractor"],
    { issued: "2018-04-05", expires: "2028-06-28" },
  ),
  license(
    "id-dopl-rce-47265",
    "Idaho",
    "Idaho Division of Occupational and Professional Licenses (DOPL)",
    "RCE-47265",
    ["General Contractor Registration"],
    { expires: "2028-04-02" },
    "Idaho Contractor Registration",
  ),
  license(
    "ne-44257-26",
    "Nebraska",
    "",
    "44257-26",
    [],
    { expires: "2027-10-06" },
    "Nebraska Contractor Registration",
  ),
  {
    slug: "ca-dir-public-works",
    category: "government_registration",
    name: "California Public Works Contractor Registration (DIR)",
    shortLabel: "California DIR Public Works",
    issuer: "California Department of Industrial Relations (DIR)",
    state: "California",
    number: "PWCR 2000019866",
    issueDate: "2026-09-23",
    expirationDate: "2028-06-30",
    icon: "landmark",
    placements: ["wcu_licenses"],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },
  {
    slug: "licensed-bonded-insured",
    category: "coverage",
    name: "Licensed, bonded and insured",
    shortLabel: "Licensed, bonded and insured",
    icon: "shield-check",
    showNumber: false,
    placements: ["wcu_licenses"],
    verification: "verified",
    source: CSLB_SOURCE,
    notes:
      "CSLB shows an active contractor's bond and workers' compensation insurance (policy through 08/15/2027).",
  },
  {
    slug: "bonding-capacity",
    category: "coverage",
    name: "Bonding capacity",
    shortLabel: "Bonding capacity",
    number: "$3,000,000",
    classifications: [
      "Construction: $3,000,000 per contract",
      "Construction: $3,000,000 aggregate",
      "Service: $3,000,000 per contract",
      "Service: $3,000,000 aggregate",
    ],
    description:
      "$3,000,000 per contract and $3,000,000 aggregate, for both construction and service contracts.",
    icon: "shield-check",
    placements: [
      "wcu_licenses",
      "summary_home",
      "summary_government",
      "summary_contact",
      "summary_capability_pages",
    ],
    verification: "verified",
    source: "SBA Small Business Search profile, bonding levels (checked 12/23/2026)",
    notes:
      "From the SBA listing: construction and service bonding levels, per contract and aggregate. Update the number and description together if the surety changes the limits.",
  },

  /* Safety and training. */
  training("hazwoper-40", "HAZWOPER 40", "HAZWOPER 40", "biohazard"),
  training("confined-space", "Confined Space", "Confined Space", "life-buoy"),
  training("twic", "TWIC Credential Holders", "TWIC", "id-card", {
    logoUrl: "/images/badges/twic-seal.png",
    logoAlt: "TWIC — Transportation Worker Identification Credential",
    placements: ["wcu_safety", ...SUMMARIES, "logo_strip", "menu_badges"],
  }),
  training("cpr-first-aid-aed", "CPR / First Aid / AED", "CPR / First Aid / AED", "heart-pulse"),
  training(
    "fema-incident-management",
    "FEMA Incident Management Training",
    "FEMA Incident Management",
    "siren",
  ),
  {
    slug: "national-safety-council",
    category: "membership",
    name: "National Safety Council",
    shortLabel: "National Safety Council",
    logoUrl: "/images/badges/nsc.svg",
    logoAlt: "National Safety Council",
    icon: "users",
    placements: ["wcu_safety", "logo_strip", "menu_badges"],
    verification: "needs_confirmation",
    source: CAP_STATEMENT,
  },
  {
    slug: "bcsp",
    category: "membership",
    name: "Board of Certified Safety Professionals (BCSP)",
    shortLabel: "BCSP",
    logoUrl: "/images/badges/bcsp.png",
    logoAlt: "BCSP — Board of Certified Safety Professionals",
    icon: "users",
    placements: ["wcu_safety", "logo_strip", "menu_badges"],
    verification: "needs_confirmation",
    source: CAP_STATEMENT,
  },
  {
    slug: "isnetworld",
    category: "membership",
    name: "ISNetworld Member Contractor",
    shortLabel: "ISNetworld",
    logoUrl: "/images/badges/isnetworld-member-contractor.png",
    logoAlt: "ISNetworld member contractor",
    icon: "users",
    placements: ["wcu_safety", "logo_strip", "menu_badges"],
    verification: "needs_confirmation",
    source: CAP_STATEMENT,
  },

  /* Industry associations, added at RAS's request (12/29/2026): the logo strip
     and Why Choose Us › Certifications & Identifiers. */
  ...(
    [
      [
        "ccpia",
        "Certified Commercial Property Inspectors Association (CCPIA)",
        "CCPIA",
        "ccpia.png",
      ],
      ["aia", "The American Institute of Architects (AIA)", "AIA", "aia.svg"],
      ["seia", "Solar Energy Industries Association (SEIA)", "SEIA", "seia.png"],
      ["wef", "Water Environment Federation (WEF)", "WEF", "wef.svg"],
    ] as const
  ).map(([slug, name, shortLabel, file]): SeedCredential => ({
    slug,
    category: "membership",
    name,
    shortLabel,
    logoUrl: `/images/badges/${file}`,
    logoAlt: name,
    icon: "users",
    placements: ["wcu_identifiers", "logo_strip"],
    verification: "needs_confirmation",
    source: "Requested by RAS for the logo strip (12/29/2026)",
  })),

  /* Certifications and identifiers. */
  {
    slug: "minority-owned-small-business",
    category: "business_classification",
    name: "Minority-owned small business",
    shortLabel: "Minority-owned small business",
    icon: "users",
    showNumber: false,
    placements: ["wcu_identifiers"],
    verification: "verified",
    source: VERIFIED_SOURCE,
    notes: "self-certified in SAM.gov",
  },
  {
    slug: "asian-pacific-american-owned",
    category: "business_classification",
    name: "Asian-Pacific American-owned business",
    shortLabel: "Asian-Pacific American-owned",
    description: "Self-certified in SAM.gov.",
    icon: "users",
    showNumber: false,
    placements: ["wcu_identifiers"],
    verification: "verified",
    source: SAM_SOURCE,
  },
  {
    slug: "cdph-trauma-scene",
    category: "certification",
    name: "Trauma Scene Waste Management Practitioner",
    shortLabel: "Trauma Scene Waste Practitioner",
    issuer: "California Department of Public Health (CDPH)",
    state: "California",
    number: "TSW 683",
    icon: "biohazard",
    placements: ["wcu_identifiers"],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },
  {
    slug: "usdot",
    category: "government_registration",
    name: "USDOT Number",
    shortLabel: "USDOT",
    number: "2810688",
    icon: "truck",
    placements: ["wcu_identifiers", ...SUMMARIES, "footer"],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },
  {
    slug: "mc-number",
    category: "government_registration",
    name: "Motor Carrier (MC) Number",
    shortLabel: "MC",
    number: "78899",
    icon: "truck",
    placements: ["wcu_identifiers", ...SUMMARIES, "footer"],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },
  {
    slug: "epa-id",
    category: "government_registration",
    name: "EPA ID Number",
    shortLabel: "EPA ID",
    number: "CAR000276337",
    icon: "leaf",
    placements: ["wcu_identifiers", ...SUMMARIES, "footer"],
    verification: "verified",
    source: VERIFIED_SOURCE,
  },

  /* NAICS codes. */
  naics("236220", "Commercial and Institutional Building Construction", true, "Primary NAICS code"),
  naics("236210", "Industrial Building Construction", true),
  naics("237110", "Water and Sewer Line and Related Structures Construction", true),
  naics(
    "237990",
    "Other Heavy and Civil Engineering Construction",
    true,
    "Also listed under the size standard exception for dredging and surface cleanup activities.",
  ),
  naics("238110", "Poured Concrete Foundation and Structure Contractors", true),
  naics("238160", "Roofing Contractors", true),
  naics("238190", "Other Foundation, Structure, and Building Exterior Contractors", true),
  naics("238210", "Electrical Contractors and Other Wiring Installation Contractors", true),
  naics("238220", "Plumbing, Heating, and Air-Conditioning Contractors", true),
  naics("238290", "Other Building Equipment Contractors", true),
  naics(
    "238990",
    "All Other Specialty Trade Contractors",
    true,
    "Also listed under the size standard exception for building and property specialty trade services.",
  ),
  naics("541620", "Environmental Consulting Services", true),
  naics("541990", "All Other Professional, Scientific, and Technical Services", true),
  naics("561210", "Facilities Support Services", true),
  naics("561790", "Other Services to Buildings and Dwellings", true),
  naics(
    "562910",
    "Remediation Services",
    true,
    "Also listed under the size standard exception for environmental remediation services.",
  ),
  naics(
    "811310",
    "Commercial and Industrial Machinery and Equipment (except Automotive and Electronic) Repair and Maintenance",
    true,
  ),
  naics("561990", "All Other Support Services", false),
  naics("237310", "Highway, Street, and Bridge Construction", false),
  naics("562998", "All Other Miscellaneous Waste Management Services", false),
];

/** The seed as full records (local preview and tests), published, in seed order. */
export function seedAsAdmin(now = new Date().toISOString()): AdminCredential[] {
  return SEED_CREDENTIALS.map((seed, index) => ({
    id: `preview-${seed.slug}`,
    slug: seed.slug,
    category: seed.category,
    name: seed.name,
    shortLabel: seed.shortLabel ?? "",
    issuer: seed.issuer ?? "",
    state: seed.state ?? "",
    number: seed.number ?? "",
    classifications: seed.classifications ?? [],
    description: seed.description ?? "",
    issueDate: seed.issueDate ?? null,
    expirationDate: seed.expirationDate ?? null,
    icon: seed.icon ?? "",
    logoUrl: seed.logoUrl ?? "",
    logoAlt: seed.logoAlt ?? "",
    verifyUrl: seed.verifyUrl ?? "",
    isFeatured: seed.isFeatured ?? false,
    showNumber: seed.showNumber ?? true,
    showExpiration: false,
    hideWhenExpired: true,
    sortOrder: (index + 1) * 10,
    updatedAt: now,
    createdAt: now,
    isPublished: seed.published ?? true,
    deletedAt: null,
    placements: seed.placements.map((key) => ({ key, sortOrder: (index + 1) * 10 })),
    private: {
      verificationStatus: seed.verification,
      source: seed.source ?? "",
      lastVerifiedAt: seed.verification === "verified" ? now : null,
      internalNotes: seed.notes ?? "",
      documentPath: "",
    },
  }));
}
