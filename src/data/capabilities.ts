/**
 * The eight core capabilities from the RAS Capability Statement, each with its
 * own page at /capabilities/<id>. Facts (figures, past performance, NAICS
 * codes, credentials) come from the capability statement and the services RAS
 * publishes; nothing here is estimated or invented.
 *
 * Capabilities stand on their own: they are not assigned to divisions. Only
 * pair a capability with a division when the owner explicitly asks for it.
 */
import { EMERGENCY_PHONE } from "./contact";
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
  /** One short line above the hero title, e.g. "Mission-ready facilities." */
  kicker: string;
  heroText: string;
  statement: string[];
  metaTitle: string;
  metaDescription: string;
  images: { hero: CapabilityImage; gallery: [CapabilityImage, CapabilityImage] };
  /** "How RAS delivers it": a headline, one-sentence lead and 3–4 proof points. */
  overview: { title: string; lead: string; points: { label: string; text: string }[] };
  /** What's included — six scope areas. */
  scope: { title: string; text: string; icon: LucideIcon }[];
  /** Understand the mission → Remove obstacles → Execute with precision → Deliver results. */
  approach: [string, string, string, string];
  environments: string[];
  /** Past performance ids (company.ts). */
  proof: string[];
  naics: string[];
  /** Credential slugs (from /admin › Credentials); unpublished ones are skipped. */
  credentials: string[];
  stats: CapabilityStat[];
  faqs: Faq[];
  related: string[];
};

/** RAS field photography (public/images/field). */
const field = (name: string, alt: string): CapabilityImage => ({
  src: `/images/field/${name}.jpg`,
  alt,
});

export const capabilities: Capability[] = [
  /* -------------------------------------------- Facility Support Services -- */
  {
    id: "facility-support-services",
    path: "/capabilities/facility-support-services",
    title: "Facility Support Services",
    summary: "Facility maintenance, base operations support, sustainment & range maintenance",
    icon: Building2,
    kicker: "Mission-ready facilities.",
    heroText:
      "Facility support services, facility maintenance and facility sustainment—operations, repairs, renovations and base operations support—that keep campuses, plants and mission-critical installations running.",
    statement: ["Operate.", "Repair.", "Sustain.", "Every day."],
    metaTitle: "Facility Support Services & Base Operations Support | RAS",
    metaDescription:
      "Facility support services, base operations support (BOS), facility sustainment, facility operations and range maintenance for commercial and federal sites.",
    images: {
      hero: field(
        "aerial-lift-ceiling",
        "Two RAS technicians in RAS safety vests working overhead from an aerial lift",
      ),
      gallery: [
        field(
          "warehouse-dock-fans",
          "Loading dock doors inside a distribution warehouse, kept in service with dock fans and safety bollards",
        ),
        field(
          "guardrails-charging",
          "Yellow guardrails protecting forklift charging stations in a warehouse",
        ),
      ],
    },
    overview: {
      title: "The team that keeps your facility mission-ready.",
      lead: "The everyday work that decides whether an operation runs or stalls—operations, repairs, renovations and sustainment from one accountable partner.",
      points: [
        {
          label: "Self-performed",
          text: "Our own crews keep building systems online, repair what breaks and renovate as needs change.",
        },
        {
          label: "One contract",
          text: "Every trade we don’t self-perform is coordinated under the same contract—no handoffs, no gaps.",
        },
        {
          label: "Proven where it can’t stop",
          text: "13+ years supporting a major theme park resort; nationwide programs for a global food & beverage manufacturer.",
        },
      ],
    },
    scope: [
      {
        title: "Base operations support",
        text: "Facility operations and base operations support (BOS) that keep buildings, grounds and systems working day to day.",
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
        title: "Facility sustainment",
        text: "Sustainment that keeps assets in service and performing across their life cycle.",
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
      "Manufacturing & distribution facilities",
      "Government & military installations",
      "Theme parks & live venues",
      "Corporate & institutional campuses",
      "Municipal & utility facilities",
      "Water & wastewater plants",
    ],
    proof: ["theme-park-resort", "food-beverage-programs", "aerospace-design-build"],
    naics: ["561210", "561790", "811310", "561990"],
    credentials: ["osha-10-30", "confined-space", "cpr-first-aid-aed"],
    stats: [
      { icon: Network, value: "Nationwide", caption: "Multi-site facility programs" },
      {
        icon: CalendarDays,
        value: "13+",
        label: "Years",
        caption: "With our longest-standing client",
      },
      {
        icon: Layers,
        value: "{{!code:561210}}",
        label: "NAICS",
        caption: "Facility Support Services",
      },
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
          "Yes. RAS runs nationwide, multi-site facility programs—including nationwide facility operations, maintenance, and construction programs for a global food and beverage manufacturer.",
      },
      {
        question: "Which NAICS code covers RAS facility support work?",
        answer:
          "RAS facility support work is registered under {{naics:561210}}. RAS holds {{sam_ids}}.",
      },
      {
        question: "Does RAS provide base operations support (BOS) and range maintenance?",
        answer:
          "Yes. RAS provides base operations support for government and military installations—facility operations, facility maintenance, repairs and facility sustainment—along with range maintenance and range operations support, under one contract with self-performing crews.",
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
    summary: "General construction services, design-build, EPC & tenant improvements",
    icon: Construction,
    kicker: "Built around operations.",
    heroText:
      "General construction for commercial and industrial facilities—institutional building, design-build and EPC delivery, and tenant improvements—sequenced to keep active facilities running while the work gets done.",
    statement: ["Design.", "Build.", "Improve.", "Deliver."],
    metaTitle: "General Construction & Design-Build Contractor | RAS",
    metaDescription:
      "General construction services for commercial and industrial facilities: design-build and EPC delivery, tenant improvements and construction management.",
    images: {
      hero: field(
        "new-building-docks",
        "A newly completed building with loading docks and a fresh concrete apron",
      ),
      gallery: [
        field(
          "distribution-center-interior",
          "A newly finished distribution center interior with a polished concrete floor",
        ),
        field(
          "foundation-formwork-steel",
          "Steel concrete forms set for a new foundation beside a metal building",
        ),
      ],
    },
    overview: {
      title: "Construction that respects the operation around it.",
      lead: "Commercial, institutional, design-build and tenant-improvement work—planned for facilities that keep producing, shipping and serving people while we build.",
      points: [
        {
          label: "Built around live sites",
          text: "Work is sequenced, occupants protected and trades coordinated so the operation never becomes collateral damage.",
        },
        {
          label: "Permit to closeout",
          text: "Entitlement, engineering and permitting through construction and closeout—including design-build work for an aerospace manufacturer.",
        },
        {
          label: "One contract",
          text: "Design-build puts design and construction under one contract: faster decisions, accountability never split.",
        },
      ],
    },
    scope: [
      {
        title: "General construction",
        text: "New construction for commercial and industrial facilities.",
        icon: Building2,
      },
      {
        title: "Institutional construction",
        text: "Projects for public, educational and government owners.",
        icon: Landmark,
      },
      {
        title: "Design-build & EPC",
        text: "One contract from engineering and procurement through construction and completion.",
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
      "Manufacturing & distribution",
      "Government & military buildings",
      "Retail & commercial properties",
      "Utility & treatment facilities",
      "EV charging & energy sites",
    ],
    proof: ["aerospace-design-build", "food-beverage-programs", "ev-charging-program"],
    naics: ["236220", "236210", "238110", "238160", "238210", "238220", "238290"],
    credentials: ["osha-10-30", "nmsdc-mbe"],
    stats: [
      { icon: DraftingCompass, value: "Design-Build", caption: "Single-source delivery" },
      {
        icon: Layers,
        value: "{{!code:236220}}",
        label: "NAICS",
        caption: "Commercial & institutional",
      },
      { icon: Network, value: "Nationwide", caption: "Programs incl. construction" },
      {
        icon: BadgeCheck,
        value: "Trusted",
        label: "Partner",
        caption: "Aerospace & manufacturing clients",
      },
    ],
    faqs: [
      {
        question: "Is RAS bonded for construction projects?",
        answer:
          "Yes. RAS carries bonding capacity of {{!bonding}}. RAS also holds {{cslb}}, with classifications {{cslb_classes}}.",
      },
      {
        question: "Does RAS deliver design-build projects?",
        answer:
          "Yes. RAS delivers design-build projects, including design-build facility improvements for an aerospace manufacturer and a design-build EV charging infrastructure program across multiple manufacturing sites.",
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
      {
        question: "Does RAS deliver EPC (engineering, procurement and construction) projects?",
        answer:
          "Yes. RAS delivers design-build and EPC projects, bringing engineering, procurement of equipment and materials, and construction under one contract. RAS also provides construction management for owners who run their own design team.",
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
    summary: "Site development, utility infrastructure & infrastructure support",
    icon: Shovel,
    kicker: "From the ground up.",
    heroText:
      "Civil infrastructure and site development—site work, utility infrastructure, underground utilities, earthwork and grading—self-performed with RAS crews and equipment to prepare and protect the ground every facility stands on.",
    statement: ["Excavate.", "Grade.", "Connect.", "Build on it."],
    metaTitle: "Civil Infrastructure & Site Development Contractor | RAS",
    metaDescription:
      "Civil infrastructure and site development: earthwork, grading, utility infrastructure and utility maintenance for facilities and installations, self-performed.",
    images: {
      hero: field("grader-sitework", "A motor grader preparing a site for paving"),
      gallery: [
        field(
          "subgrade-compaction",
          "A crew compacting a graded excavation as a track loader and excavator work behind",
        ),
        field(
          "excavator-trenching",
          "A mini excavator digging a footing trench with a grade rod and lumber laid out",
        ),
      ],
    },
    overview: {
      title: "The work beneath every facility.",
      lead: "Site preparation, earthwork, grading, utilities and paving—delivered by RAS crews and equipment, accountable for the finished project.",
      points: [
        {
          label: "Own crews & equipment",
          text: "The people moving dirt answer to the same team that is accountable for the result.",
        },
        {
          label: "Full civil scope",
          text: "Excavation, earthwork and grading through underground utilities, paving, streets and parking.",
        },
        {
          label: "Planned for live sites",
          text: "Work is planned around live utilities, active traffic and operating facilities, with confined space–qualified crews.",
        },
      ],
    },
    scope: [
      {
        title: "Site development",
        text: "Site work, preparation, layout and pads for new and expanded facilities.",
        icon: MapPinned,
      },
      {
        title: "Earthwork & grading",
        text: "Excavation, fill, compaction and finish grading.",
        icon: Shovel,
      },
      {
        title: "Utility infrastructure",
        text: "Installation, tie-ins and utility maintenance for the systems a facility runs on.",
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
      "Government & military installations",
      "Utility corridors",
      "Streets & roadways",
      "Commercial campuses & parking areas",
      "Stormwater & environmental sites",
    ],
    proof: ["federal-stormwater", "ev-charging-program", "theme-park-resort"],
    naics: ["237990", "237310", "238190", "238990"],
    credentials: ["osha-10-30", "confined-space", "hazwoper-40"],
    stats: [
      {
        icon: Shovel,
        value: "{{!code:237990}}",
        label: "NAICS",
        caption: "Heavy & civil construction",
      },
      {
        icon: Route,
        value: "{{!code:238190}}",
        label: "NAICS",
        caption: "Foundation, structure & exterior",
      },
      { icon: Droplets, value: "Federal", caption: "Stormwater infrastructure program" },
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
          "RAS civil work is registered under {{!naics:237990}}. Highway, street and bridge work falls under {{naics:237310}}. Foundation, structure and exterior work is registered under {{naics:238190}}, and specialty trade work under {{naics:238990}}.",
      },
      {
        question: "Can RAS work around live utilities and traffic?",
        answer:
          "Yes. RAS plans excavation around existing utilities, active traffic and operating facilities, with confined space–qualified crews for vaults and underground systems.",
      },
      {
        question: "Does RAS provide utility maintenance as well as new site development?",
        answer:
          "Yes. Beyond site development, RAS maintains and repairs utility infrastructure—underground utilities, drainage and utility systems—for facilities, campuses and installations, with crews and equipment that work around live utilities and traffic.",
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
    title: "Water, Wastewater & Stormwater",
    summary: "Water, wastewater & stormwater systems, pump & lift stations, environmental services",
    icon: Droplets,
    kicker: "Water, managed end to end.",
    heroText:
      "Water systems, wastewater systems and stormwater systems—pump stations, lift stations, pipelines and water reuse—inspected, cleaned, repaired and kept compliant by the team behind a federal military installation’s stormwater infrastructure program.",
    statement: ["Inspect.", "Clean.", "Repair.", "Reuse.", "Comply."],
    metaTitle: "Water, Wastewater, Stormwater & Lift Stations | RAS",
    metaDescription:
      "Water, wastewater and stormwater systems, pump stations and lift stations: CCTV inspection, hydro-jetting, CIPP lining, repairs and NPDES compliance support.",
    images: {
      hero: field(
        "wastewater-plant-crane",
        "RAS crews and a crane at a wastewater treatment plant during a membrane replacement",
      ),
      gallery: [
        field(
          "membrane-module-lift",
          "RAS crew guiding a used membrane module out of a treatment basin from an aerial lift",
        ),
        field(
          "pump-install-crew",
          "RAS crews rigging and installing a process pump at a treatment facility",
        ),
      ],
    },
    overview: {
      title: "Stormwater and water systems that perform when it rains.",
      lead: "Drainage, stormwater networks, pump stations, pipelines and treatment structures—kept working before a failure floods a building or triggers regulatory exposure.",
      points: [
        {
          label: "Find it early",
          text: "CCTV pipeline inspection and hydro-jetting resolve problems before they escalate.",
        },
        {
          label: "Repair any pipe",
          text: "PVC, ABS, steel, stainless, transite and cast iron—fitting, welding, epoxy coatings and CIPP slip lining.",
        },
        {
          label: "Stay compliant",
          text: "Clean Water Act, NPDES/SWPPP, FOG and industrial discharge programs. Backed by {{epa}} and {{cred:hazwoper-40}}-trained crews.",
        },
        {
          label: "Proven at scale",
          text: "A stormwater infrastructure program for a federal military installation; water systems at a major theme park resort.",
        },
      ],
    },
    scope: [
      {
        title: "Drainage & stormwater",
        text: "Storm drains, culverts and catch basins, with Clean Water Act / NPDES compliance.",
        icon: Waves,
      },
      {
        title: "Wastewater management",
        text: "Sewer lines, treatment-plant structures and industrial discharge / FOG compliance.",
        icon: Factory,
      },
      {
        title: "Water reuse & conservation",
        text: "Water reuse and recycling systems and water-use optimization.",
        icon: Droplets,
      },
      {
        title: "Pump & lift stations",
        text: "Maintenance, repair and emergency service for pump stations and lift stations.",
        icon: Gauge,
      },
      {
        title: "Pipelines",
        text: "Repair and rehabilitation of all common pipe materials.",
        icon: Network,
      },
      {
        title: "Inspection & rehabilitation",
        text: "CCTV inspection, hydro-jetting, CIPP slip lining and epoxy coatings.",
        icon: ScanSearch,
      },
    ],
    approach: [
      "We inventory and inspect the system, map its condition, and identify the regulatory obligations attached to it.",
      "Inspection data, permits and confined-space plans are in hand before crews go below grade.",
      "Trained crews clean, repair and rehabilitate with minimal disruption to the facility.",
      "A compliant system that drains, pumps and flows—and records to prove it.",
    ],
    environments: [
      "Military installations",
      "Municipal & utility systems",
      "Industrial facilities",
      "Theme parks & venues",
      "Commercial campuses",
      "Water reuse & treatment sites",
    ],
    proof: ["federal-stormwater", "theme-park-resort"],
    naics: ["237110", "541620"],
    credentials: ["confined-space", "hazwoper-40", "osha-10-30"],
    stats: [
      { icon: Droplets, value: "Federal", caption: "Stormwater infrastructure program" },
      { icon: Layers, value: "{{!code:237110}}", label: "NAICS", caption: "Water & sewer line" },
      { icon: BadgeCheck, value: "EPA", label: "ID", caption: "{{!epa_number}}" },
      { icon: ScanSearch, value: "CCTV", caption: "Pipeline inspection & hydro-jetting" },
    ],
    faqs: [
      {
        question: "What stormwater and water system services does RAS provide?",
        answer:
          "RAS provides drainage, stormwater management, pump and lift station service, and pipeline repair and rehabilitation—including CCTV inspection, hydro-jetting, epoxy coatings and slip lining (CIPP).",
      },
      {
        question: "Does RAS handle wastewater management and water reuse?",
        answer:
          "Yes. RAS builds, maintains and repairs water and sewer lines, lift stations and treatment-plant structures, supports industrial wastewater discharge and FOG compliance, and implements water reuse, recycling and conservation measures.",
      },
      {
        question: "Has RAS delivered stormwater work for the federal government?",
        answer:
          "Yes. RAS delivered a stormwater infrastructure program for a federal military installation, including asset inventory, master planning and design.",
      },
      {
        question: "Can RAS help with NPDES and Clean Water Act compliance?",
        answer:
          "Yes. RAS supports Clean Water Act / NPDES stormwater compliance (SWPPP), FOG compliance and industrial wastewater discharge requirements. RAS holds {{epa}}.",
      },
      {
        question: "Does RAS service lift stations and pump stations?",
        answer:
          "Yes. RAS installs, maintains, repairs and rehabilitates pump stations and lift stations—pumps, wet wells, valves and force mains—and sets up temporary bypass pumping so flow keeps moving during the work. RAS crews hold {{cred:confined-space}} training for wet well entry.",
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
    summary: "24/7/365 emergency & disaster response for critical infrastructure",
    icon: Siren,
    kicker: "Any hour. Any day.",
    heroText:
      "24/7/365 emergency response, disaster response and recovery, and infrastructure failure response—one call mobilizes the people, equipment and expertise to stabilize the situation and restore operations.",
    statement: ["Call.", "Mobilize.", "Stabilize.", "Restore."],
    metaTitle: "24/7 Emergency & Disaster Response Contractor | RAS",
    metaDescription: `24/7/365 emergency response, disaster response and recovery, infrastructure failure response and spill remediation nationwide. Call ${EMERGENCY_PHONE}.`,
    images: {
      hero: field(
        "bypass-pump-night",
        "A trailer-mounted bypass pump running at night during an emergency response",
      ),
      gallery: [
        field("hazmat-suits", "Crew members in protective suits cleaning up a damaged site"),
        field(
          "hazmat-entry-team",
          "A protective-suited crew working inside a confined underground vault",
        ),
      ],
    },
    overview: {
      title: "When something fails, one call does the rest.",
      lead: `24/7/365 response for disaster recovery and infrastructure failure—one call to ${EMERGENCY_PHONE} mobilizes labor, equipment and resources.`,
      points: [
        {
          label: "Trained crews",
          text: "Crews trained in {{cred:hazwoper-40}}, {{cred:fema-incident-management}} and {{cred:confined-space}}.",
        },
        {
          label: "Equipped to stabilize",
          text: "Vacuum trucks and response equipment to protect people and property and restore operations.",
        },
        {
          label: "Beyond the event",
          text: "The team that responds also repairs the root cause—and helps keep it from happening again.",
        },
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
        text: "Containment and mitigation by trained crews. Crews hold {{cred:hazwoper-40}} training.",
        icon: Biohazard,
      },
      {
        title: "Incident coordination",
        text: "Trained incident leadership on scene. Leaders hold {{cred:fema-incident-management}} training.",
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
      "Government installations",
      "Utility & stormwater systems",
      "Theme parks & live venues",
      "Commercial & retail properties",
      "Hazardous materials & spill sites",
    ],
    proof: ["theme-park-resort"],
    naics: ["562910", "562998"],
    credentials: ["hazwoper-40", "fema-incident-management", "confined-space", "cpr-first-aid-aed"],
    stats: [
      { icon: Clock3, value: "24/7/365", caption: "Emergency response" },
      { icon: Siren, value: "FEMA", label: "Incident Mgmt", caption: "Trained leadership" },
      { icon: Biohazard, value: "40-Hour", label: "HAZWOPER", caption: "Trained personnel" },
      { icon: MapPinned, value: "Nationwide", caption: "Deployment capability" },
    ],
    faqs: [
      {
        question: "How do I reach RAS in an emergency?",
        answer: `Call the RAS 24-hour emergency line at ${EMERGENCY_PHONE}, any day of the year. You can also submit a service request online through the RAS client hub.`,
      },
      {
        question: "What emergencies does RAS respond to?",
        answer:
          "RAS responds to infrastructure failures, flooding, water and mold damage, hazardous material spills, and disaster recovery events. Crews hold {{cred:hazwoper-40}} and {{cred:fema-incident-management}} training.",
      },
      {
        question: "Does RAS repair the cause after the emergency?",
        answer:
          "Yes. Because RAS also maintains and builds facilities and infrastructure, the same accountable team repairs the root cause and helps reduce the risk of recurrence.",
      },
      {
        question: "Does RAS provide environmental remediation after a spill?",
        answer:
          "Yes. RAS contains hazardous spills and carries the response through cleanup, waste handling and documentation. RAS holds {{epa}}. Its personnel hold {{cred:hazwoper-40}} training.",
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
    summary: "Facility maintenance, MRO, infrastructure & utility maintenance",
    icon: Cog,
    kicker: "Reliability by design.",
    heroText:
      "Facility maintenance, operations and maintenance (O&M) and MRO programs—preventive and reactive maintenance that keeps plumbing, electrical, mechanical and life-safety systems performing, so failures are rare and recoveries are fast.",
    statement: ["Prevent.", "Respond.", "Improve.", "Repeat."],
    metaTitle: "Facility Maintenance, O&M & MRO Services | RAS",
    metaDescription:
      "Facility maintenance, O&M and MRO services: preventive and reactive maintenance, facility engineering and infrastructure maintenance, planned or 24/7/365.",
    images: {
      hero: field(
        "pump-skid-crew",
        "RAS crew servicing large pump assemblies at a treatment facility",
      ),
      gallery: [
        field(
          "membrane-cassette",
          "A technician on a yellow catwalk beside a membrane cassette at a treatment tank",
        ),
        field(
          "pump-crew-rigging",
          "An RAS crew rigging a pump assembly into place during a planned maintenance outage",
        ),
      ],
    },
    overview: {
      title: "Maintenance that prevents the emergency.",
      lead: "Preventive maintenance tied to the equipment that matters most, with reactive crews who restore service fast when something breaks.",
      points: [
        {
          label: "Every core system",
          text: "Plumbing, electrical, HVAC, pumps, fire and life-safety, roofing, doors and dock equipment.",
        },
        {
          label: "Built to your site",
          text: "Programs sized to your site, budget and operating requirements—to manufacturer and industry standards.",
        },
        {
          label: "Long-term programs",
          text: "13+ years at a major theme park resort; nationwide programs for a global food & beverage manufacturer.",
        },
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
        title: "Facility engineering",
        text: "Reliability fixes for fewer failures, longer asset life and better uptime.",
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
      "Government facilities",
      "Theme parks & attractions",
      "Corporate campuses",
      "Pump stations & utility systems",
    ],
    proof: ["food-beverage-programs", "theme-park-resort"],
    naics: ["561210", "811310", "238220"],
    credentials: ["osha-10-30", "confined-space", "cpr-first-aid-aed"],
    stats: [
      {
        icon: CalendarDays,
        value: "13+",
        label: "Years",
        caption: "With our longest-standing client",
      },
      { icon: Network, value: "Nationwide", caption: "Facility operations & maintenance" },
      { icon: Clock3, value: "24/7/365", caption: "Reactive response" },
      {
        icon: Layers,
        value: "{{!code:561210}}",
        label: "NAICS",
        caption: "Facility Support Services",
      },
    ],
    faqs: [
      {
        question: "What is included in an RAS O&M program?",
        answer:
          "RAS O&M programs combine preventive maintenance schedules, reactive maintenance with on-call staff, and facility reliability improvements across plumbing, electrical, mechanical (HVAC), pumps and life-safety systems.",
      },
      {
        question: "Does RAS provide reactive maintenance after hours?",
        answer: `Yes. RAS services are available on a planned or emergency basis, backed by a 24/7/365 emergency line at ${EMERGENCY_PHONE}.`,
      },
      {
        question: "How does maintenance connect to capital planning?",
        answer:
          "Maintenance records feed RAS lifecycle and predictive failure analysis, which informs capital investment strategy so budgets address assets before they fail.",
      },
      {
        question: "Does RAS provide MRO services?",
        answer:
          "Yes. RAS provides maintenance, repair and operations (MRO) support for industrial and commercial facilities—preventive maintenance, repairs, equipment and infrastructure maintenance—planned or 24/7/365, so plants and campuses stay productive.",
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
    summary: "OCONUS, contingency & range operations support for mission-critical facilities",
    icon: Globe,
    kicker: "Wherever the mission is.",
    heroText:
      "Remote, contingency, expeditionary and international support—base operations support, range operations and rapid mobilization of labor, equipment and resources inside and outside the continental United States.",
    statement: ["Mobilize.", "Deploy.", "Sustain.", "Return."],
    metaTitle: "Expeditionary, OCONUS & Range Operations Support | RAS",
    metaDescription:
      "Expeditionary, contingency and OCONUS support, base operations support, range operations and range maintenance: rapid mobilization of labor and equipment.",
    images: {
      hero: field(
        "crane-mobilization",
        "A mobile crane and support equipment mobilized at an active facility",
      ),
      gallery: [
        field("telehandler-operator", "An RAS operator at the controls of a telehandler"),
        field(
          "crane-modular-building",
          "A mobile crane setting a modular building unit into place beside an RAS trailer",
        ),
      ],
    },
    overview: {
      title: "Built to deploy—not just to show up.",
      lead: "Remote, contingency, expeditionary and OCONUS missions—assessed fast, mobilized fully and executed under one point of accountability.",
      points: [
        {
          label: "Planned before arrival",
          text: "Personnel, credentials, equipment, logistics and site access are planned up front.",
        },
        {
          label: "Self-sufficient teams",
          text: "Trained in {{training}}, from mobilization to demobilization.",
        },
        {
          label: "Contract-ready",
          text: "Federal registrations and compliance include {{!federal}}.",
        },
      ],
    },
    scope: [
      {
        title: "Base & remote site support",
        text: "Base operations support, crews and equipment where local resources are thin.",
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
        text: "Trained, credentialed personnel. Training includes {{training}}.",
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
      "Disaster recovery zones",
    ],
    proof: [],
    naics: ["561210", "561990"],
    credentials: ["twic", "osha-10-30", "hazwoper-40", "cmmc-level-1"],
    stats: [
      { icon: Globe, value: "OCONUS", caption: "International support" },
      { icon: MapPinned, value: "Nationwide", caption: "Deployment capability" },
      { icon: BadgeCheck, value: "TWIC", caption: "Credential holders" },
      { icon: Landmark, value: "{{!cage}}", label: "CAGE", caption: "Active SAM registration" },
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
          "Yes. Federal registrations and compliance include {{!federal}}. RAS is also an {{mbe_name}}.",
      },
      {
        question: "Does RAS support range operations and range maintenance?",
        answer:
          "Yes. RAS supports range operations and range maintenance at government and military installations, alongside base operations support for remote and austere sites—mobilizing labor, equipment and materials under one point of accountability.",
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
    summary: "Multi-site programs, construction management, engineering services & EPC",
    icon: ClipboardList,
    kicker: "In control, at every site.",
    heroText:
      "Multi-site program management, construction management and engineering services—stakeholder coordination and schedule and budget control from one accountable team that plans, manages and delivers the work.",
    statement: ["Plan.", "Coordinate.", "Control.", "Deliver."],
    metaTitle: "Program & Construction Management, Engineering | RAS",
    metaDescription:
      "Multi-site program management, construction management, engineering services and facility engineering, with schedule and budget control for national programs.",
    images: {
      hero: field("site-plan-review", "RAS project leads reviewing plans on site"),
      gallery: [
        field("crew-huddle", "An RAS crew lead briefing the team beside staged equipment"),
        field(
          "wastewater-plant-wide",
          "A large equipment-replacement project staged at a treatment plant",
        ),
      ],
    },
    overview: {
      title: "Large programs fail in the gaps. We close them.",
      lead: "One team that plans the program, coordinates every stakeholder and controls schedule and budget from kickoff through closeout.",
      points: [
        {
          label: "Multi-site record",
          text: "Nationwide programs for a global food & beverage manufacturer and a multi-site EV charging program.",
        },
        {
          label: "Grounded in the field",
          text: "RAS also executes the work, so every plan reflects what it really takes on site.",
        },
        {
          label: "Executive reporting",
          text: "Leadership gets clear, executive-level reporting; site teams get a plan they can build.",
        },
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
        title: "Engineering & planning",
        text: "Engineering services, asset inventory, master planning and design.",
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
      "Infrastructure & EV charging programs",
    ],
    proof: [
      "food-beverage-programs",
      "ev-charging-program",
      "federal-stormwater",
      "aerospace-design-build",
    ],
    naics: ["541990"],
    credentials: ["nist-800-171-planning", "cmmc-level-1", "nmsdc-mbe"],
    stats: [
      { icon: Network, value: "Multi-site", caption: "Nationwide programs" },
      { icon: EvCharger, value: "Design-Build", caption: "Multi-site EV charging program" },
      { icon: Landmark, value: "Federal", caption: "Stormwater master planning" },
      {
        icon: FileCheck2,
        value: "{{!code:541990}}",
        label: "NAICS",
        caption: "Professional & technical",
      },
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
          "RAS has managed nationwide multi-site programs for a global food and beverage manufacturer, a design-build EV charging program across multiple manufacturing sites, and a stormwater infrastructure program for a federal military installation.",
      },
      {
        question: "Does RAS also perform the work it manages?",
        answer:
          "Yes. RAS self-performs across the trades, so its programs are planned by the same accountable team that delivers them in the field.",
      },
      {
        question: "Does RAS provide construction management and engineering services?",
        answer:
          "Yes. RAS provides construction management and coordinates engineering services—design, permitting and facility engineering—for single projects and multi-site programs, with one accountable team controlling schedule, budget and quality.",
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
