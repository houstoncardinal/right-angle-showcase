/**
 * The eight core capabilities from the RAS Capability Statement, each with its
 * own page at /capabilities/<id>. Facts (figures, past performance, NAICS
 * codes, credentials) come from the capability statement and the services RAS
 * publishes; nothing here is estimated or invented.
 *
 * Capabilities describe *what* RAS does; divisions (/divisions/…) describe
 * *who* delivers it. Each capability names the division that leads it.
 */
import {
  AlarmClock,
  Anchor,
  BadgeCheck,
  Biohazard,
  Building2,
  CalendarClock,
  CalendarDays,
  ChartLine,
  CircleDollarSign,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Cog,
  Construction,
  DraftingCompass,
  Droplets,
  EvCharger,
  Factory,
  FileCheck2,
  Gauge,
  Globe,
  HardHat,
  Landmark,
  Layers,
  LifeBuoy,
  ListChecks,
  Map as MapIcon,
  MapPinned,
  Network,
  PlugZap,
  Route,
  ScanSearch,
  ShieldCheck,
  Shovel,
  Siren,
  Thermometer,
  Truck,
  UsersRound,
  Waves,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { Faq } from "./faqs";
import type { DivisionPath, MarketPath } from "./site";

export type CapabilityPath =
  | "/capabilities/facility-support-services"
  | "/capabilities/construction-renovation"
  | "/capabilities/civil-utility-infrastructure"
  | "/capabilities/stormwater-water-systems"
  | "/capabilities/emergency-response"
  | "/capabilities/operations-maintenance"
  | "/capabilities/expeditionary-oconus-support"
  | "/capabilities/program-project-management";

export type CapabilityImage = { src: string; alt: string };

export type CapabilityStat = { icon: LucideIcon; value: string; label?: string; caption: string };

export type Capability = {
  id: string;
  path: CapabilityPath;
  title: string;
  /** The capability statement's one-line scope. */
  summary: string;
  icon: LucideIcon;
  /** Division that leads the capability, then divisions that support it. */
  division: DivisionPath;
  supporting: DivisionPath[];
  kicker: [string, string];
  heroText: string;
  statement: string[];
  metaTitle: string;
  metaDescription: string;
  images: { hero: CapabilityImage; gallery: [CapabilityImage, CapabilityImage] };
  overview: { title: string; paragraphs: string[] };
  /** What's included — six scope areas. */
  scope: { title: string; text: string; icon: LucideIcon }[];
  /** Understand the mission → Remove obstacles → Execute with precision → Deliver results. */
  approach: [string, string, string, string];
  environments: string[];
  /** Past performance ids (company.ts). */
  proof: string[];
  naics: string[];
  credentials: string[];
  markets: MarketPath[];
  stats: CapabilityStat[];
  faqs: Faq[];
  related: string[];
};

const ras = (name: string, alt: string): CapabilityImage => ({
  src: `/images/ras/${name}.jpg`,
  alt,
});

export const capabilities: Capability[] = [
  /* -------------------------------------------- Facility Support Services -- */
  {
    id: "facility-support-services",
    path: "/capabilities/facility-support-services",
    title: "Facility Support Services",
    summary: "O&M, repairs, renovations, sustainment & facility operations support",
    icon: Building2,
    division: "/divisions/services",
    supporting: ["/divisions/support", "/divisions/safety"],
    kicker: ["Core capability 01", "Mission-ready facilities."],
    heroText:
      "Comprehensive facility support—operations, repairs, renovations, and sustainment—that keeps campuses, plants, and installations running while the mission continues.",
    statement: ["Operate.", "Repair.", "Sustain.", "Every day."],
    metaTitle: "Facility Support Services | Right Angle Solutions",
    metaDescription:
      "Facility operations support, repairs, renovations and sustainment for commercial, industrial and federal facilities. NAICS 561210. Self-performed, 24/7/365.",
    images: {
      hero: ras(
        "safety-hero",
        "RAS team member in high-visibility gear directing an equipment lift at an active facility",
      ),
      gallery: [
        ras(
          "div-facility-card",
          "RAS technician in an RAS-branded vest setting concrete beside fire-protection equipment",
        ),
        ras(
          "facility-maintenance-8",
          "Telehandler positioning equipment in a facility parking area",
        ),
      ],
    },
    overview: {
      title: "The team that keeps your facility mission-ready.",
      paragraphs: [
        "Facility support is the everyday work that decides whether an operation runs or stalls: keeping building systems online, repairing what breaks, renovating spaces as needs change, and sustaining assets over their full life. RAS delivers that work as a single, accountable partner—self-performing across the trades and coordinating everything else under one contract.",
        "Our teams support facilities where the operation cannot stop. For more than 13 years RAS has supported facility operations, infrastructure management, and special projects at the Disneyland Resort, and our nationwide facility operations, maintenance, and construction programs for PepsiCo have generated more than $38 million in work.",
        "Every engagement is built around your mission. We learn how the facility operates, what it cannot afford to lose, and where it underperforms—then plan support that protects operations, people, and budgets.",
      ],
    },
    scope: [
      {
        title: "Facility operations support",
        text: "Day-to-day support that keeps building systems and spaces working.",
        icon: Building2,
      },
      {
        title: "Repairs",
        text: "Planned and reactive repairs to manufacturer and industry standards.",
        icon: Wrench,
      },
      {
        title: "Renovations",
        text: "Refreshes and reconfigurations delivered around live operations.",
        icon: Construction,
      },
      {
        title: "Sustainment",
        text: "Keeping assets in service and performing across their life cycle.",
        icon: ShieldCheck,
      },
      {
        title: "Multi-site programs",
        text: "Consistent standards and reporting across every location.",
        icon: Network,
      },
      {
        title: "On-call staff",
        text: "Planned or emergency service, backed by 24/7/365 response.",
        icon: AlarmClock,
      },
    ],
    approach: [
      "We walk the facility, learn its systems and its mission, and identify what it cannot afford to lose.",
      "One contract and self-performing crews replace a patchwork of vendors and handoffs.",
      "Uniformed, trained technicians work around your operation, to manufacturer and industry standards.",
      "Reliable facilities, transparent reporting, and work done right the first time.",
    ],
    environments: [
      "Manufacturing facilities",
      "Distribution centers",
      "Government installations",
      "Theme parks & live venues",
      "Corporate & institutional campuses",
    ],
    proof: ["disneyland-resort", "pepsico", "general-dynamics-aerospace"],
    naics: ["561210"],
    credentials: ["OSHA 10 & 30", "Confined Space", "CPR / First Aid AED"],
    markets: ["/markets/commercial-industrial", "/markets/federal-defense"],
    stats: [
      {
        icon: CircleDollarSign,
        value: "$38M+",
        label: "PepsiCo",
        caption: "Nationwide facility programs",
      },
      {
        icon: CalendarDays,
        value: "13+",
        label: "Years",
        caption: "Supporting the Disneyland Resort",
      },
      { icon: Layers, value: "561210", label: "NAICS", caption: "Facility Support Services" },
      { icon: Clock3, value: "24/7/365", caption: "Planned or emergency service" },
    ],
    faqs: [
      {
        question: "What do RAS facility support services include?",
        answer:
          "RAS facility support services include facility operations support, repairs, renovations, and sustainment, delivered by self-performing crews and available on a planned or emergency basis with 24/7/365 response.",
      },
      {
        question: "Can RAS support facilities across multiple locations?",
        answer:
          "Yes. RAS runs nationwide, multi-site facility programs—including facility operations, maintenance, and construction programs for PepsiCo that have generated more than $38 million in work.",
      },
      {
        question: "Which NAICS code covers RAS facility support work?",
        answer:
          "RAS facility support work is registered under NAICS 561210, Facility Support Services. RAS holds an active SAM registration (UEI TZGZZKMX8T44, CAGE 6BTA7).",
      },
    ],
    related: [
      "operations-maintenance",
      "construction-renovation",
      "emergency-response",
      "program-project-management",
    ],
  },

  /* ------------------------------------------- Construction & Renovation -- */
  {
    id: "construction-renovation",
    path: "/capabilities/construction-renovation",
    title: "Construction & Renovation",
    summary: "Commercial, institutional, design-build, tenant improvements",
    icon: Construction,
    division: "/divisions/services",
    supporting: ["/divisions/specialty", "/divisions/strategic"],
    kicker: ["Core capability 02", "Built around operations."],
    heroText:
      "Commercial and institutional construction, design-build delivery, and tenant improvements—planned and sequenced to keep active facilities running while the work gets done.",
    statement: ["Design.", "Build.", "Improve.", "Deliver."],
    metaTitle: "Commercial Construction & Design-Build | Right Angle Solutions",
    metaDescription:
      "Commercial and institutional construction, design-build facility improvements, tenant improvements and construction management. NAICS 236220.",
    images: {
      hero: ras(
        "warehouse-construction",
        "Interior of a newly constructed warehouse with loading docks",
      ),
      gallery: [
        ras("facility-specialty", "Newly completed metal building and concrete pad at sunset"),
        ras("facility-maintenance-7", "Concrete formwork set beside a building under construction"),
      ],
    },
    overview: {
      title: "Construction that respects the operation around it.",
      paragraphs: [
        "Most construction happens on empty sites. Much of ours happens inside facilities that have to keep producing, shipping, and serving people while we build. RAS plans every project around that reality—sequencing work, protecting occupants, and coordinating trades so the operation never becomes collateral damage.",
        "We deliver commercial and institutional construction, design-build projects, and tenant improvements from entitlement, engineering, and permitting through construction and closeout. Our past performance includes design-build facility improvements, tenant improvements, and construction management services for General Dynamics Aerospace, and nationwide construction services within our PepsiCo programs.",
        "Design-build puts design and construction under one contract, so decisions are made faster and accountability is never split. When a project needs specialty scopes—civil work, certified welding, structural erection—our other divisions are already on the team.",
      ],
    },
    scope: [
      {
        title: "Commercial construction",
        text: "New construction for commercial and industrial facilities.",
        icon: Building2,
      },
      {
        title: "Institutional construction",
        text: "Projects for public, educational and government owners.",
        icon: Landmark,
      },
      {
        title: "Design-build",
        text: "One contract from concept and engineering to completion.",
        icon: DraftingCompass,
      },
      {
        title: "Tenant improvements",
        text: "Interior build-outs and reconfigurations for new and existing space.",
        icon: Layers,
      },
      {
        title: "Construction management",
        text: "Schedule, budget, trade and stakeholder control on your behalf.",
        icon: ClipboardList,
      },
      {
        title: "Work in active facilities",
        text: "Phased, sequenced work that keeps operations running.",
        icon: Factory,
      },
    ],
    approach: [
      "We define the program, the constraints, and how the facility must keep operating during construction.",
      "Engineering, permitting, sequencing and logistics are resolved before crews mobilize.",
      "Self-performing crews and coordinated trades build to schedule, safely, around your people.",
      "A finished facility delivered on schedule and on budget—with no surprises.",
    ],
    environments: [
      "Aerospace & industrial facilities",
      "Manufacturing plants",
      "Distribution centers",
      "Institutional & government buildings",
      "Retail & commercial properties",
    ],
    proof: ["general-dynamics-aerospace", "pepsico", "frito-lay"],
    naics: ["236220"],
    credentials: ["OSHA 10 & 30", "NMSDC MBE Certified"],
    markets: ["/markets/commercial-industrial", "/markets/federal-defense"],
    stats: [
      { icon: DraftingCompass, value: "Design-Build", caption: "Single-source delivery" },
      { icon: Layers, value: "236220", label: "NAICS", caption: "Commercial & institutional" },
      {
        icon: CircleDollarSign,
        value: "$38M+",
        label: "PepsiCo",
        caption: "Programs incl. construction",
      },
      {
        icon: BadgeCheck,
        value: "Trusted",
        label: "Partner",
        caption: "General Dynamics Aerospace",
      },
    ],
    faqs: [
      {
        question: "Does RAS deliver design-build projects?",
        answer:
          "Yes. RAS delivers design-build projects, including design-build facility improvements for General Dynamics Aerospace and a design-build EV charging infrastructure program across multiple Frito-Lay manufacturing sites.",
      },
      {
        question: "Can RAS build inside an operating facility?",
        answer:
          "Yes. RAS routinely works in active manufacturing facilities, distribution centers, and government installations where operations must continue while work is performed, sequencing construction to protect people and production.",
      },
      {
        question: "What types of construction does RAS perform?",
        answer:
          "RAS performs commercial and institutional construction, design-build projects, tenant improvements, and construction management, registered under NAICS 236220 (Commercial & Institutional Building Construction).",
      },
    ],
    related: [
      "program-project-management",
      "civil-utility-infrastructure",
      "facility-support-services",
      "operations-maintenance",
    ],
  },

  /* ------------------------------------------ Civil & Utility Infrastructure -- */
  {
    id: "civil-utility-infrastructure",
    path: "/capabilities/civil-utility-infrastructure",
    title: "Civil & Utility Infrastructure",
    summary: "Site work, utility systems, underground utilities, earthwork, grading",
    icon: Shovel,
    division: "/divisions/specialty",
    supporting: ["/divisions/sustainables", "/divisions/safety"],
    kicker: ["Core capability 03", "From the ground up."],
    heroText:
      "Site work, utility systems, underground utilities, earthwork, and grading—self-performed with RAS crews and equipment to prepare and protect the ground every facility stands on.",
    statement: ["Excavate.", "Grade.", "Connect.", "Build on it."],
    metaTitle: "Civil, Site Work & Underground Utilities | Right Angle Solutions",
    metaDescription:
      "Site work, earthwork and grading, utility systems and underground utilities for facilities and installations. NAICS 237990 and 237310. Self-performed crews.",
    images: {
      hero: ras(
        "facility-maintenance-6",
        "RAS work truck with an excavator and loader on an active civil site",
      ),
      gallery: [
        ras("facility-maintenance-7", "Excavated and formed foundation work beside a new building"),
        ras("coast-to-coast", "Roadside work zone with traffic control at sunrise"),
      ],
    },
    overview: {
      title: "The work beneath every facility.",
      paragraphs: [
        "Every building, parking area, and installation depends on what lies underneath it: graded and compacted ground, drainage that works, and utilities that reach where they need to go. RAS delivers that civil and utility work with its own crews and equipment—so the people moving dirt answer to the same team that is accountable for the finished project.",
        "Our civil scope runs from site preparation, excavation, earthwork, and grading to utility systems and underground utilities, along with paving, streets, and parking. RAS is registered under NAICS 237990 (Other Heavy & Civil Engineering Construction) and 237310 (Highway, Street & Bridge Construction).",
        "Civil work rarely happens on a blank site. We plan excavation around live utilities, active traffic, and operating facilities—with confined space–qualified crews for vaults and underground systems and a safety plan built before the first bucket of soil moves.",
      ],
    },
    scope: [
      {
        title: "Site work",
        text: "Site preparation, layout and pads for new and expanded facilities.",
        icon: MapPinned,
      },
      {
        title: "Earthwork & grading",
        text: "Excavation, fill, compaction and finish grading.",
        icon: Shovel,
      },
      {
        title: "Utility systems",
        text: "Installation and tie-ins for the systems a facility runs on.",
        icon: PlugZap,
      },
      {
        title: "Underground utilities",
        text: "Trenching and underground utility work, planned around live lines.",
        icon: Network,
      },
      {
        title: "Paving & parking",
        text: "Streets, parking lots, striping and ADA improvements.",
        icon: Route,
      },
      {
        title: "Drainage",
        text: "Grading and drainage that move water where it belongs.",
        icon: Droplets,
      },
    ],
    approach: [
      "We survey the site, locate existing utilities, and understand how traffic and operations move around it.",
      "Permits, utility locates, traffic control and equipment are in place before excavation begins.",
      "RAS crews and equipment self-perform the work with a site-specific safety plan.",
      "Ground and utilities built to last—ready for what goes on top.",
    ],
    environments: [
      "Industrial & manufacturing sites",
      "Government installations",
      "Utility corridors",
      "Commercial campuses & parking areas",
      "Streets & roadways",
    ],
    proof: ["usmc-camp-pendleton", "frito-lay", "disneyland-resort"],
    naics: ["237990", "237310", "238990"],
    credentials: ["OSHA 10 & 30", "Confined Space", "HAZWOPER 40"],
    markets: [
      "/markets/infrastructure",
      "/markets/federal-defense",
      "/markets/commercial-industrial",
    ],
    stats: [
      { icon: Shovel, value: "237990", label: "NAICS", caption: "Heavy & civil construction" },
      { icon: Route, value: "237310", label: "NAICS", caption: "Highway, street & bridge" },
      { icon: Droplets, value: "USMC", caption: "Camp Pendleton stormwater program" },
      { icon: HardHat, value: "Self-performed", caption: "RAS crews & equipment" },
    ],
    faqs: [
      {
        question: "What civil and utility work does RAS perform?",
        answer:
          "RAS performs site work, utility systems, underground utilities, earthwork and grading, along with paving, streets and parking, using its own crews and equipment.",
      },
      {
        question: "Which NAICS codes cover RAS civil work?",
        answer:
          "RAS civil work is registered under NAICS 237990 (Other Heavy & Civil Engineering Construction) and 237310 (Highway, Street & Bridge Construction), with specialty trade work under 238990.",
      },
      {
        question: "Can RAS work around live utilities and traffic?",
        answer:
          "Yes. RAS plans excavation around existing utilities, active traffic and operating facilities, with confined space–qualified crews for vaults and underground systems.",
      },
    ],
    related: [
      "stormwater-water-systems",
      "construction-renovation",
      "emergency-response",
      "program-project-management",
    ],
  },

  /* ------------------------------------------ Stormwater & Water Systems -- */
  {
    id: "stormwater-water-systems",
    path: "/capabilities/stormwater-water-systems",
    title: "Stormwater & Water Systems",
    summary: "Drainage, stormwater management, pump stations, pipelines",
    icon: Droplets,
    division: "/divisions/sustainables",
    supporting: ["/divisions/specialty", "/divisions/safety"],
    kicker: ["Core capability 04", "Water that keeps moving."],
    heroText:
      "Drainage, stormwater management, pump stations, and pipelines—inspected, cleaned, repaired, and kept compliant by the team behind the U.S. Marine Corps stormwater program at Camp Pendleton.",
    statement: ["Inspect.", "Clean.", "Repair.", "Comply."],
    metaTitle: "Stormwater, Pump Station & Pipeline Services | RAS",
    metaDescription:
      "Drainage, stormwater management, pump stations and pipelines: CCTV inspection, hydro-jetting, pipe repair, CIPP lining and NPDES compliance. NAICS 237110.",
    images: {
      hero: ras(
        "environmental-hero",
        "RAS technician inspecting the interior of a large stormwater pipe",
      ),
      gallery: [
        ras("water-stormwater", "Labeled stormwater line in a facility utility space"),
        ras(
          "environmental-specialty",
          "RAS-branded vacuum tanker truck used for pipeline cleaning and hydro-jetting",
        ),
      ],
    },
    overview: {
      title: "Stormwater and water systems that perform when it rains.",
      paragraphs: [
        "Drainage, stormwater networks, pump stations, and pipelines are invisible until they fail—then they flood buildings, shut down operations, and trigger regulatory exposure. RAS keeps them working, from routine inspection and cleaning to repair, rehabilitation, and compliance.",
        "We delivered the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton, including asset inventory, master planning, and design, and we support water systems at the Disneyland Resort. Our crews use CCTV pipeline inspection and hydro-jetting to find and resolve problems before they escalate, and repair PVC, ABS, steel, stainless steel, transite, and cast-iron pipe with pipe fitting, welding, epoxy coatings, and slip lining (CIPP).",
        "Compliance is part of the work, not an afterthought. RAS helps facilities meet Clean Water Act and NPDES stormwater requirements (SWPPP), fats, oil and grease (FOG) programs, and local permits—as an EPA-registered contractor (EPA ID CAR000276337).",
      ],
    },
    scope: [
      {
        title: "Drainage",
        text: "Storm drains, culverts, catch basins and drainage systems.",
        icon: Waves,
      },
      {
        title: "Stormwater management",
        text: "Programs, maintenance and Clean Water Act / NPDES compliance.",
        icon: Droplets,
      },
      {
        title: "Pump & lift stations",
        text: "Maintenance, repair and emergency service for pump stations.",
        icon: Gauge,
      },
      {
        title: "Pipelines",
        text: "Repair and rehabilitation of all common pipe materials.",
        icon: Network,
      },
      {
        title: "CCTV & hydro-jetting",
        text: "Camera inspection and high-pressure cleaning.",
        icon: ScanSearch,
      },
      {
        title: "Lining & coatings",
        text: "Cured-in-place slip lining (CIPP) and epoxy coatings.",
        icon: ShieldCheck,
      },
    ],
    approach: [
      "We inventory and inspect the system, map its condition, and identify the regulatory obligations attached to it.",
      "Inspection data, permits and confined-space plans are in hand before crews go below grade.",
      "Certified crews clean, repair and rehabilitate with minimal disruption to the facility.",
      "A compliant system that drains, pumps and flows—and records to prove it.",
    ],
    environments: [
      "Military installations",
      "Theme parks & venues",
      "Industrial facilities",
      "Municipal & utility systems",
      "Commercial campuses",
    ],
    proof: ["usmc-camp-pendleton", "disneyland-resort"],
    naics: ["237110", "562998"],
    credentials: ["Confined Space", "HAZWOPER 40", "OSHA 10 & 30"],
    markets: ["/markets/infrastructure", "/markets/sustainability", "/markets/federal-defense"],
    stats: [
      { icon: Droplets, value: "USMC", caption: "Camp Pendleton stormwater program" },
      { icon: Layers, value: "237110", label: "NAICS", caption: "Water & sewer line" },
      { icon: BadgeCheck, value: "EPA", label: "Registered", caption: "CAR000276337" },
      { icon: ScanSearch, value: "CCTV", caption: "Pipeline inspection & hydro-jetting" },
    ],
    faqs: [
      {
        question: "What stormwater and water system services does RAS provide?",
        answer:
          "RAS provides drainage, stormwater management, pump and lift station service, and pipeline repair and rehabilitation—including CCTV inspection, hydro-jetting, epoxy coatings and slip lining (CIPP).",
      },
      {
        question: "Has RAS delivered stormwater work for the federal government?",
        answer:
          "Yes. RAS delivered the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton, including asset inventory, master planning and design.",
      },
      {
        question: "Can RAS help with NPDES and Clean Water Act compliance?",
        answer:
          "Yes. RAS supports Clean Water Act / NPDES stormwater compliance (SWPPP), FOG compliance and industrial wastewater discharge requirements, and is registered with the EPA (ID CAR000276337).",
      },
    ],
    related: [
      "civil-utility-infrastructure",
      "emergency-response",
      "operations-maintenance",
      "program-project-management",
    ],
  },

  /* ---------------------------------------------------- Emergency Response -- */
  {
    id: "emergency-response",
    path: "/capabilities/emergency-response",
    title: "Emergency Response",
    summary: "24/7/365 response, disaster recovery, infrastructure failure response",
    icon: Siren,
    division: "/divisions/safety",
    supporting: ["/divisions/support", "/divisions/sustainables"],
    kicker: ["Core capability 05", "Any hour. Any day."],
    heroText:
      "24/7/365 emergency response, disaster recovery, and infrastructure failure response—one call mobilizes the people, equipment, and expertise to stabilize the situation and restore operations.",
    statement: ["Call.", "Mobilize.", "Stabilize.", "Restore."],
    metaTitle: "24/7 Emergency Response & Disaster Recovery | RAS",
    metaDescription:
      "24/7/365 emergency response, disaster recovery and infrastructure failure response. HAZWOPER 40 and FEMA incident management–trained crews. Call (855) 218-0440.",
    images: {
      hero: ras(
        "environment-crew",
        "RAS vacuum truck and crew responding at night behind traffic barricades",
      ),
      gallery: [
        ras(
          "safety-environmental-team",
          "RAS supervisor in an RAS vest coordinating crew members in protective suits",
        ),
        ras(
          "safety-rescue",
          "Rescue technicians preparing a stretcher for a confined space rescue",
        ),
      ],
    },
    overview: {
      title: "When something fails, one call does the rest.",
      paragraphs: [
        "A burst line, a flooded building, a spill, a collapsed drain—failures do not wait for business hours, and every hour of downtime costs. RAS provides 24/7/365 emergency response for disaster recovery and infrastructure failure, so you are never left searching for help in the middle of an event.",
        "One call to (855) 218-0440 mobilizes labor, equipment, and resources. Our crews hold 40-hour HAZWOPER certification and FEMA incident management training, are confined space qualified, and arrive with vacuum trucks and response equipment to stabilize the situation, protect people and property, and restore operations.",
        "Because the same team that responds also maintains and builds, recovery doesn’t stop at the emergency. We document what happened, repair the root cause, and help you reduce the risk of it happening again.",
      ],
    },
    scope: [
      {
        title: "24/7/365 response",
        text: "A live emergency line and crews ready around the clock.",
        icon: AlarmClock,
      },
      {
        title: "Disaster recovery",
        text: "Stabilization, cleanup and restoration after major events.",
        icon: LifeBuoy,
      },
      {
        title: "Infrastructure failure",
        text: "Pipe, drainage, pump and utility failures resolved fast.",
        icon: Siren,
      },
      {
        title: "Flood & water mitigation",
        text: "Flood response with water and mold mitigation and repair.",
        icon: Waves,
      },
      {
        title: "Hazardous spill response",
        text: "Containment and mitigation by HAZWOPER-certified crews.",
        icon: Biohazard,
      },
      {
        title: "Incident coordination",
        text: "FEMA incident management–trained leadership on scene.",
        icon: ClipboardCheck,
      },
    ],
    approach: [
      "We triage the call immediately: what failed, who is at risk, and what has to keep running.",
      "Labor, equipment and resources mobilize at once, with safety and access planned en route.",
      "Credentialed crews stabilize the scene, protect people and property, and contain the damage.",
      "Operations restored, root cause repaired, and a documented record of the response.",
    ],
    environments: [
      "Manufacturing & distribution",
      "Theme parks & live venues",
      "Government installations",
      "Utility & stormwater systems",
      "Commercial & retail properties",
    ],
    proof: ["disneyland-resort"],
    naics: ["562910"],
    credentials: [
      "HAZWOPER 40",
      "FEMA Incident Management Training",
      "Confined Space",
      "CPR / First Aid AED",
    ],
    markets: [
      "/markets/commercial-industrial",
      "/markets/federal-defense",
      "/markets/infrastructure",
    ],
    stats: [
      { icon: Clock3, value: "24/7/365", caption: "Emergency response" },
      { icon: Siren, value: "FEMA", label: "Incident Mgmt", caption: "Trained leadership" },
      { icon: Biohazard, value: "40-Hour", label: "HAZWOPER", caption: "Certified personnel" },
      { icon: MapPinned, value: "Nationwide", caption: "Deployment capability" },
    ],
    faqs: [
      {
        question: "How do I reach RAS in an emergency?",
        answer:
          "Call the RAS 24-hour emergency line at (855) 218-0440, any day of the year. You can also submit a service request online through the RAS client hub.",
      },
      {
        question: "What emergencies does RAS respond to?",
        answer:
          "RAS responds to infrastructure failures, flooding, water and mold damage, hazardous material spills, and disaster recovery events, with HAZWOPER 40–certified and FEMA incident management–trained crews.",
      },
      {
        question: "Does RAS repair the cause after the emergency?",
        answer:
          "Yes. Because RAS also maintains and builds facilities and infrastructure, the same accountable team repairs the root cause and helps reduce the risk of recurrence.",
      },
    ],
    related: [
      "stormwater-water-systems",
      "facility-support-services",
      "expeditionary-oconus-support",
      "civil-utility-infrastructure",
    ],
  },

  /* ------------------------------------------- Operations & Maintenance -- */
  {
    id: "operations-maintenance",
    path: "/capabilities/operations-maintenance",
    title: "Operations & Maintenance",
    summary: "Preventive maintenance, reactive maintenance, facility reliability",
    icon: Cog,
    division: "/divisions/services",
    supporting: ["/divisions/strategic", "/divisions/support"],
    kicker: ["Core capability 06", "Reliability by design."],
    heroText:
      "Preventive maintenance, reactive maintenance, and reliability programs that keep plumbing, electrical, mechanical and life-safety systems performing—so failures are rare and recoveries are fast.",
    statement: ["Prevent.", "Respond.", "Improve.", "Repeat."],
    metaTitle: "Operations & Maintenance (O&M) Services | Right Angle Solutions",
    metaDescription:
      "Preventive and reactive maintenance and facility reliability for plumbing, electrical, HVAC, pumps and life-safety systems. Planned or 24/7/365 service.",
    images: {
      hero: ras("water-pipe", "Technician servicing pumps and controls in a mechanical room"),
      gallery: [
        ras("water-specialty", "Technician maintaining vertical pumps in a pump room"),
        ras("water-environment", "Technician inspecting piping in a facility crawl space"),
      ],
    },
    overview: {
      title: "Maintenance that prevents the emergency.",
      paragraphs: [
        "The cheapest failure is the one that never happens. RAS operations and maintenance programs combine preventive maintenance—scheduled, documented, and tied to the equipment that matters most—with reactive maintenance crews who restore service fast when something does break.",
        "Our technicians maintain the systems facilities run on: plumbing, electrical, mechanical (HVAC), pumps, fire and life-safety systems, roofing, doors, and dock equipment. We build each program around your site, your budget, and your operational requirements, and work to manufacturer and industry standards.",
        "O&M is where long relationships are earned. Our maintenance work spans more than 13 years at the Disneyland Resort and nationwide maintenance programs for PepsiCo—and the maintenance data we collect feeds lifecycle and capital planning that keeps budgets ahead of failures.",
      ],
    },
    scope: [
      {
        title: "Preventive maintenance",
        text: "Scheduled, documented programs for critical equipment.",
        icon: CalendarClock,
      },
      {
        title: "Reactive maintenance",
        text: "On-call crews that restore service quickly.",
        icon: Wrench,
      },
      {
        title: "Facility reliability",
        text: "Fewer failures, longer asset life, better uptime.",
        icon: Gauge,
      },
      {
        title: "Mechanical & HVAC",
        text: "Heating, cooling, ventilation and mechanical systems.",
        icon: Thermometer,
      },
      {
        title: "Electrical & plumbing",
        text: "Troubleshooting, repair and additions.",
        icon: PlugZap,
      },
      {
        title: "Life safety",
        text: "Fire and life-safety system support.",
        icon: ShieldCheck,
      },
    ],
    approach: [
      "We inventory equipment, review its history, and rank assets by operational risk.",
      "A maintenance schedule, staffing plan and reporting cadence are set before the program starts.",
      "Trained technicians perform preventive and reactive work to manufacturer and industry standards.",
      "Higher reliability, fewer emergencies, and data that informs your capital plan.",
    ],
    environments: [
      "Manufacturing plants",
      "Distribution centers",
      "Theme parks & attractions",
      "Government facilities",
      "Corporate campuses",
    ],
    proof: ["pepsico", "disneyland-resort"],
    naics: ["561210"],
    credentials: ["OSHA 10 & 30", "Confined Space", "CPR / First Aid AED"],
    markets: ["/markets/commercial-industrial", "/markets/federal-defense"],
    stats: [
      {
        icon: CalendarDays,
        value: "13+",
        label: "Years",
        caption: "Supporting the Disneyland Resort",
      },
      {
        icon: CircleDollarSign,
        value: "$38M+",
        label: "PepsiCo",
        caption: "Facility operations & maintenance",
      },
      { icon: Clock3, value: "24/7/365", caption: "Reactive response" },
      { icon: Layers, value: "561210", label: "NAICS", caption: "Facility Support Services" },
    ],
    faqs: [
      {
        question: "What is included in an RAS O&M program?",
        answer:
          "RAS O&M programs combine preventive maintenance schedules, reactive maintenance with on-call staff, and facility reliability improvements across plumbing, electrical, mechanical (HVAC), pumps and life-safety systems.",
      },
      {
        question: "Does RAS provide reactive maintenance after hours?",
        answer:
          "Yes. RAS services are available on a planned or emergency basis, backed by a 24/7/365 emergency line at (855) 218-0440.",
      },
      {
        question: "How does maintenance connect to capital planning?",
        answer:
          "Maintenance records feed RAS lifecycle and predictive failure analysis, which informs capital investment strategy so budgets address assets before they fail.",
      },
    ],
    related: [
      "facility-support-services",
      "program-project-management",
      "emergency-response",
      "stormwater-water-systems",
    ],
  },

  /* -------------------------------------- Expeditionary & OCONUS Support -- */
  {
    id: "expeditionary-oconus-support",
    path: "/capabilities/expeditionary-oconus-support",
    title: "Expeditionary & OCONUS Support",
    summary: "Remote, contingency, expeditionary and international support",
    icon: Globe,
    division: "/divisions/support",
    supporting: ["/divisions/safety", "/divisions/services"],
    kicker: ["Core capability 07", "Wherever the mission is."],
    heroText:
      "Remote, contingency, expeditionary, and international support—rapid mobilization of labor, equipment, and resources for missions inside and outside the continental United States.",
    statement: ["Mobilize.", "Deploy.", "Sustain.", "Return."],
    metaTitle: "Expeditionary & OCONUS Contractor Support | RAS",
    metaDescription:
      "Remote, contingency, expeditionary and international (OCONUS) support: rapid mobilization of labor, equipment and resources. Active SAM, CAGE 6BTA7.",
    images: {
      hero: ras(
        "about-environment",
        "RAS service truck and vacuum tanker mobilizing to a remote site",
      ),
      gallery: [
        ras("coast-to-coast", "RAS equipment staged along a roadway at sunrise"),
        ras(
          "safety-environmental-team",
          "RAS supervisor in an RAS vest briefing crew members in protective equipment",
        ),
      ],
    },
    overview: {
      title: "Built to deploy—not just to show up.",
      paragraphs: [
        "Some missions happen far from a supply house: remote sites, contingency operations, expeditionary requirements, and work outside the continental United States (OCONUS). RAS is structured to rapidly assess complex challenges, mobilize resources, and execute in exactly those conditions.",
        "Expeditionary support starts long before arrival. We plan personnel, credentials, equipment, logistics, and site access up front, then deploy a self-sufficient team under a single point of accountability from mobilization to demobilization. Our people are trained in OSHA 10/30 and HAZWOPER 40, and our team includes TWIC credential holders.",
        "For federal customers, RAS is contract-ready: active SAM registration (UEI TZGZZKMX8T44, CAGE 6BTA7), PIEE and SPRS registered, CMMC Level 1 with NIST 800-171 compliance planning, and registered under NAICS 561990 (All Other Support Services).",
      ],
    },
    scope: [
      {
        title: "Remote site support",
        text: "Crews and equipment where local resources are thin.",
        icon: MapPinned,
      },
      {
        title: "Contingency operations",
        text: "Support that scales when plans change fast.",
        icon: Siren,
      },
      {
        title: "Expeditionary support",
        text: "Self-sufficient teams for austere environments.",
        icon: Anchor,
      },
      {
        title: "International (OCONUS)",
        text: "Support outside the continental United States.",
        icon: Globe,
      },
      {
        title: "Rapid mobilization",
        text: "Labor, equipment and resources moved quickly.",
        icon: Truck,
      },
      {
        title: "Credentialed workforce",
        text: "OSHA, HAZWOPER and TWIC-credentialed personnel.",
        icon: UsersRound,
      },
    ],
    approach: [
      "We confirm the mission, the location, the timeline, and the people and credentials it requires.",
      "Personnel, equipment, logistics and site access are arranged before the team deploys.",
      "A self-sufficient team executes under one point of accountability.",
      "Mission support that scales up or down—and demobilizes cleanly.",
    ],
    environments: [
      "Military installations",
      "Remote & austere sites",
      "Contingency operations",
      "International locations",
      "Critical infrastructure",
    ],
    proof: [],
    naics: ["561990"],
    credentials: ["TWIC Credential Holders", "OSHA 10 & 30", "HAZWOPER 40", "CMMC Level 1"],
    markets: ["/markets/federal-defense"],
    stats: [
      { icon: Globe, value: "OCONUS", caption: "International support" },
      { icon: MapPinned, value: "Nationwide", caption: "Deployment capability" },
      { icon: BadgeCheck, value: "TWIC", caption: "Credential holders" },
      { icon: Landmark, value: "6BTA7", label: "CAGE", caption: "Active SAM registration" },
    ],
    faqs: [
      {
        question: "What does OCONUS support mean?",
        answer:
          "OCONUS means outside the continental United States. RAS provides remote, contingency, expeditionary and international support alongside nationwide deployment capability.",
      },
      {
        question: "How quickly can RAS mobilize?",
        answer:
          "RAS is structured for rapid mobilization of labor, equipment and resources, with 24/7/365 response capability for urgent requirements.",
      },
      {
        question: "Is RAS registered for federal contracting?",
        answer:
          "Yes. RAS has an active SAM registration (UEI TZGZZKMX8T44, CAGE 6BTA7), is PIEE and SPRS registered, is CMMC Level 1 with NIST 800-171 compliance planning, and is an NMSDC-certified Minority Business Enterprise.",
      },
    ],
    related: [
      "emergency-response",
      "program-project-management",
      "facility-support-services",
      "civil-utility-infrastructure",
    ],
  },

  /* --------------------------------------- Program & Project Management -- */
  {
    id: "program-project-management",
    path: "/capabilities/program-project-management",
    title: "Program & Project Management",
    summary: "Multi-site programs, stakeholder coordination, schedule & budget control",
    icon: ClipboardList,
    division: "/divisions/strategic",
    supporting: ["/divisions/services", "/divisions/sustainables"],
    kicker: ["Core capability 08", "In control, at every site."],
    heroText:
      "Multi-site programs, stakeholder coordination, and schedule and budget control—one accountable team that plans the work, manages it across every location, and delivers it.",
    statement: ["Plan.", "Coordinate.", "Control.", "Deliver."],
    metaTitle: "Program & Project Management | Right Angle Solutions",
    metaDescription:
      "Multi-site program management, stakeholder coordination and schedule and budget control—$68M+ in combined client program value, including PepsiCo and USMC.",
    images: {
      hero: {
        src: "/images/hero-site-lead.jpg",
        alt: "RAS site lead in an RAS safety vest overseeing an active construction site",
      },
      gallery: [
        ras(
          "facility-specialty",
          "Completed facility delivered at the end of a construction program",
        ),
        ras("warehouse-construction", "Newly delivered warehouse interior ready for operations"),
      ],
    },
    overview: {
      title: "Large programs fail in the gaps. We close them.",
      paragraphs: [
        "Multi-site programs break down between sites, between stakeholders, and between the budget and the field. RAS program and project management closes those gaps: one team that plans the program, coordinates every stakeholder, and controls schedule and budget from kickoff through closeout.",
        "Our record includes nationwide multi-site programs for PepsiCo, a $7.2 million design-build EV charging infrastructure program across multiple Frito-Lay manufacturing sites, the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton, and construction management for General Dynamics Aerospace. Together, RAS client programs total more than $68 million.",
        "Because RAS also executes the work, our plans are grounded in what it really takes in the field. Leadership gets clear, executive-level reporting; site teams get a plan they can build.",
      ],
    },
    scope: [
      {
        title: "Multi-site programs",
        text: "One standard, one schedule, every location.",
        icon: Network,
      },
      {
        title: "Stakeholder coordination",
        text: "Owners, tenants, users, regulators and trades aligned.",
        icon: UsersRound,
      },
      {
        title: "Schedule control",
        text: "Sequencing and look-aheads that hold the dates.",
        icon: CalendarClock,
      },
      {
        title: "Budget control",
        text: "Cost tracking, forecasting and change management.",
        icon: CircleDollarSign,
      },
      {
        title: "Planning & asset inventory",
        text: "Asset inventory, master planning and design.",
        icon: MapIcon,
      },
      {
        title: "Executive reporting",
        text: "Clear summaries for leadership decisions.",
        icon: ChartLine,
      },
    ],
    approach: [
      "We define the mission, the stakeholders, the constraints, and what success looks like at every site.",
      "Clear scopes, sequencing and controls remove ambiguity before it becomes cost.",
      "Disciplined coordination keeps every site, trade and stakeholder aligned.",
      "Programs delivered on schedule and on budget—with the data to prove it.",
    ],
    environments: [
      "Multi-site manufacturing portfolios",
      "Distribution networks",
      "Military installations",
      "Aerospace facilities",
      "Corporate & institutional campuses",
    ],
    proof: ["pepsico", "frito-lay", "usmc-camp-pendleton", "general-dynamics-aerospace"],
    naics: ["541990"],
    credentials: ["NIST 800-171 Compliance Planning", "CMMC Level 1", "NMSDC MBE Certified"],
    markets: [
      "/markets/commercial-industrial",
      "/markets/federal-defense",
      "/markets/sustainability",
    ],
    stats: [
      {
        icon: CircleDollarSign,
        value: "$68M+",
        label: "Combined",
        caption: "Client program value",
      },
      { icon: EvCharger, value: "$7.2M", label: "Program", caption: "Frito-Lay EV charging" },
      { icon: Network, value: "Multi-site", caption: "Nationwide programs" },
      { icon: FileCheck2, value: "541990", label: "NAICS", caption: "Professional & technical" },
    ],
    faqs: [
      {
        question: "What does RAS program management include?",
        answer:
          "RAS program and project management covers multi-site programs, stakeholder coordination, schedule and budget control, asset inventory and master planning, construction management and executive-level reporting.",
      },
      {
        question: "What programs has RAS managed?",
        answer:
          "RAS has managed nationwide multi-site programs for PepsiCo, a $7.2 million design-build EV charging program across multiple Frito-Lay manufacturing sites, and the U.S. Marine Corps stormwater infrastructure program at Camp Pendleton.",
      },
      {
        question: "Does RAS also perform the work it manages?",
        answer:
          "Yes. RAS self-performs across the trades, so its programs are planned by the same accountable team that delivers them in the field.",
      },
    ],
    related: [
      "construction-renovation",
      "facility-support-services",
      "stormwater-water-systems",
      "operations-maintenance",
    ],
  },
];

export const capabilityById = Object.fromEntries(
  capabilities.map((capability) => [capability.id, capability]),
) as Record<string, Capability>;

export function getCapability(id: string): Capability {
  const capability = capabilityById[id];
  if (!capability) throw new Error(`Unknown capability: ${id}`);
  return capability;
}

/** Capabilities a division leads. */
export const capabilitiesLedBy = (path: DivisionPath) =>
  capabilities.filter((capability) => capability.division === path);

/** Capabilities a division leads or supports. */
export const capabilitiesFor = (path: DivisionPath) =>
  capabilities.filter(
    (capability) => capability.division === path || capability.supporting.includes(path),
  );
