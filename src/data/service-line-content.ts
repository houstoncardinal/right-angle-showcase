/**
 * The longer copy on each service-line page (/divisions/…/…).
 *
 * Two kinds of sentence live here, and only two:
 *  - Plain explanations of the work itself (what it involves, which rules
 *    usually apply, what an owner should have ready). These describe the
 *    industry, not RAS, and cite only well-established standards.
 *  - Statements about RAS that repeat what the division pages, capability
 *    statement and credential records already say (self-performance, one
 *    accountable team, the 24/7 line, nationwide and OCONUS deployment,
 *    crew training from /admin › Credentials via {{tokens}}).
 * Nothing here adds a certification, client, number or result the rest of
 * the site doesn't already state. Keep it that way when editing.
 */
import type { Faq } from "./faqs";

export type ServiceLineContent = {
  /** What the service is, in plain terms. */
  intro: string;
  /** Two or three short sub-sections. */
  sections: { title: string; text: string }[];
  /** "What helps us scope it": details an owner can share up front. */
  prepare: string[];
  /** Questions specific to this service line. */
  faqs: Faq[];
};

/** Keyed by `${division slug}/${service line id}` (see src/data/site.ts). */
export const SERVICE_LINE_CONTENT: Record<string, ServiceLineContent> = {
  /* -------------------------------------------------------------- Safety -- */
  "safety/confined-space": {
    intro:
      "A confined space is any area large enough to enter but not designed for continuous occupancy, with limited ways in or out: tanks, silos, vaults, pits, manholes, lift stations and stormwater structures. When a space can hold a hazardous atmosphere, engulf an entrant or trap someone, OSHA treats it as a permit-required confined space, and entry calls for a written permit, atmospheric testing, trained attendants and a rescue plan that works before anyone goes in.",
    sections: [
      {
        title: "Where it applies",
        text: "Water and wastewater facilities, utility vaults, industrial tanks and process vessels, storage silos and underground stormwater systems. The work is usually inspection, cleaning, repair or equipment replacement inside the space, often while the rest of the facility keeps operating.",
      },
      {
        title: "How RAS approaches it",
        text: "Our teams supervise permit-required and non-permit entries and stand by for rescue, with non-entry, high-angle and technical rescue capability on site for high-risk work. Entries are planned with your operations team so isolation, ventilation and monitoring are in place first, and they are performed in compliance with OSHA standards.",
      },
    ],
    prepare: [
      "The spaces involved (type, depth, access points) and any existing permit-space inventory",
      "Known or suspected atmospheric hazards and the energy sources that need isolation",
      "The work planned inside the space and how long entries will last",
      "Your site's entry permit process and who signs permits",
      "Operating constraints: shifts, shutdown windows and access restrictions",
    ],
    faqs: [
      {
        question: "What is a permit-required confined space?",
        answer:
          "Under OSHA’s general industry standard (29 CFR 1910.146), a permit-required confined space is a confined space that contains or could contain a hazardous atmosphere, could engulf an entrant, has a shape that could trap or asphyxiate someone, or has another serious safety or health hazard. Construction work follows a parallel standard (29 CFR 1926 Subpart AA). Entry requires a written permit, testing, an attendant and a rescue plan.",
      },
      {
        question: "Why have a dedicated rescue team on standby?",
        answer:
          "NIOSH research has found that roughly 60% of confined space deaths are would-be rescuers who entered without the right equipment or training. A trained rescue team on standby, with retrieval and rescue equipment staged at the entry point, means a problem gets a prepared response in minutes instead of an improvised one.",
      },
    ],
  },
  "safety/emergency-response": {
    intro:
      "Emergency response is the work between something going wrong and normal operations resuming: stopping the damage, making the site safe, and restoring the systems people depend on. Floods, line breaks, pump failures, storm damage and spills rarely happen during business hours, and the first hours usually decide how much an event ends up costing.",
    sections: [
      {
        title: "What a response covers",
        text: "Stabilizing the situation (isolating water, power or product, setting up barricades and controlling access), protecting people and property, then recovery and repair. Depending on the event that can include water extraction and mold mitigation, hazardous material spill response, temporary pumping, debris removal and the repairs needed to bring systems back online.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS answers a 24-hour emergency line every day of the year and mobilizes labor, equipment and resources around the clock. Because the same company self-performs facility, civil, water and safety work, the crew that stabilizes a site can usually carry it through repair without handing it to another contractor.",
      },
    ],
    prepare: [
      "Where the problem is and what systems are affected",
      "Whether anyone is hurt or at risk, and whether the area is secured",
      "Site contacts available now, and how crews get access",
      "Any utilities or processes that have already been shut off",
      "Known hazards on site, such as chemicals, energized equipment or confined spaces",
    ],
    faqs: [
      {
        question: "What should we do before the RAS crew arrives?",
        answer:
          "Keep people out of the affected area, and if it is safe to do so, shut off the source (water, power or product) and note what was isolated. Call the 24/7 emergency line with the location, what has happened and a site contact. Take photos if you can do so safely; they help with planning and with insurance claims later.",
      },
      {
        question: "Can RAS set up a response plan before anything goes wrong?",
        answer:
          "Yes. Facilities that share site details, access procedures and critical systems in advance give crews what they need to move faster when a call comes in. Talk to our team about planned or emergency-basis service for your sites.",
      },
    ],
  },
  "safety/audits-fall-protection": {
    intro:
      "A safety audit is a structured walk-through of a facility and its work practices to find hazards and compliance gaps before they cause an injury. Fall protection has been OSHA’s most frequently cited standard year after year, so audits often lead straight to physical fixes: guardrails, safety railings, platforms, barriers and fall protection systems.",
    sections: [
      {
        title: "What an audit looks at",
        text: "Walking-working surfaces and elevated work areas, ladders and access points, machine and vehicle traffic routes, housekeeping, signage and the written programs behind them. The output is a prioritized list of findings, so the highest-risk items are corrected first.",
      },
      {
        title: "From findings to fixes",
        text: "RAS designs and implements practical controls, not just reports: fall protection systems, safety railings, barriers and platforms, installed by our own crews. We also support regulatory compliance so corrective actions are documented and easy to show to an inspector or auditor.",
      },
    ],
    prepare: [
      "The buildings, areas or processes to include",
      "Recent incidents, near misses or citations",
      "Existing safety programs and prior audit reports",
      "Roof access, mezzanines, docks and other elevated work areas",
      "Production or operating windows for site walks and installation",
    ],
    faqs: [
      {
        question: "At what height is fall protection required?",
        answer:
          "In general, OSHA requires fall protection at 4 feet in general industry workplaces (29 CFR 1910 Subpart D) and at 6 feet in construction (29 CFR 1926 Subpart M), with different rules for specific situations such as scaffolds and ladders. An audit identifies which rules apply to each area of your site.",
      },
      {
        question: "Guardrail or personal fall arrest: which is better?",
        answer:
          "Where it is practical, a passive system such as a guardrail or safety railing is preferred because it protects everyone without depending on each person wearing and using equipment correctly. Personal fall arrest systems fit tasks where guardrails aren’t feasible. Most facilities end up with a combination.",
      },
    ],
  },
  "safety/training": {
    intro:
      "Safe work starts with qualified people. Training gives a workforce a shared baseline in hazard recognition and safe practices, and site safety staffing puts credentialed people on the job to plan work, watch for hazards and stop work when something isn’t right, especially on secure, hazardous or high-consequence sites.",
    sections: [
      {
        title: "What it covers",
        text: "General safety training programs for your own teams, and credentialed safety personnel placed on your site for projects, shutdowns or ongoing operations. Crew training and credentials on record include {{training}}.",
      },
      {
        title: "Secure and regulated sites",
        text: "Port and maritime facilities, government installations and industrial plants often require specific credentials before anyone is allowed on site. RAS crews include {{cred:twic}} credential holders and {{cred:hazwoper-40}}–trained personnel, so the people who arrive can work where the job is.",
      },
    ],
    prepare: [
      "Who needs training, how many people and on which shifts",
      "Topics required by your site, client or contract",
      "Credentials required for site access (for example TWIC or site badging)",
      "Project duration and the hours safety staff need to cover",
      "Your existing safety program and reporting expectations",
    ],
    faqs: [
      {
        question: "What is the difference between OSHA 10 and OSHA 30?",
        answer:
          "Both are OSHA Outreach Training Program courses. The 10-hour course gives entry-level workers a baseline in hazard recognition; the 30-hour course goes deeper and is aimed at supervisors and workers with safety responsibility. Neither is a certification; they are training cards showing course completion.",
      },
      {
        question: "What is HAZWOPER 40 training?",
        answer:
          "HAZWOPER is OSHA’s Hazardous Waste Operations and Emergency Response standard (29 CFR 1910.120). The 40-hour course is the standard initial training for workers who perform cleanup or other hazardous waste operations on sites where they may be exposed to hazardous substances.",
      },
    ],
  },

  /* ------------------------------------------------------------ Services -- */
  "services/facility-support": {
    intro:
      "Facility support services keep buildings, campuses and installations working day to day: operations support, repairs, renovations and the sustainment work that keeps assets in service. For owners with many buildings or sites, the challenge is less any single repair than coordinating all of them without disrupting the people inside.",
    sections: [
      {
        title: "Where it applies",
        text: "Corporate and institutional campuses, manufacturing and distribution facilities, government installations and multi-site portfolios. Work can be a planned program, on-call support or emergency service, and is scheduled around production, occupants and mission needs.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS provides facility operations support, repairs, renovations and sustainment programs under one contract, with on-call facility staff for day-to-day needs. Our crews self-perform across trades, so one team owns scope, schedule and quality instead of a chain of subcontractors.",
      },
    ],
    prepare: [
      "Sites and buildings in scope, with approximate square footage",
      "Current pain points: backlog, response times or recurring failures",
      "Planned, on-call or emergency service (or a mix)",
      "Access, security and occupancy requirements",
      "How you track work orders today",
    ],
    faqs: [
      {
        question: "Can RAS support facilities in more than one state?",
        answer:
          "Yes. RAS runs multi-site facility programs and has nationwide deployment capability, with a corporate headquarters and field offices across the country. See Office addresses & contacts on the Contact page for current locations.",
      },
      {
        question: "Is facility support a long-term contract or per job?",
        answer:
          "Either. Some clients use RAS for ongoing sustainment programs; others call for specific repairs, renovations or emergencies. Many start with a defined project and expand from there.",
      },
    ],
  },
  "services/operations-maintenance": {
    intro:
      "Operations and maintenance (O&M) is the ongoing work that keeps building systems performing: preventive maintenance on a schedule, and reactive maintenance when something fails. A good preventive program finds problems in plumbing, electrical, mechanical (HVAC) and life safety systems early, when they are cheaper and less disruptive to fix.",
    sections: [
      {
        title: "Preventive and reactive, together",
        text: "Preventive maintenance follows a schedule built around each asset and its condition. Reactive and on-call maintenance covers what can’t be predicted. Running both through the same team means reactive calls feed back into the preventive plan, so the same failure doesn’t keep recurring.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS builds customized preventive maintenance programs for plumbing, electrical, mechanical and environmental needs, and provides reactive crews for electrical troubleshooting, HVAC, plumbing and fire and life safety systems. The goal is reliability across your portfolio, not just a closed work order.",
      },
    ],
    prepare: [
      "An equipment list or asset inventory, even a partial one",
      "Maintenance history and recurring problems",
      "Systems in scope (electrical, HVAC, plumbing, fire and life safety)",
      "Response-time expectations for urgent calls",
      "Manufacturer or warranty requirements that affect maintenance",
    ],
    faqs: [
      {
        question: "What is the difference between preventive and predictive maintenance?",
        answer:
          "Preventive maintenance is performed on a set schedule (for example quarterly filter changes). Predictive maintenance uses condition data, such as inspections or equipment readings, to decide when service is actually needed. Many programs combine the two; RAS’s Strategic division also provides predictive failure analysis for planning.",
      },
      {
        question: "Does RAS maintain fire and life safety systems?",
        answer:
          "Fire and life safety systems are part of RAS’s maintenance scope. Some inspections and certifications must be performed by specifically licensed or certified providers under local rules; tell us your jurisdiction and requirements and we’ll confirm how they are covered.",
      },
    ],
  },
  "services/construction-renovation": {
    intro:
      "Commercial and institutional construction covers new buildings, additions, renovations and tenant improvements. Delivery can be traditional (design, then bid, then build) or design-build, where one contract covers design and construction. In occupied or active facilities, the plan for phasing, access and safety matters as much as the building itself.",
    sections: [
      {
        title: "From permit to closeout",
        text: "RAS carries projects from entitlement, engineering and permitting through construction and closeout, coordinating structural, MEP and civil engineering along the way. Construction management keeps scope, schedule and budget visible to the owner throughout.",
      },
      {
        title: "Working in active facilities",
        text: "Much of our construction happens where people keep working. Work is phased around operations, with clear separation between crews and occupants, so the project doesn’t become the disruption.",
      },
    ],
    prepare: [
      "Project location, size and type (new build, renovation or tenant improvement)",
      "Drawings, if any, and the design status",
      "Target schedule and any fixed deadlines",
      "Whether the facility stays occupied during work",
      "Budget range and preferred delivery method",
    ],
    faqs: [
      {
        question: "What is a tenant improvement?",
        answer:
          "A tenant improvement (TI) is construction that adapts an interior space for a specific occupant: walls, finishes, lighting, power, HVAC and plumbing changes, and similar work. TIs often run on tight schedules tied to lease dates, which makes coordination and permitting critical.",
      },
      {
        question: "Why choose design-build?",
        answer:
          "Design-build puts design and construction under one contract, so the owner has one point of responsibility and the team can make cost and schedule decisions while the design is still flexible. It suits owners who value speed and accountability.",
      },
    ],
  },
  "services/self-performance": {
    intro:
      "Self-performance means a contractor’s own employees do the work rather than subcontracting it. For facility owners, the benefit is control: one team that schedules the trades, owns the quality and answers for the result, without gaps between separate contracts.",
    sections: [
      {
        title: "Trades RAS self-performs",
        text: "Roofing and millwork; concrete and masonry; asphalt, parking lots and ADA improvements; dock equipment, doors and windows; drywall, paint, fencing and gates; and civil work including earthwork, grading and excavation.",
      },
      {
        title: "Why it matters",
        text: "When one company performs multiple trades, sequencing is simpler, crews can move between tasks as the work requires, and there is no debate over whose scope a problem falls under. That is the single point of accountability RAS is built around.",
      },
    ],
    prepare: [
      "The trades and tasks involved",
      "Sites and buildings in scope",
      "Whether work is a one-time project or recurring",
      "Accessibility (ADA) or code issues you already know about",
      "Schedule windows and access restrictions",
    ],
    faqs: [
      {
        question: "Does RAS subcontract any work?",
        answer:
          "RAS self-performs across the trades listed here and coordinates every scope under one plan. For specialties outside those trades, we coordinate them as part of the same contract so you still have one accountable partner.",
      },
      {
        question: "Can RAS fix ADA issues in parking lots and entrances?",
        answer:
          "Yes. Asphalt, parking lots and ADA improvements such as accessible parking, ramps and paths of travel are part of RAS’s self-performed scope.",
      },
    ],
  },

  /* ----------------------------------------------------------- Specialty -- */
  "specialty/civil-utility": {
    intro:
      "Civil and utility infrastructure is the ground-level work every facility depends on: site preparation, earthwork and grading, underground utilities such as water, sewer, storm drain and conduit, and paving for streets and parking. Getting it right early prevents drainage problems, settlement and utility conflicts later.",
    sections: [
      {
        title: "What it involves",
        text: "Site work and preparation, utility systems and underground utilities, earthwork, grading and excavation, paving, streets and parking, and heavy civil construction. Projects range from new site development to utility repairs inside an operating facility.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS self-performs civil work with its own equipment and crews, which keeps sequencing under one team and lets civil scope connect directly to the facility and water work RAS also delivers.",
      },
    ],
    prepare: [
      "Site location, approximate area and current conditions",
      "Surveys, geotechnical reports or utility maps, if available",
      "Utilities to be installed, relocated or repaired",
      "Permits already obtained or required",
      "Whether the site will stay in operation during work",
    ],
    faqs: [
      {
        question: "Why locate utilities before digging?",
        answer:
          "Striking an underground line can injure workers, cut service and cause expensive damage. Public utilities are marked through the 811 call-before-you-dig system; private lines inside a facility often need separate locating. Accurate locating is a standard first step in any excavation.",
      },
      {
        question: "Does RAS do paving and parking lots?",
        answer:
          "Yes. Paving, streets and parking are part of RAS’s civil scope, along with asphalt and ADA parking improvements performed by the Services division.",
      },
    ],
  },
  "specialty/design-build": {
    intro:
      "Design-build special projects are the jobs that don’t fit a standard template: facility improvements in complex, high-consequence environments where operations, security or safety constraints shape the work as much as the design does. One contract carries the project from concept and engineering through construction.",
    sections: [
      {
        title: "Where it applies",
        text: "Aerospace and industrial facilities, active plants and other sites where work must be phased around live operations. Typical scopes include facility improvements, tenant improvements and special projects managed under construction management.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS plans these projects around operational impacts, stakeholders, safety and schedule, then self-performs as much of the work as possible. Engineering, permitting, sequencing and logistics are solved before crews mobilize.",
      },
    ],
    prepare: [
      "What the improvement needs to achieve",
      "Operational, security or cleanliness constraints at the site",
      "Existing drawings or as-built information",
      "Shutdown or outage windows available",
      "Decision makers and approval steps",
    ],
    faqs: [
      {
        question: "How is work phased around live operations?",
        answer:
          "Phasing breaks a project into stages that each leave the facility able to operate: temporary separations, after-hours work for disruptive tasks, and coordination with production or mission schedules. It is planned up front with the operations team, not improvised on site.",
      },
      {
        question: "What is construction management?",
        answer:
          "Construction management is the planning, coordination and control of a project on the owner’s behalf: schedule, budget, quality and communication across every party. On design-build special projects, RAS provides it as part of the same contract.",
      },
    ],
  },
  "specialty/live-venues": {
    intro:
      "Theme parks, attractions and other live venues run on a schedule set by guests and shows. Facility and construction work has to happen around operating hours, out of sight where possible, and without compromising guest safety or the experience. Water features and systems add their own maintenance and reliability demands.",
    sections: [
      {
        title: "What it covers",
        text: "Facility operations and infrastructure management, attraction and venue construction and renovation, water features and water systems, and emergency response when something fails during operating hours.",
      },
      {
        title: "Experience in live venues",
        text: "RAS has supported its longest-standing client, a major theme park and resort, for more than 13 years. Work is scheduled around guests, shows and operating hours, and crews understand that the guest experience comes first.",
      },
    ],
    prepare: [
      "Venue areas and attractions involved",
      "Operating hours, show schedules and seasonal peaks",
      "Guest-facing constraints (sightlines, noise, access routes)",
      "Water features or systems in scope",
      "Your venue’s safety and contractor requirements",
    ],
    faqs: [
      {
        question: "Can work happen while a venue is open?",
        answer:
          "Often, yes, with the right planning: work zones out of guest view, overnight or pre-opening windows for disruptive tasks, and clear separation where crews and guests are close. Some tasks still need a closure, and planning identifies those early.",
      },
      {
        question: "Does RAS respond to emergencies at venues?",
        answer:
          "Yes. Emergency response for live venues is part of this service line, backed by RAS’s 24/7/365 emergency line.",
      },
    ],
  },
  "specialty/welding-fabrication": {
    intro:
      "Welding and fabrication covers making and repairing metal components and structures: custom and structural fabrication, structural, pipe and duct welding, and erecting structural steel and metal buildings. Mobile capability brings the work to the site, which matters when a part can’t be removed or a repair can’t wait.",
    sections: [
      {
        title: "What it covers",
        text: "Structural, pipe and duct welding; custom and structural fabrication; structural steel and metal building erection; and underwater welding and repairs. Work is performed in-house or on site with mobile capability.",
      },
      {
        title: "How RAS approaches it",
        text: "Because RAS also self-performs facility, civil and water work, fabrication and welding can be built into a larger repair or construction scope without a separate contract. For project-specific welder qualification or code requirements, ask us and we’ll confirm what applies to your work.",
      },
    ],
    prepare: [
      "What needs fabricating or repairing, with photos if possible",
      "Material type and approximate dimensions",
      "Drawings or specifications, including any welding code your project requires",
      "Whether the work must happen on site",
      "Schedule and any shutdown windows",
    ],
    faqs: [
      {
        question: "Can welding be done on site?",
        answer:
          "Yes. RAS has mobile welding and fabrication capability for work that can’t be moved to a shop, alongside in-house fabrication. On-site hot work requires a hot work permit and fire precautions under your facility’s safety program.",
      },
      {
        question: "Does RAS erect metal buildings?",
        answer: "Yes. Structural steel and metal building erection is part of this service line.",
      },
    ],
  },

  /* ----------------------------------------------------------- Strategic -- */
  "strategic/program-management": {
    intro:
      "Program management coordinates many related projects (often across many sites) as one effort, so priorities, budgets and schedules are managed together instead of one project at a time. Project management does the same for a single job. Both exist to give owners control and clear reporting.",
    sections: [
      {
        title: "What it covers",
        text: "Multi-site program management, stakeholder coordination, schedule and budget control, construction management and executive-level reporting, from kickoff to closeout.",
      },
      {
        title: "How RAS approaches it",
        text: "One accountable team plans, coordinates and controls the program, aligning stakeholders and sequencing work across locations. Because RAS also self-performs much of the field work, the people managing the program are connected to the people delivering it.",
      },
    ],
    prepare: [
      "Number of sites and the work planned at each",
      "Stakeholders and who approves what",
      "Budget structure and reporting expectations",
      "Key dates, funding cycles or deadlines",
      "Existing schedules or program documents",
    ],
    faqs: [
      {
        question: "What is the difference between program and project management?",
        answer:
          "Project management delivers one defined scope. Program management oversees a portfolio of related projects, balancing resources, sequencing and budgets across all of them so the overall goal is met.",
      },
      {
        question: "What reporting do owners receive?",
        answer:
          "Executive-level reporting is part of this service line. Reporting is set up around what your leadership needs to see, typically schedule, budget, risks and decisions required.",
      },
    ],
  },
  "strategic/master-planning": {
    intro:
      "Master planning starts with knowing what you have. An asset inventory and site condition assessment record each building system and piece of infrastructure, its condition and its expected remaining life. A master plan then turns that picture into a roadmap: what to repair, replace or build, and in what order.",
    sections: [
      {
        title: "What it covers",
        text: "Asset inventory, site surveys and condition assessment, master planning and design, and infrastructure program planning for installations and campuses.",
      },
      {
        title: "Why it pays off",
        text: "Without a reliable inventory, maintenance and capital budgets are based on guesswork, and failures drive the agenda. A clear baseline lets owners prioritize by risk and mission impact, and gives the planning work in Lifecycle & Capital Planning something solid to build on.",
      },
    ],
    prepare: [
      "Sites, buildings and infrastructure systems to include",
      "Any existing inventories, drawings or past assessments",
      "Known problem areas and planned growth or changes",
      "Planning horizon (for example five or ten years)",
      "How results will be used: budgeting, grant or funding requests, or design",
    ],
    faqs: [
      {
        question: "What does a condition assessment include?",
        answer:
          "A condition assessment is a visual and functional review of building systems and site infrastructure, recording each asset’s condition, deficiencies and an estimate of remaining useful life. The results feed maintenance priorities and capital planning.",
      },
      {
        question: "How is master planning different from design?",
        answer:
          "A master plan sets direction for a whole site or campus over years: what goes where and when. Design develops specific projects from that plan into drawings that can be priced and built.",
      },
    ],
  },
  "strategic/lifecycle-capital": {
    intro:
      "Lifecycle and capital planning decides when to maintain, repair or replace assets, and how to fund it. Lifecycle analysis estimates how long each system will last and what it will cost to own; predictive failure analysis flags what is likely to fail next. Together they let owners fund the right work before it becomes an emergency.",
    sections: [
      {
        title: "What it covers",
        text: "Life cycle analysis, predictive failure analysis, capital investment strategies, financial planning and forecasting, expense reduction and preventive maintenance planning.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS connects planning to the field: the crews that maintain and repair facilities see how assets actually perform, which informs failure analysis and capital priorities. The result is a plan your finance and facilities teams can both use.",
      },
    ],
    prepare: [
      "Asset inventory or condition data, if available",
      "Recent repair costs and recurring failures",
      "Capital budget cycles and approval process",
      "Assets your team is most worried about",
      "Planning horizon and goals (cost, reliability or risk)",
    ],
    faqs: [
      {
        question: "Why plan capital spending around lifecycle?",
        answer:
          "Equipment that runs to failure usually costs more to replace under emergency conditions, and the downtime adds to the bill. Planning replacements around expected life spreads costs predictably and reduces unplanned outages.",
      },
      {
        question: "What is predictive failure analysis?",
        answer:
          "It uses equipment age, condition, maintenance history and performance to estimate which assets are most likely to fail and when, so maintenance and replacement can be prioritized by risk.",
      },
    ],
  },
  "strategic/federal-readiness": {
    intro:
      "Federal agencies and their prime contractors can only work with companies that hold the right registrations and meet baseline cybersecurity requirements. Readiness means those registrations are active and current, so procurement isn’t delayed while paperwork catches up.",
    sections: [
      {
        title: "What RAS maintains",
        text: "RAS’s registrations and compliance include {{cred:sam-registration}}, {{cred:piee-registered}}, {{cred:sprs-registered}}, {{cred:nist-800-171-planning}} and {{cred:cmmc-level-1}}. Identifiers and certifications are listed under Credentials & Compliance on the Why Choose Us page, with numbers you can copy and confirm.",
      },
      {
        title: "What the registrations mean",
        text: "SAM.gov registration is required to receive federal awards and issues the Unique Entity ID. PIEE is the Department of Defense’s procurement portal, used for invoicing and contract documents. SPRS is where DoD records supplier cybersecurity assessments. CMMC Level 1 covers basic safeguarding of Federal Contract Information.",
      },
    ],
    prepare: [
      "The agency or prime contractor and the contract vehicle",
      "NAICS codes and set-asides on the solicitation",
      "Cybersecurity or CMMC requirements in the contract",
      "Points of contact for contracting and technical questions",
      "Key dates: questions, proposal due date and start date",
    ],
    faqs: [
      {
        question: "Where can I find RAS’s UEI and CAGE code?",
        answer:
          "They are listed under Credentials & Compliance on the Why Choose Us page and on the Capabilities page, alongside RAS’s NAICS codes and federal registrations.",
      },
      {
        question: "What is CMMC Level 1?",
        answer:
          "Cybersecurity Maturity Model Certification Level 1 applies to contractors that handle Federal Contract Information. It requires the basic safeguarding practices in FAR 52.204-21, confirmed through an annual self-assessment and affirmation recorded in SPRS.",
      },
    ],
  },

  /* ------------------------------------------------------------- Support -- */
  "support/rapid-mobilization": {
    intro:
      "Rapid mobilization is getting the right people, equipment and materials to a site fast, and organized, when a timeline is compressed: an emergency, a contract that starts next week, or a project that has fallen behind. Speed only helps if the crew arrives with a plan.",
    sections: [
      {
        title: "What it covers",
        text: "Labor mobilization, equipment and resource deployment, compressed-timeline starts and 24/7/365 availability, coordinated by one team as a single point of accountability.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS mobilizes from its headquarters and field offices across the country, with teams built for rapid deployment nationwide. Because one company coordinates labor, equipment and resources, work starts sooner and stays on track.",
      },
    ],
    prepare: [
      "Site location and the start date you need",
      "Crew size and trades required",
      "Equipment and materials needed on day one",
      "Site access, badging and lodging considerations",
      "Expected duration of the deployment",
    ],
    faqs: [
      {
        question: "How quickly can RAS mobilize?",
        answer:
          "It depends on location, crew size and site access requirements. For emergencies, call the 24/7 line; for planned work, share the scope and start date and we’ll confirm a mobilization plan.",
      },
      {
        question: "Can RAS supply equipment as well as labor?",
        answer:
          "Yes. Equipment and resource deployment is part of this service line, alongside labor.",
      },
    ],
  },
  "support/oconus": {
    intro:
      "Expeditionary and OCONUS (outside the continental United States) support covers missions where the usual supply chains, workforce and infrastructure aren’t available: remote sites, contingency operations and international deployments. Planning, logistics and staffing have to work before anyone arrives.",
    sections: [
      {
        title: "What it covers",
        text: "Remote site support, contingency operations support, expeditionary support and international (OCONUS) deployment, backed by nationwide deployment capability at home.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS plans, staffs and executes missions beyond the continental United States with the same discipline it brings to domestic work: one accountable team, clear communication and crews prepared for the site’s conditions and requirements.",
      },
    ],
    prepare: [
      "Location, access and transport to the site",
      "Mission scope and duration",
      "Personnel requirements, including clearances or credentials",
      "Equipment and materials, and how they will be shipped",
      "Host-site support available (lodging, power, water)",
    ],
    faqs: [
      {
        question: "What does OCONUS mean?",
        answer:
          "OCONUS stands for “outside the continental United States.” It includes overseas locations and, in many contract contexts, Alaska and Hawaii.",
      },
      {
        question: "What kinds of OCONUS work does RAS support?",
        answer:
          "Remote, contingency, expeditionary and international support for missions that extend beyond the continental United States. Share the mission details and our team will confirm how we can support it.",
      },
    ],
  },
  "support/workforce": {
    intro:
      "A skilled, credentialed workforce is the difference between a site that runs safely and one that stalls. Secure and high-consequence sites often require specific training and credentials before anyone can work, and the right people need to be available when the work is.",
    sections: [
      {
        title: "Who RAS deploys",
        text: "Professional, uniformed and trained team members across trades and specialties: skilled facility technicians, welders and fabricators, confined space entry supervisors and rescue teams, and on-call facility staff.",
      },
      {
        title: "Credentials on record",
        text: "Crew training and credentials include {{training}}. RAS crews include {{cred:twic}} credential holders for secure and port facilities.",
      },
    ],
    prepare: [
      "Roles and trades needed, and how many people",
      "Required training, credentials or site badging",
      "Shift pattern and expected duration",
      "Site safety rules and orientation requirements",
      "Supervision and reporting expectations",
    ],
    faqs: [
      {
        question: "What is a TWIC card?",
        answer:
          "The Transportation Worker Identification Credential is issued by the Transportation Security Administration. It is required for unescorted access to secure areas of port facilities and vessels regulated under the Maritime Transportation Security Act.",
      },
      {
        question: "Are RAS team members employees or temporary staff?",
        answer:
          "RAS deploys professional, uniformed and trained team members, supervised by RAS under one point of accountability. Ask our team about the roles and duration you need.",
      },
    ],
  },
  "support/operations-support": {
    intro:
      "Installation and operations support is the day-to-day work that keeps a base, campus or facility functioning, so the people who work there can focus on their mission. It ranges from routine facility support and on-call staff to emergency crews when something breaks.",
    sections: [
      {
        title: "What it covers",
        text: "Installation operations support, on-call facility staff, facility support services and emergency response crews.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS provides consistent, on-call support under one accountable team, backed by the facility, civil, water and safety capabilities of its other divisions and a 24/7/365 emergency line.",
      },
    ],
    prepare: [
      "The installation or facility and the services needed",
      "Hours of coverage and response expectations",
      "Access, security and badging requirements",
      "Current support arrangements and what isn’t working",
      "Contract vehicle or procurement path, for government sites",
    ],
    faqs: [
      {
        question: "Does RAS support military installations?",
        answer:
          "Yes. RAS supports federal agencies and military installations; past performance includes a stormwater infrastructure program (asset inventory, master planning and design) for a federal military installation. See the Government & Defense market page for more.",
      },
      {
        question: "Can on-call staff cover nights and weekends?",
        answer:
          "Coverage is set by the needs of your site. RAS also answers a 24/7/365 emergency line for urgent problems outside scheduled hours.",
      },
    ],
  },

  /* -------------------------------------------------------- Sustainables -- */
  "sustainables/water-wastewater-reuse": {
    intro:
      "Water and wastewater infrastructure moves, treats and returns water for facilities and communities: water and sewer lines, lift and pump stations, and treatment-plant structures and equipment. Water reuse adds treatment so water can be used again, for example for irrigation or industrial processes, reducing demand on potable supplies.",
    sections: [
      {
        title: "What it covers",
        text: "Wastewater management and treatment-plant support, water and sewer line construction and repair, lift and pump station maintenance, industrial wastewater discharge and FOG compliance, water reuse and recycling systems, and water use optimization and conservation.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS builds, maintains and restores water and wastewater infrastructure with its own crews, including confined space entry teams for vaults, wet wells and lift stations. Work at operating plants is planned so treatment continues while crews work.",
      },
    ],
    prepare: [
      "Facility type: treatment plant, collection system or industrial site",
      "Assets involved (lines, pumps, stations or tanks) and their condition",
      "Permit or discharge requirements that apply",
      "Whether systems must stay in service during work",
      "Recent failures, overflows or inspection findings",
    ],
    faqs: [
      {
        question: "What is water reuse?",
        answer:
          "Water reuse (or recycling) treats wastewater or stormwater so it can be used again, commonly for landscape irrigation, cooling or industrial processes. The level of treatment depends on the use and on state and local rules.",
      },
      {
        question: "Can RAS work at an operating treatment plant?",
        answer:
          "Yes. Treatment-plant support is part of this service line, and work is planned around plant operations so treatment continues.",
      },
    ],
  },
  "sustainables/stormwater-water": {
    intro:
      "Stormwater systems carry rain and runoff away from buildings, roads and sites through inlets, pipes, channels and pump stations. When they clog, crack or fail, the result is flooding, erosion and, often, a permit violation. Keeping them working takes inspection, cleaning and timely repair.",
    sections: [
      {
        title: "Inspect, clean, repair",
        text: "CCTV pipeline inspection shows the inside of a line without digging. Hydro-jetting clears debris, roots and buildup. Repairs range from pipe fitting and welding to epoxy coatings and trenchless rehabilitation such as slip lining and cured-in-place pipe (CIPP) lining, which renews a pipe from the inside.",
      },
      {
        title: "Compliance",
        text: "Many facilities and construction sites need a Stormwater Pollution Prevention Plan (SWPPP) under the Clean Water Act’s NPDES program. RAS supports SWPPP and NPDES stormwater compliance alongside the physical work, and has supported a federal military installation’s stormwater infrastructure program.",
      },
    ],
    prepare: [
      "Map or description of the drainage system, if available",
      "Problem areas: flooding, slow drainage or sinkholes",
      "Pump stations or pipelines in scope",
      "Permit coverage (industrial or construction) and recent inspections",
      "Access constraints, traffic control needs and work windows",
    ],
    faqs: [
      {
        question: "What is a SWPPP?",
        answer:
          "A Stormwater Pollution Prevention Plan describes how a site will prevent pollutants from reaching stormwater. Under the NPDES program, construction sites that disturb one acre or more (or less, when part of a larger common plan of development), and many industrial facilities, need permit coverage and a SWPPP.",
      },
      {
        question: "Can damaged pipes be repaired without digging?",
        answer:
          "Often, yes. Trenchless methods such as slip lining and cured-in-place pipe (CIPP) lining rehabilitate pipes from the inside, avoiding excavation. CCTV inspection first confirms whether a pipe is a candidate.",
      },
    ],
  },
  "sustainables/ev-energy": {
    intro:
      "EV charging infrastructure is more than the chargers: it is the electrical capacity, conduit, foundations, protective barriers and site work behind them. Deploying charging across several sites adds coordination with each site’s operations and utility, which is why many owners run it as a single program.",
    sections: [
      {
        title: "What it covers",
        text: "Design-build EV charging programs, multi-site deployment, site, civil and electrical work, and program and schedule management under one accountable partner.",
      },
      {
        title: "Experience",
        text: "RAS has delivered design-build EV charging infrastructure as a coordinated program across multiple manufacturing sites, covering planning, civil and electrical work, and installation.",
      },
    ],
    prepare: [
      "Number of sites and chargers planned at each",
      "Charger type and vehicles served (fleet, employee or public)",
      "Available electrical capacity and utility contacts",
      "Parking layout, accessibility needs and traffic flow",
      "Target dates and any incentive or funding deadlines",
    ],
    faqs: [
      {
        question: "What decides how many chargers a site can support?",
        answer:
          "Mainly the available electrical capacity, charger power levels and how vehicles will use them. A site assessment and load calculation, often with the utility, sets what is possible and whether upgrades are needed.",
      },
      {
        question: "Why manage EV charging as a multi-site program?",
        answer:
          "Standardizing design, equipment and sequencing across sites reduces cost and surprises, and one team tracking every site keeps the schedule visible to the owner.",
      },
    ],
  },
  "sustainables/remediation": {
    intro:
      "Remediation is the safe cleanup of contamination, from hazardous material spills and impacted soil or structures to water damage, mold and biohazards. Good remediation starts with assessment and a plan, protects workers and occupants, documents the work, and keeps owners and regulators informed throughout.",
    sections: [
      {
        title: "What it covers",
        text: "Remediation services, hazardous and non-hazardous waste management, hazardous material spill response, biohazard and trauma scene response, and water and mold mitigation.",
      },
      {
        title: "How RAS approaches it",
        text: "Trained teams assess, plan and safely remediate while communicating clearly with you, your leadership and regulators. Crews hold {{cred:hazwoper-40}} training, and RAS’s 24/7 line means spills and water events get a fast response.",
      },
    ],
    prepare: [
      "What was released or found, and roughly how much",
      "Where it is (indoors, soil, water or drains) and whether it is contained",
      "Safety data sheets for any known materials",
      "Notifications already made to agencies or insurers",
      "Occupancy and access around the affected area",
    ],
    faqs: [
      {
        question: "What should we do right after a spill?",
        answer:
          "Keep people away, stop the source if it is safe, and contain the spread with absorbents or drain covers if you are trained and equipped to do so. Check whether the release must be reported to regulators, then call for response. For emergencies, use RAS’s 24/7 line.",
      },
      {
        question: "Who handles disposal of the waste?",
        answer:
          "Hazardous and non-hazardous waste management is part of this service line. Waste is characterized and packaged, then shipped through appropriately permitted transporters and disposal facilities in line with applicable regulations, with the manifests and records for your files.",
      },
    ],
  },
  "sustainables/compliance-conservation": {
    intro:
      "Environmental compliance keeps facilities within the permits and rules that govern what they discharge to water, sewers and air. Conservation reduces how much water a facility uses in the first place. The two often go together: less water used usually means less to treat, monitor and report.",
    sections: [
      {
        title: "What it covers",
        text: "Clean Water Act and NPDES stormwater (SWPPP) programs, fats, oil and grease (FOG) compliance, industrial wastewater discharge, water use, reuse and conservation, and air compliance programs.",
      },
      {
        title: "How RAS approaches it",
        text: "RAS pairs compliance programs with the physical work that keeps them on track: stormwater controls, drainage repairs, containment and interceptor improvements, and water reuse, so permits are met in practice, not only on paper.",
      },
    ],
    prepare: [
      "Permits held (stormwater, industrial discharge or air)",
      "Recent inspection reports or notices",
      "Water bills or usage data, for conservation work",
      "Grease interceptors, clarifiers or treatment equipment on site",
      "Upcoming deadlines or permit renewals",
    ],
    faqs: [
      {
        question: "What is FOG compliance?",
        answer:
          "Fats, oil and grease from kitchens and food processing can block sewers. Many local sewer authorities require grease interceptors or traps, regular pumping and maintenance records. FOG compliance keeps those systems maintained and documented.",
      },
      {
        question: "What is industrial wastewater discharge compliance?",
        answer:
          "Facilities that discharge process wastewater to a public sewer usually need a permit from the local authority under pretreatment rules, with limits on what the water can contain and requirements for monitoring and reporting.",
      },
    ],
  },
};

export const serviceLineContent = (divisionSlug: string, capabilityId: string) =>
  SERVICE_LINE_CONTENT[`${divisionSlug}/${capabilityId}`];
