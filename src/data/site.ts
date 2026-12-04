/**
 * Company facts and division content for Right Angle Solutions, Inc.®
 *
 * The six divisions are the six capabilities on the RAS landing page (Safety,
 * Services, Specialty, Strategic, Support, Sustainables). Division content is
 * grounded in the RAS Capability Statement (see ./company.ts) and the services
 * RAS has published; copy is for client review.
 */
import {
  BadgeCheck,
  Biohazard,
  Building2,
  CalendarDays,
  ChartLine,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  Cog,
  Construction,
  DraftingCompass,
  Droplets,
  Earth,
  EvCharger,
  FerrisWheel,
  Flame,
  GraduationCap,
  HardHat,
  Landmark,
  Leaf,
  LifeBuoy,
  ListChecks,
  Map as MapIcon,
  MapPinned,
  ShieldCheck,
  Shovel,
  Siren,
  Truck,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { capabilities, type CapabilityPath } from "./capabilities";
import type { Faq } from "./faqs";
import { markets } from "./markets";

export const COMPANY = "Right Angle Solutions, Inc.®";

/** Jobber client hub — "Request Service" everywhere on the site. */
export const SERVICE_REQUEST_URL =
  "https://clienthub.getjobber.com/hubs/8d2bd3bf-6d2b-4907-80a4-3cd808e2abe4/public/requests/61272/new?source=social_media";
export const CAREERS_URL = "https://www.indeed.com/cmp/Right-Angle-Solutions,-Inc";
export const REVIEW_URL = "https://www.google.com/search?q=Right+Angle+Solutions,+Inc+Reviews";
export const CONTACT_EMAIL = "service@rightanglesolutionsinc.com";

export const EMERGENCY_PHONE = "(855) 218-0440";
export const EMERGENCY_TEL = "tel:8552180440";
export const OFFICE_PHONE = "(951)-934-3081";
export const OFFICE_TEL = "tel:9519343081";

export const HEADQUARTERS_LINES = [
  "3818 E Coronado Street",
  "Ste 100",
  "Anaheim CA, 92807",
] as const;
export const HEADQUARTERS = "3818 E Coronado Street, Ste 100, Anaheim CA, 92807";
export const MAP_URL =
  "https://www.google.com/maps/place/3818+E+Coronado+StreetSte+100+Anaheim+CA%2C+92807";

/** Official RAS LinkedIn company page. Leave empty until confirmed — the footer icon only renders when set. */
export const LINKEDIN_URL = "";

/** Federal regulatory and compliance registrations (Why Choose Us). */
export const registrations = [
  { label: "DOT", value: "2810688" },
  { label: "EPA", value: "CAR000276337" },
  { label: "MC", value: "78899" },
] as const;

/** The six divisions — the six capabilities from the RAS landing page. */
export type DivisionPath =
  | "/divisions/safety"
  | "/divisions/services"
  | "/divisions/specialty"
  | "/divisions/strategic"
  | "/divisions/support"
  | "/divisions/sustainables";

/** Division URLs from the previous website, permanently redirected to their new home. */
export const legacyDivisionRedirects = {
  "facility-maintenance-and-construction": "/divisions/services",
  "water-infrastructure": "/divisions/sustainables",
  "environmental-services": "/divisions/sustainables",
  "safety-rescue": "/divisions/safety",
  "fabrication-welding-and-erection": "/divisions/specialty",
  "amusement-park-novel-venue-services": "/divisions/specialty",
} as const satisfies Record<string, DivisionPath>;

export type SitePath =
  | "/"
  | "/about-us"
  | "/why-choose-us"
  | "/divisions"
  | "/capabilities"
  | "/contact"
  | "/privacy-policy"
  | "/terms-conditions"
  | "/site-map"
  | "/markets"
  | MarketPath
  | DivisionPath
  | CapabilityPath;

export type MarketPath =
  | "/markets/commercial-industrial"
  | "/markets/federal-defense"
  | "/markets/infrastructure"
  | "/markets/sustainability";

/** Canonical origin used for canonical URLs, Open Graph, sitemap and structured data. */
export const SITE_URL = "https://www.rightanglesolutionsinc.com";

export type DivisionCapability = {
  /** In-page anchor, e.g. "confined-space". */
  id: string;
  title: string;
  /** Two short lines for the capability band (landing-page style). */
  lines: [string, string];
  paragraphs: string[];
  items: string[];
  image: string;
  icon: LucideIcon;
};

export type DivisionStat = { value: string; label: string; caption: string; icon: LucideIcon };

export type Division = {
  slug: string;
  path: DivisionPath;
  title: string;
  shortTitle: string;
  /** The landing-page tagline, e.g. "Protecting people. Protecting operations." */
  tagline: string;
  /** The tagline split in two for display. */
  lines: [string, string];
  /** Stacked statement beside the hero, as on the homepage. */
  statement: string[];
  metaTitle: string;
  metaDescription: string;
  heroText: string;
  /** One-paragraph summary used on cards, menus and search. */
  overview: string;
  /** Experience & expertise narrative. */
  intro: { title: string; paragraphs: string[] };
  capabilities: DivisionCapability[];
  /** Understand the mission → Remove obstacles → Execute with precision → Deliver results. */
  approach: [string, string, string, string];
  stats: DivisionStat[];
  faqs: Faq[];
  cta: { title: string; text: string; label: string };
  images: { hero: string; feature: string; card: string };
  /** Landing-page capability icon (light for dark backgrounds, dark for light). */
  icon: { light: string; dark: string };
  /** Short, scannable highlights for cards and menus. */
  highlights: string[];
};

const img = (name: string) => `/images/ras/${name}.jpg`;

export const divisions: Division[] = [
  /* ------------------------------------------------------------ Safety -- */
  {
    slug: "safety",
    path: "/divisions/safety",
    title: "Safety",
    shortTitle: "Safety",
    tagline: "Protecting people. Protecting operations.",
    lines: ["Protecting people.", "Protecting operations."],
    statement: ["Trained.", "Credentialed.", "Ready.", "Every shift.", "Every site."],
    metaTitle: "Safety & Emergency Response | Right Angle Solutions",
    metaDescription:
      "Safety-driven operations, confined space entry and rescue, safety audits, and 24/7/365 emergency response by OSHA 10/30, HAZWOPER 40 and FEMA-trained crews.",
    heroText:
      "Safety-driven operations for high-consequence environments—credentialed crews, confined space capability, and 24/7/365 emergency response that protect your people and keep your operation running.",
    overview:
      "Safety-driven operations, confined space entry and rescue, audits and training, and 24/7/365 emergency response for high-consequence environments.",
    intro: {
      title: "Safety is how we work—not a line item.",
      paragraphs: [
        "RAS teams routinely work inside active manufacturing facilities, distribution centers, utility systems, and government installations—environments where operations continue while work is performed and a single lapse carries real consequences. Safety-driven operations are the reason federal and commercial clients trust us there.",
        "Our crews carry OSHA 10 and OSHA 30 training, 40-hour HAZWOPER certification, confined space qualification, CPR / First Aid / AED certification, and FEMA incident management training, and our team includes TWIC credential holders for secure and port facilities. Every task is planned around the hazards, the people, and the operation that has to keep running.",
        "When something does go wrong, the same accountable team responds. Our 24/7/365 emergency response capability covers disaster recovery and infrastructure failure response—so you are never left searching for help in the middle of an event.",
      ],
    },
    capabilities: [
      {
        id: "confined-space",
        title: "Confined Space Entry & Rescue",
        lines: ["Restricted spaces.", "Rescue-ready crews."],
        paragraphs: [
          "Tanks, silos, vaults, lift stations, and stormwater systems demand more than a permit. Our confined space teams provide entry supervision and rescue standby—including non-entry, high-angle, and technical rescue—performed in compliance with OSHA standards, so expert help is on site before anyone goes in.",
        ],
        items: [
          "Permit-required entry supervision",
          "Non-permit confined space entry",
          "Non-entry, high-angle & technical rescue",
          "Rescue standby for high-risk entries",
          "Tanks, silos, vaults & lift stations",
          "Stormwater & underground systems",
        ],
        image: img("div-safety-card"),
        icon: LifeBuoy,
      },
      {
        id: "emergency-response",
        title: "Emergency Response",
        lines: ["24/7/365 response.", "Disaster recovery."],
        paragraphs: [
          "Failures don’t wait for business hours. Our emergency response capability mobilizes labor, equipment, and resources around the clock for disaster recovery and infrastructure failure response—stabilizing the situation, protecting people and property, and restoring operations.",
        ],
        items: [
          "24/7/365 emergency response",
          "Disaster recovery",
          "Infrastructure failure response",
          "Flood response & water / mold mitigation",
          "Hazardous material spill response",
          "FEMA incident management–trained staff",
        ],
        image: img("environment-crew"),
        icon: Siren,
      },
      {
        id: "audits-fall-protection",
        title: "Safety Audits & Fall Protection",
        lines: ["Find the risk early.", "Close the gaps."],
        paragraphs: [
          "Facility audits and inspections identify hazards and compliance gaps before they become incidents. From fall protection systems to safety railings and platforms, we design and implement practical controls that protect your workforce every day.",
        ],
        items: [
          "Facility audits & inspections",
          "Fall protection systems & implementation",
          "Safety railings, barriers & platforms",
          "Regulatory compliance support",
        ],
        image: img("safety-specialty"),
        icon: ListChecks,
      },
      {
        id: "training",
        title: "Training & Credentials",
        lines: ["Qualified people.", "On every site."],
        paragraphs: [
          "Credentials matter on secure and high-consequence sites. RAS maintains a trained, credentialed workforce and delivers general safety training programs that build a culture where everyone goes home healthy and safe.",
        ],
        items: [
          "OSHA 10 & OSHA 30",
          "HAZWOPER 40",
          "Confined space qualified",
          "CPR / First Aid / AED",
          "FEMA incident management training",
          "TWIC credential holders",
        ],
        image: img("safety-rescue"),
        icon: GraduationCap,
      },
    ],
    approach: [
      "We assess the site, the hazards, and the operation that has to keep running while work is performed.",
      "Permits, entry plans, rescue standby, and credentialed crews are in place before work begins.",
      "Trained teams work to OSHA standards with clear communication at every step.",
      "Everyone goes home safe—and your operation keeps moving.",
    ],
    stats: [
      { value: "24/7/365", label: "Response", caption: "Emergency capability", icon: Siren },
      { value: "OSHA", label: "10 & 30", caption: "Trained crews", icon: ShieldCheck },
      { value: "40-Hour", label: "HAZWOPER", caption: "Certified personnel", icon: Biohazard },
      { value: "FEMA", label: "Incident Mgmt", caption: "Trained leadership", icon: BadgeCheck },
    ],
    faqs: [
      {
        question: "What safety certifications do RAS crews hold?",
        answer:
          "RAS crews are trained and certified in OSHA 10 and OSHA 30, HAZWOPER 40, confined space, CPR / First Aid / AED, and FEMA incident management, and our team includes TWIC credential holders for secure facilities.",
      },
      {
        question: "Does RAS provide confined space rescue standby?",
        answer:
          "Yes. We provide permit-required and non-permit confined space entry supervision and rescue standby, including non-entry, high-angle, and technical rescue performed in compliance with OSHA standards.",
      },
      {
        question: "What does RAS emergency response cover?",
        answer:
          "Our 24/7/365 emergency response covers disaster recovery and infrastructure failure response, including flood response, water and mold mitigation, and hazardous material spill response.",
      },
    ],
    cta: {
      title: "Make safety your advantage.",
      text: "Schedule a safety assessment or put a credentialed rescue team on standby for your next high-risk entry.",
      label: "Schedule an Assessment",
    },
    images: {
      hero: img("safety-environmental-team"),
      feature: img("safety-hero"),
      card: img("div-safety-card"),
    },
    icon: { light: "/images/pillars/safety-light.svg", dark: "/images/pillars/safety-dark.svg" },
    highlights: [
      "Confined space entry & rescue",
      "24/7/365 emergency response",
      "OSHA · HAZWOPER · FEMA",
    ],
  },

  /* ---------------------------------------------------------- Services -- */
  {
    slug: "services",
    path: "/divisions/services",
    title: "Services",
    shortTitle: "Services",
    tagline: "Building. Maintaining. Executing.",
    lines: ["Building. Maintaining.", "Executing."],
    statement: ["Self-performed.", "Multi-trade.", "One team.", "One point of", "accountability."],
    metaTitle: "Facility Support, O&M & Construction | Right Angle Solutions",
    metaDescription:
      "Facility support services, operations and maintenance, and commercial construction and renovation—self-performed by multi-trade crews for Fortune 50 and federal clients.",
    heroText:
      "Facility support, operations and maintenance, and construction and renovation—self-performed by multi-trade crews and delivered through a single point of accountability.",
    overview:
      "Facility support services, operations and maintenance, and construction and renovation—self-performed by multi-trade crews.",
    intro: {
      title: "Facilities that perform—because one team owns the outcome.",
      paragraphs: [
        "For more than a decade RAS has supported facility operations at the Disneyland Resort, and our nationwide facility operations, maintenance, and construction programs for PepsiCo have generated more than $38 million in work. Clients like these stay because our crews keep critical facilities running while the business around them never stops.",
        "We self-perform across the major building trades—plumbing, electrical, mechanical (HVAC), roofing, concrete, paving, doors, and dock equipment—and coordinate every specialty under one contract. That means fewer handoffs, faster response, and a single point of accountability for quality, schedule, and safety.",
        "From preventive and reactive maintenance to design-build improvements and tenant improvements, every service is available on a planned or emergency basis, backed by 24/7/365 response.",
      ],
    },
    capabilities: [
      {
        id: "facility-support",
        title: "Facility Support Services",
        lines: ["O&M, repairs &", "sustainment support."],
        paragraphs: [
          "Comprehensive facility support that keeps buildings, campuses, and installations mission-ready: operations support, repairs, renovations, and sustainment—planned around your operation so work never becomes the disruption.",
        ],
        items: [
          "Facility operations support",
          "Repairs & renovations",
          "Sustainment programs",
          "Multi-site facility programs",
          "On-call facility staff",
          "Planned or emergency service",
        ],
        image: img("div-facility-card"),
        icon: Building2,
      },
      {
        id: "operations-maintenance",
        title: "Operations & Maintenance",
        lines: ["Preventive. Reactive.", "Reliable."],
        paragraphs: [
          "Customized preventive maintenance programs address plumbing, electrical, mechanical, and environmental needs before they become failures. When something breaks, reactive maintenance crews restore service fast—improving reliability across your portfolio.",
        ],
        items: [
          "Preventive maintenance programs",
          "Reactive & on-call maintenance",
          "Facility reliability",
          "Electrical troubleshooting & repair",
          "Mechanical (HVAC) & plumbing",
          "Fire / life safety systems",
        ],
        image: img("water-pipe"),
        icon: Cog,
      },
      {
        id: "construction-renovation",
        title: "Construction & Renovation",
        lines: ["Commercial. Institutional.", "Design-build."],
        paragraphs: [
          "Commercial and institutional construction, design-build delivery, and tenant improvements—from entitlement, engineering, and permitting through construction and closeout—with relentless attention to safety, schedule, and budget.",
        ],
        items: [
          "Commercial & institutional construction",
          "Design-build delivery",
          "Tenant improvements",
          "Construction management",
          "Engineering coordination (structural, MEP, civil)",
          "Work in occupied, active facilities",
        ],
        image: img("warehouse-construction"),
        icon: Construction,
      },
      {
        id: "multi-trade",
        title: "Multi-Trade Self-Performance",
        lines: ["Every major trade.", "One contract."],
        paragraphs: [
          "Self-performing crews across the trades your facilities depend on—coordinated by one team, so scope gaps and finger-pointing disappear.",
        ],
        items: [
          "Roofing & millwork",
          "Concrete & masonry",
          "Asphalt, parking lots & ADA",
          "Dock equipment, doors & windows",
          "Drywall, paint, fencing & gates",
          "Civil: earthwork, grading & excavation",
        ],
        image: img("facility-maintenance-8"),
        icon: Wrench,
      },
    ],
    approach: [
      "We learn how your facility operates, what it can’t afford to lose, and where it’s underperforming.",
      "One contract, one schedule, and self-performing crews eliminate handoffs and scope gaps.",
      "Uniformed, trained technicians execute to manufacturer and industry standards.",
      "Reliable facilities, transparent reporting, and work done right the first time.",
    ],
    stats: [
      {
        value: "$38M+",
        label: "PepsiCo",
        caption: "Nationwide program revenue",
        icon: CircleDollarSign,
      },
      {
        value: "13+",
        label: "Years",
        caption: "Supporting the Disneyland Resort",
        icon: CalendarDays,
      },
      { value: "Fortune 50", label: "", caption: "Trusted by industry leaders", icon: UsersRound },
      { value: "24/7/365", label: "Service", caption: "Planned or emergency", icon: Clock3 },
    ],
    faqs: [
      {
        question: "Which trades does RAS self-perform?",
        answer:
          "RAS self-performs plumbing, electrical, mechanical (HVAC), fire / life safety, roofing and millwork, concrete and masonry, asphalt and parking lots, dock equipment, doors and windows, drywall and paint, fencing and gates, and civil work—coordinated under one contract.",
      },
      {
        question: "Does RAS deliver design-build and tenant improvement projects?",
        answer:
          "Yes. RAS delivers commercial and institutional construction, design-build facility improvements, tenant improvements, and construction management—including for General Dynamics Aerospace.",
      },
      {
        question: "Can RAS support facilities across multiple sites?",
        answer:
          "Yes. RAS runs nationwide multi-site facility operations, maintenance, and construction programs, including programs for PepsiCo that have generated more than $38 million in work.",
      },
    ],
    cta: {
      title: "One partner for your facilities.",
      text: "Consolidate maintenance, repairs, and construction under one accountable team. Let’s talk about your portfolio.",
      label: "Schedule a Consultation",
    },
    images: {
      hero: img("facility-hero"),
      feature: img("facility-maintenance-6"),
      card: img("div-facility-card"),
    },
    icon: {
      light: "/images/pillars/services-light.svg",
      dark: "/images/pillars/services-dark.svg",
    },
    highlights: [
      "Facility support & O&M",
      "Construction & renovation",
      "Multi-trade self-performance",
    ],
  },

  /* --------------------------------------------------------- Specialty -- */
  {
    slug: "specialty",
    path: "/divisions/specialty",
    title: "Specialty",
    shortTitle: "Specialty",
    tagline: "When ordinary construction isn’t enough.",
    lines: ["When ordinary", "construction isn’t enough."],
    statement: ["Complex sites.", "Live operations.", "Precision", "execution."],
    metaTitle: "Specialty, Civil & Design-Build | Right Angle Solutions",
    metaDescription:
      "Civil and utility infrastructure, design-build projects, live-venue construction, and certified welding and fabrication for work ordinary contractors can’t deliver.",
    heroText:
      "Civil and utility infrastructure, design-build projects, live-venue work, and certified welding and fabrication—for projects that demand more than an ordinary contractor.",
    overview:
      "Civil and utility infrastructure, design-build and special projects, live-venue construction, and certified welding and fabrication.",
    intro: {
      title: "Built for the projects others pass on.",
      paragraphs: [
        "Some work happens where timelines are compressed, information is incomplete, and the operation can’t stop. For more than 13 years RAS has delivered infrastructure management, water systems, and special projects at the Disneyland Resort—a program valued at more than $22.6 million—where every task is planned around millions of guests.",
        "We bring the same discipline to civil and utility infrastructure, design-build facility improvements for aerospace clients like General Dynamics, and certified welding and fabrication. Certified (AWS, ASME, API) welding, AWS CWI inspection, and in-house and mobile fabrication let us solve problems in place.",
        "Every specialty project is assessed from a mission perspective: operational impact, stakeholders, safety, schedule, regulatory obligations, and long-term consequences—before the first shovel goes in the ground.",
      ],
    },
    capabilities: [
      {
        id: "civil-utility",
        title: "Civil & Utility Infrastructure",
        lines: ["Site work, utilities,", "earthwork & grading."],
        paragraphs: [
          "Site work, utility systems, underground utilities, earthwork, and grading that prepare and protect the ground your operation stands on—delivered with the equipment and crews to self-perform.",
        ],
        items: [
          "Site work & site preparation",
          "Utility systems",
          "Underground utilities",
          "Earthwork, grading & excavation",
          "Paving, streets & parking",
          "Heavy & civil construction",
        ],
        image: img("facility-maintenance-7"),
        icon: Shovel,
      },
      {
        id: "design-build",
        title: "Design-Build & Special Projects",
        lines: ["One team from", "design to delivery."],
        paragraphs: [
          "Design-build facility improvements, tenant improvements, and construction management for complex, high-consequence facilities—one contract that carries a project from concept and engineering through construction.",
        ],
        items: [
          "Design-build facility improvements",
          "Construction management",
          "Special projects in active facilities",
          "Phased work around live operations",
          "Aerospace & industrial environments",
        ],
        image: img("facility-specialty"),
        icon: DraftingCompass,
      },
      {
        id: "live-venues",
        title: "Live Venues & Attractions",
        lines: ["Guest-facing work.", "Zero disruption."],
        paragraphs: [
          "Theme parks, attractions, and novel venues need a partner who understands that the guest experience comes first. We deliver facility operations, infrastructure management, water systems, and special projects planned around guests, shows, and operating hours.",
        ],
        items: [
          "Facility operations & infrastructure management",
          "Attraction & venue construction and renovation",
          "Water features & water systems",
          "Emergency response for live venues",
          "Work scheduled around guests",
        ],
        image: "/images/projects/disneyland-resort.jpg",
        icon: FerrisWheel,
      },
      {
        id: "welding-fabrication",
        title: "Certified Welding & Fabrication",
        lines: ["AWS · ASME · API", "certified welding."],
        paragraphs: [
          "Custom fabrication, structural, pipe, and duct welding, and structural erection—certified (AWS, ASME, API) and non-certified, with AWS CWI inspectors, in-house and mobile capability, and underwater welding and repairs.",
        ],
        items: [
          "AWS, ASME & API certified welding",
          "AWS CWI inspection",
          "Custom & structural fabrication",
          "Structural steel & metal building erection",
          "Underwater welding & repairs",
          "In-house & mobile capability",
        ],
        image: img("fabrication-specialty"),
        icon: Flame,
      },
    ],
    approach: [
      "We evaluate operational impacts, stakeholders, constraints, and the root cause behind the request.",
      "Engineering, permitting, sequencing, and logistics are solved before crews mobilize.",
      "Specialized crews and certified tradespeople deliver in live, high-consequence settings.",
      "Durable, lasting solutions—not temporary fixes.",
    ],
    stats: [
      { value: "$22.6M+", label: "Program", caption: "Disneyland Resort", icon: CircleDollarSign },
      { value: "13+", label: "Years", caption: "Of live-venue support", icon: CalendarDays },
      { value: "AWS · ASME", label: "· API", caption: "Certified welding", icon: Flame },
      {
        value: "Design-Build",
        label: "",
        caption: "Single-source delivery",
        icon: DraftingCompass,
      },
    ],
    faqs: [
      {
        question: "What makes Specialty different from general construction?",
        answer:
          "Specialty projects happen in live, high-consequence environments—theme parks, aerospace facilities, utility systems—where operations continue during the work. RAS plans these projects around operational impacts, stakeholders, safety, and schedule, and self-performs civil, design-build, and certified welding scopes.",
      },
      {
        question: "Does RAS provide certified welding?",
        answer:
          "Yes. RAS provides certified (AWS, ASME, API) and non-certified welding, AWS CWI inspection, custom and structural fabrication, and underwater welding and repairs, with in-house and mobile capability.",
      },
      {
        question: "What civil and utility work does RAS perform?",
        answer:
          "RAS performs site work, utility systems, underground utilities, earthwork, and grading, and is registered under NAICS 237990 (Other Heavy & Civil Engineering Construction) and 237310 (Highway, Street & Bridge Construction).",
      },
    ],
    cta: {
      title: "Bring us the hard one.",
      text: "Have a project ordinary construction can’t handle? Tell us about the site, the constraints, and the mission.",
      label: "Discuss Your Project",
    },
    images: {
      hero: img("fabrication-hero"),
      feature: img("facility-maintenance-6"),
      card: img("div-fabrication-card"),
    },
    icon: {
      light: "/images/pillars/specialty-light.svg",
      dark: "/images/pillars/specialty-dark.svg",
    },
    highlights: [
      "Civil & utility infrastructure",
      "Design-build & live venues",
      "Certified welding & fabrication",
    ],
  },

  /* --------------------------------------------------------- Strategic -- */
  {
    slug: "strategic",
    path: "/divisions/strategic",
    title: "Strategic",
    shortTitle: "Strategic",
    tagline: "Planning for continuity. Designing for resilience.",
    lines: ["Planning for continuity.", "Designing for resilience."],
    statement: ["Plan.", "Coordinate.", "Control.", "Deliver."],
    metaTitle: "Program Management & Planning | Right Angle Solutions",
    metaDescription:
      "Program and project management, master planning and asset inventory, lifecycle and capital planning, and federal-ready compliance for multi-site operations.",
    heroText:
      "Program and project management, master planning, and lifecycle and capital strategy that turn complex, multi-site requirements into controlled schedules and budgets.",
    overview:
      "Program and project management, master planning and asset inventory, and lifecycle and capital planning for multi-site operations.",
    intro: {
      title: "Resilience is planned—not improvised.",
      paragraphs: [
        "Large programs fail in the gaps: between sites, between stakeholders, between the budget and the field. RAS closes those gaps with program and project management built on multi-site experience—coordinating stakeholders and controlling schedule and budget from planning through closeout.",
        "Our record includes the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton (asset inventory, master planning, and design), a $7.2 million design-build EV charging program across multiple Frito-Lay manufacturing sites, and nationwide multi-site programs for PepsiCo. Together our client programs total more than $68 million.",
        "Because we also execute the work, our plans are grounded in what it really takes in the field—lifecycle and predictive failure analysis, capital investment strategy, and clear, executive-level reporting that keeps leadership informed.",
      ],
    },
    capabilities: [
      {
        id: "program-management",
        title: "Program & Project Management",
        lines: ["Multi-site programs.", "Schedule & budget control."],
        paragraphs: [
          "One accountable team to plan, coordinate, and control multi-site programs—aligning stakeholders, sequencing work across locations, and holding schedule and budget from kickoff to closeout.",
        ],
        items: [
          "Multi-site program management",
          "Stakeholder coordination",
          "Schedule & budget control",
          "Construction management",
          "Executive-level reporting",
        ],
        image: img("facility-specialty"),
        icon: ClipboardList,
      },
      {
        id: "master-planning",
        title: "Master Planning & Asset Inventory",
        lines: ["Know what you have.", "Plan what’s next."],
        paragraphs: [
          "Asset inventory, site surveys, master planning, and design that give installations and campuses a clear picture of their infrastructure—and a roadmap for investing in it.",
        ],
        items: [
          "Asset inventory",
          "Site surveys & condition assessment",
          "Master planning & design",
          "Infrastructure program planning",
        ],
        image: img("water-stormwater"),
        icon: MapIcon,
      },
      {
        id: "lifecycle-capital",
        title: "Lifecycle & Capital Planning",
        lines: ["Invest before", "failures happen."],
        paragraphs: [
          "Lifecycle and predictive failure analysis inform capital investment strategies, expense reduction, and financial planning and forecasting—so you fund what matters before it becomes an emergency.",
        ],
        items: [
          "Life cycle analysis",
          "Predictive failure analysis",
          "Capital investment strategies",
          "Financial planning & forecasting",
          "Expense spend reduction",
          "Preventive maintenance planning",
        ],
        image: img("water-specialty"),
        icon: ChartLine,
      },
      {
        id: "federal-readiness",
        title: "Federal Contracting Readiness",
        lines: ["Registered, compliant,", "ready to engage."],
        paragraphs: [
          "RAS maintains the registrations federal programs require—so contracting officers and prime contractors can engage us without delay.",
        ],
        items: [
          "Active SAM registration",
          "PIEE & SPRS registered",
          "NIST 800-171 compliance planning",
          "CMMC Level 1",
          "UEI TZGZZKMX8T44 · CAGE 6BTA7",
          "NMSDC certified MBE",
        ],
        image: "/images/market-federal.webp",
        icon: Landmark,
      },
    ],
    approach: [
      "We define the mission, the stakeholders, the constraints, and what success looks like at every site.",
      "Clear scopes, sequencing, and controls remove ambiguity before it becomes cost.",
      "Disciplined coordination keeps every site, trade, and stakeholder aligned.",
      "Programs delivered on schedule and on budget—with the data to prove it.",
    ],
    stats: [
      {
        value: "$68M+",
        label: "Combined",
        caption: "Client program value",
        icon: CircleDollarSign,
      },
      { value: "$7.2M", label: "Program", caption: "Frito-Lay EV charging", icon: ChartLine },
      { value: "Multi-site", label: "", caption: "Nationwide programs", icon: MapPinned },
      { value: "CMMC", label: "Level 1", caption: "NIST 800-171 planning", icon: ShieldCheck },
    ],
    faqs: [
      {
        question: "What does RAS program management include?",
        answer:
          "RAS program and project management covers multi-site programs, stakeholder coordination, and schedule and budget control, supported by construction management and executive-level reporting.",
      },
      {
        question: "Has RAS supported federal planning programs?",
        answer:
          "Yes. RAS delivered the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton, including asset inventory, master planning, and design.",
      },
      {
        question: "Is RAS registered for federal contracting?",
        answer:
          "Yes. RAS has an active SAM registration (UEI TZGZZKMX8T44, CAGE 6BTA7), is PIEE and SPRS registered, is CMMC Level 1, maintains NIST 800-171 compliance planning, and is an NMSDC-certified Minority Business Enterprise.",
      },
    ],
    cta: {
      title: "Plan for what’s next.",
      text: "Build a program designed for continuity—across every site, stakeholder, and budget cycle.",
      label: "Schedule a Planning Session",
    },
    images: {
      hero: img("why-hero"),
      feature: "/images/hero-site-lead.jpg",
      card: img("facility-specialty"),
    },
    icon: {
      light: "/images/pillars/strategic-light.svg",
      dark: "/images/pillars/strategic-dark.svg",
    },
    highlights: [
      "Program & project management",
      "Master planning & asset inventory",
      "Lifecycle & capital planning",
    ],
  },

  /* ----------------------------------------------------------- Support -- */
  {
    slug: "support",
    path: "/divisions/support",
    title: "Support",
    shortTitle: "Support",
    tagline: "Specialized people. Deployed where they’re needed.",
    lines: ["Specialized people.", "Deployed where they’re needed."],
    statement: ["The right people.", "The right place.", "Right now."],
    metaTitle: "Workforce & OCONUS Support | Right Angle Solutions",
    metaDescription:
      "Rapid mobilization of labor, equipment and resources; expeditionary and OCONUS support; and skilled, credentialed personnel deployed nationwide, 24/7/365.",
    heroText:
      "Rapid mobilization of labor, equipment, and resources—skilled, credentialed people deployed nationwide and abroad, wherever the mission needs them.",
    overview:
      "Rapid mobilization, expeditionary and OCONUS support, and skilled, credentialed personnel deployed nationwide.",
    intro: {
      title: "The right people make everything possible.",
      paragraphs: [
        "RAS is structured to rapidly assess complex challenges, mobilize resources, and execute in active operational environments. When a client needs labor, equipment, and expertise on site—across the country or outside the continental United States—we deploy a team that arrives ready to work.",
        "Our people are uniformed, trained, and credentialed: multi-trade technicians, certified welders and inspectors, confined space specialists, and TWIC credential holders, backed by OSHA 10/30 and HAZWOPER 40 training. That’s how we’ve supported the Disneyland Resort for more than 13 years and nationwide programs for PepsiCo.",
        "Remote, contingency, and expeditionary requirements are part of our capability, too—with a single point of accountability from mobilization to demobilization.",
      ],
    },
    capabilities: [
      {
        id: "rapid-mobilization",
        title: "Rapid Mobilization",
        lines: ["Labor, equipment", "& resources—fast."],
        paragraphs: [
          "When timelines are compressed, we mobilize labor, equipment, and resources quickly and coordinate them under one team—so work starts sooner and stays on track.",
        ],
        items: [
          "Labor mobilization",
          "Equipment & resource deployment",
          "Compressed-timeline starts",
          "24/7/365 availability",
          "Single point of accountability",
        ],
        image: img("environment-crew"),
        icon: Truck,
      },
      {
        id: "oconus",
        title: "Expeditionary & OCONUS Support",
        lines: ["Remote. Contingency.", "International."],
        paragraphs: [
          "Remote, contingency, expeditionary, and international support for missions that extend beyond the continental United States—planned, staffed, and executed with the same discipline we bring at home.",
        ],
        items: [
          "Remote site support",
          "Contingency operations support",
          "Expeditionary support",
          "International (OCONUS) deployment",
          "Nationwide deployment capability",
        ],
        image: img("coast-to-coast"),
        icon: Earth,
      },
      {
        id: "workforce",
        title: "Skilled & Credentialed Workforce",
        lines: ["Trained. Uniformed.", "Credentialed."],
        paragraphs: [
          "Professional, uniformed, trained team members across the trades and specialties your operation depends on—with the credentials secure and high-consequence sites require.",
        ],
        items: [
          "Multi-trade technicians",
          "Certified welders & CWI inspectors",
          "Confined space entry supervisors",
          "TWIC credential holders",
          "OSHA 10/30 & HAZWOPER 40 trained",
        ],
        image: img("safety-environmental-team"),
        icon: HardHat,
      },
      {
        id: "operations-support",
        title: "Installation & Operations Support",
        lines: ["Keeping operations", "running every day."],
        paragraphs: [
          "Day-to-day support for installations, campuses, and facilities—on-call staff and support services that keep operations running while your team focuses on the mission.",
        ],
        items: [
          "Installation operations support",
          "On-call facility staff",
          "Facility support services",
          "Emergency response crews",
        ],
        image: img("water-environment"),
        icon: UsersRound,
      },
    ],
    approach: [
      "We confirm the mission, the location, the timeline, and the people and credentials it requires.",
      "Labor, equipment, logistics, and access are arranged before boots hit the ground.",
      "Trained, uniformed teams arrive ready to work under one point of accountability.",
      "Mission support that scales up—or down—as your needs change.",
    ],
    stats: [
      { value: "Nationwide", label: "", caption: "Deployment capability", icon: MapPinned },
      { value: "OCONUS", label: "", caption: "Expeditionary support", icon: Earth },
      { value: "24/7/365", label: "Mobilization", caption: "Response capability", icon: Clock3 },
      { value: "TWIC", label: "", caption: "Credential holders", icon: BadgeCheck },
    ],
    faqs: [
      {
        question: "Can RAS support work outside the United States?",
        answer:
          "Yes. RAS provides expeditionary and OCONUS support—remote, contingency, expeditionary, and international—alongside nationwide deployment capability.",
      },
      {
        question: "How quickly can RAS mobilize?",
        answer:
          "RAS is structured for rapid mobilization of labor, equipment, and resources, with 24/7/365 response capability for emergencies.",
      },
      {
        question: "What kinds of personnel does RAS deploy?",
        answer:
          "RAS deploys multi-trade technicians, certified welders and CWI inspectors, confined space entry supervisors and rescue teams, TWIC credential holders, and on-call facility staff—trained in OSHA 10/30 and HAZWOPER 40.",
      },
    ],
    cta: {
      title: "Need people on site?",
      text: "Tell us where, when, and what the mission requires—we’ll mobilize the right team.",
      label: "Request Personnel",
    },
    images: {
      hero: img("about-environment"),
      feature: img("coast-to-coast"),
      card: img("safety-environmental-team"),
    },
    icon: { light: "/images/pillars/support-light.svg", dark: "/images/pillars/support-dark.svg" },
    highlights: ["Rapid mobilization", "Expeditionary & OCONUS support", "Credentialed workforce"],
  },

  /* ------------------------------------------------------ Sustainables -- */
  {
    slug: "sustainables",
    path: "/divisions/sustainables",
    title: "Sustainables",
    shortTitle: "Sustainables",
    tagline: "Critical resources. Resilient infrastructure.",
    lines: ["Critical resources.", "Resilient infrastructure."],
    statement: ["Protect resources.", "Strengthen", "infrastructure.", "Build what lasts."],
    metaTitle: "Stormwater & Environmental Services | Right Angle Solutions",
    metaDescription:
      "Stormwater and water systems, EV charging infrastructure, remediation and waste management, and environmental compliance from an EPA-registered contractor.",
    heroText:
      "Stormwater and water systems, EV charging infrastructure, remediation, and environmental compliance that protect critical resources and build resilient infrastructure.",
    overview:
      "Stormwater and water systems, EV charging infrastructure, remediation and waste management, and environmental compliance.",
    intro: {
      title: "Protecting the resources every operation depends on.",
      paragraphs: [
        "Water, energy, and environmental systems are the quiet backbone of every facility. RAS designs, builds, maintains, and restores them—from the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton to water systems at the Disneyland Resort and a $7.2 million design-build EV charging program across multiple Frito-Lay manufacturing sites.",
        "Our teams handle drainage, stormwater management, pump stations, and pipelines, using CCTV pipeline inspection and hydro-jetting to find problems before they become failures. As an EPA-registered contractor (EPA ID CAR000276337) with 40-hour HAZWOPER-certified personnel, we also deliver remediation and waste management services.",
        "We help facilities stay compliant with the Clean Water Act, NPDES, and local permits while advancing water conservation, reuse, and cleaner energy—resilient infrastructure built to last.",
      ],
    },
    capabilities: [
      {
        id: "stormwater-water",
        title: "Stormwater & Water Systems",
        lines: ["Drainage, pump stations", "& pipelines."],
        paragraphs: [
          "Drainage, stormwater management, pump stations, and pipelines—inspected with CCTV, cleaned with hydro-jetting, and repaired with pipe fitting, welding, epoxy coatings, and slip lining (CIPP).",
        ],
        items: [
          "Drainage & stormwater management",
          "Pump & lift stations",
          "Pipelines: inspection & repair",
          "CCTV pipeline inspection & hydro-jetting",
          "Epoxy coatings & slip lining (CIPP)",
          "Water & sewer line construction",
        ],
        image: img("water-stormwater"),
        icon: Droplets,
      },
      {
        id: "ev-energy",
        title: "EV Charging Infrastructure",
        lines: ["Design-build charging", "across multiple sites."],
        paragraphs: [
          "Design-build EV charging infrastructure delivered as a coordinated program across multiple manufacturing sites—planning, civil and electrical work, and installation under one accountable partner.",
        ],
        items: [
          "Design-build EV charging programs",
          "Multi-site deployment",
          "Site, civil & electrical work",
          "Program & schedule management",
        ],
        image: "/images/projects/ev-charging.jpg",
        icon: EvCharger,
      },
      {
        id: "remediation",
        title: "Remediation & Waste Management",
        lines: ["Safe cleanup.", "Clear communication."],
        paragraphs: [
          "Remediation and waste management by HAZWOPER-certified teams—assessing, planning, and safely remediating while communicating clearly with you, your leadership, and regulators.",
        ],
        items: [
          "Remediation services",
          "Hazardous & non-hazardous waste management",
          "Hazardous material spill response",
          "Biohazard & trauma scene response",
          "Water & mold mitigation",
        ],
        image: img("environmental-specialty"),
        icon: Biohazard,
      },
      {
        id: "compliance-conservation",
        title: "Compliance & Conservation",
        lines: ["Stay compliant.", "Use less. Reuse more."],
        paragraphs: [
          "Environmental programs that keep facilities in compliance with the Clean Water Act, NPDES, and local permits—while optimizing water use, promoting reuse, and enhancing conservation.",
        ],
        items: [
          "Clean Water Act / NPDES stormwater (SWPPP)",
          "Fats, oil & grease (FOG) compliance",
          "Industrial wastewater discharge",
          "Water use, reuse & conservation",
          "Air compliance programs",
        ],
        image: img("water-specialty"),
        icon: Leaf,
      },
    ],
    approach: [
      "We assess the system, the regulatory requirements, and the resources at stake.",
      "Inspection data, permits, and sequencing are in hand before work starts.",
      "Certified crews and advanced inspection technology deliver durable repairs.",
      "Compliant, resilient systems—and resources protected for the long term.",
    ],
    stats: [
      { value: "$7.2M", label: "Program", caption: "Frito-Lay EV charging", icon: EvCharger },
      { value: "USMC", label: "", caption: "Camp Pendleton stormwater", icon: Droplets },
      { value: "EPA", label: "Registered", caption: "CAR000276337", icon: Leaf },
      { value: "40-Hour", label: "HAZWOPER", caption: "Certified personnel", icon: Biohazard },
    ],
    faqs: [
      {
        question: "What stormwater and water system work does RAS perform?",
        answer:
          "RAS handles drainage, stormwater management, pump and lift stations, and pipelines—including CCTV pipeline inspection, hydro-jetting, and pipe repair with epoxy coatings and slip lining (CIPP). RAS delivered the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton.",
      },
      {
        question: "Does RAS build EV charging infrastructure?",
        answer:
          "Yes. RAS delivered a $7.2 million design-build EV charging infrastructure program across multiple Frito-Lay manufacturing sites.",
      },
      {
        question: "Is RAS registered for environmental work?",
        answer:
          "Yes. RAS holds EPA ID CAR000276337, its personnel are HAZWOPER 40 certified, and it is registered under NAICS 562910 (Remediation Services) and 562998 (All Other Miscellaneous Waste Management Services).",
      },
    ],
    cta: {
      title: "Protect what matters most.",
      text: "Keep your water, energy, and environmental systems compliant and resilient. Let’s talk about your site.",
      label: "Schedule a Call",
    },
    images: {
      hero: img("water-hero"),
      feature: img("environmental-specialty"),
      card: img("div-water-card"),
    },
    icon: {
      light: "/images/pillars/sustainables-light.svg",
      dark: "/images/pillars/sustainables-dark.svg",
    },
    highlights: [
      "Stormwater & water systems",
      "EV charging infrastructure",
      "Remediation & compliance",
    ],
  },
];

/** Every capability item a division lists, flattened. */
export const divisionItems = (division: Division) =>
  division.capabilities.flatMap((capability) => capability.items);

export const divisionBySlug = Object.fromEntries(
  divisions.map((division) => [division.slug, division]),
) as Record<string, Division>;

/** Looks up a division by slug; throws at module load if the slug is mistyped. */
export function getDivision(slug: string): Division {
  const division = divisionBySlug[slug];
  if (!division) throw new Error(`Unknown division slug: ${slug}`);
  return division;
}

export const certifications = [
  { name: "National Safety Council", image: "/images/logos/cert-nsc.png" },
  { name: "TWIC", image: "/images/logos/cert-twic.png" },
  { name: "ISN", image: "/images/logos/cert-isn.png" },
  { name: "BCSP", image: "/images/logos/cert-bcsp.png" },
];

export const searchItems: { title: string; description: string; path: SitePath }[] = [
  { title: "Home", description: "People. Solutions. A stronger tomorrow.", path: "/" },
  {
    title: "Who We Are",
    description: "Who we are, our values, leadership, and community.",
    path: "/about-us",
  },
  {
    title: "Why Choose Us",
    description:
      "Why federal and commercial clients choose RAS: safety, certifications, coverage, and testimonials.",
    path: "/why-choose-us",
  },
  {
    title: "Divisions",
    description: "Six divisions. One accountable partner.",
    path: "/divisions",
  },
  ...divisions.map((division) => ({
    title: division.title,
    description: `${division.tagline} ${division.overview}`,
    path: division.path as SitePath,
  })),
  {
    title: "Capabilities",
    description:
      "Core capabilities, past performance, NAICS codes, certifications, UEI and CAGE code — the RAS capability statement.",
    path: "/capabilities",
  },
  ...capabilities.map((capability) => ({
    title: capability.title,
    description: `Core capability: ${capability.summary}. ${capability.heroText}`,
    path: capability.path as SitePath,
  })),
  {
    title: "Markets",
    description: "Commercial & industrial, federal & defense, infrastructure, and sustainability.",
    path: "/markets",
  },
  ...markets.map((market) => ({
    title: market.title,
    description: `${market.tagline} ${market.description}`,
    path: market.path as SitePath,
  })),
  {
    title: "Contact",
    description:
      "Corporate headquarters, regional offices, 24-hour emergency service, and careers.",
    path: "/contact",
  },
  {
    title: "Privacy Policy",
    description: "How RAS handles your information.",
    path: "/privacy-policy",
  },
  {
    title: "Terms & Conditions",
    description: "Terms governing use of this website.",
    path: "/terms-conditions",
  },
  {
    title: "Site Map",
    description: "Every page on the Right Angle Solutions website.",
    path: "/site-map",
  },
];
