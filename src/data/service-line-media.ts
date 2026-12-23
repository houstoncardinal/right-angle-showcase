/**
 * The photos on each service-line page (/divisions/…/…), chosen by looking
 * at every photo in ./image-catalog.ts and matching what it actually shows to
 * the work the page describes.
 *
 *   hero     the band at the top of the page
 *   detail   beside the scope of work
 *   closing  behind the "one accountable partner" band at the bottom
 *
 * Rules (enforced by service-line-media.test.ts): every service line has an
 * entry, the three photos on a page are all different, and each one is a
 * catalogued RAS photo. No two service lines share a hero.
 */
const field = (name: string) => `/images/field/${name}.jpg`;
const ras = (name: string) => `/images/ras/${name}.jpg`;

export type ServiceLineMedia = {
  hero: string;
  detail: string;
  closing: string;
  /** CSS object-position for the hero photo, when the subject isn't centred. */
  heroPosition?: string;
};

/** Keyed by `${division slug}/${service line id}` (see src/data/site.ts). */
export const SERVICE_LINE_MEDIA: Record<string, ServiceLineMedia> = {
  /* Safety */
  // Rescue team readying a stretcher at a vault; an entrant descending; work inside a tight space.
  "safety/confined-space": {
    hero: ras("safety-rescue"),
    detail: ras("div-safety-card"),
    closing: ras("water-hero"),
    heroPosition: "60% 40%",
  },
  // Emergency pumping at night; a vacuum truck crew behind barricades; night utility response.
  "safety/emergency-response": {
    hero: field("bypass-pump-night"),
    detail: ras("environment-crew"),
    closing: field("night-utility-work"),
  },
  // Harnessed work on a guarded platform; a caged ladder at height; installed impact guardrails.
  "safety/audits-fall-protection": {
    hero: field("catwalk-work-at-height"),
    detail: field("tank-catwalk"),
    closing: field("safety-guardrails"),
    heroPosition: "50% 30%",
  },
  // A pre-task safety briefing; a safety observer on a crane lift; supervisors with a suited crew member.
  "safety/training": {
    hero: field("site-briefing-team"),
    detail: ras("safety-hero"),
    closing: ras("safety-environmental-team"),
  },

  /* Services */
  // Technicians on an aerial lift inside a facility; a facility repair; a service truck on site.
  "services/facility-support": {
    hero: field("aerial-lift-ceiling"),
    detail: ras("div-facility-card"),
    closing: field("ras-truck-sunrise"),
    heroPosition: "50% 35%",
  },
  // Aligning a pump and motor; installing vertical turbine pumps; inspecting staged pumps and motors.
  "services/operations-maintenance": {
    hero: field("pump-alignment"),
    detail: ras("water-specialty"),
    closing: field("crew-sunrise-equipment"),
  },
  // A new metal building with a dock; formwork beside it; the finished warehouse interior.
  "services/construction-renovation": {
    hero: ras("facility-specialty"),
    detail: field("new-building-formwork"),
    closing: ras("warehouse-construction"),
  },
  // Finishing a concrete slab; a new dock door; a newly paved and striped lot (three of the trades).
  "services/self-performance": {
    hero: field("concrete-crew"),
    detail: field("dock-door"),
    closing: field("new-parking-lot"),
  },

  /* Specialty */
  // A grader on site work; hydro-excavation for utilities; an excavator and loader at a facility.
  "specialty/civil-utility": {
    hero: field("grader-sitework"),
    detail: field("night-utility-work"),
    closing: ras("facility-maintenance-6"),
  },
  // A finished warehouse with dock doors; a new loading ramp; foundation forms for a new building.
  "specialty/design-build": {
    hero: field("new-building-docks"),
    detail: field("loading-ramp"),
    closing: ras("construction-tall"),
  },
  // Night washdown of a venue plaza; an after-hours crew; pump-room water systems.
  "specialty/live-venues": {
    hero: field("venue-night-washdown"),
    detail: field("night-crew-perimeter"),
    closing: ras("water-specialty"),
  },
  // Welding a steel frame at night; structural welding in the shop; a welder at the bench.
  "specialty/welding-fabrication": {
    hero: field("welding-fabrication"),
    detail: field("welding-steel"),
    closing: ras("fabrication-specialty"),
  },

  /* Strategic */
  // Project leads reviewing the plan; site leaders walking the work plan; leaders in the equipment yard.
  "strategic/program-management": {
    hero: field("site-plan-review"),
    detail: field("golden-hour-walkthrough"),
    closing: field("crew-trio-golden-hour"),
  },
  // A treatment-plant project in full view; walking a pipe gallery; labeled storm water piping.
  "strategic/master-planning": {
    hero: field("plant-panorama"),
    detail: field("plant-walkthrough"),
    closing: ras("water-stormwater"),
  },
  // Inspecting blower skids; reviewing staged pumps and motors; a pump room with new containment.
  "strategic/lifecycle-capital": {
    hero: field("pump-skid-crew"),
    detail: field("crew-briefing-sunrise"),
    closing: field("pump-containment"),
  },
  // An RAS trailer and safety vehicle at a secured site; the fleet; a crew inside a secured perimeter.
  "strategic/federal-readiness": {
    hero: field("secured-site-trailer"),
    detail: field("ras-fleet"),
    closing: field("night-crew-perimeter"),
  },

  /* Support */
  // A crane rigged on arrival; an oversize crane truck arriving; a crew mobilizing on site.
  "support/rapid-mobilization": {
    hero: field("crane-mobilization"),
    detail: field("crane-truck-arrival"),
    closing: field("crew-mobilization-walk"),
  },
  // Rigging crates for deployment; a crane lift with crates staged; a crew huddle beside crates and trucks.
  "support/oconus": {
    hero: field("crate-rigging-team"),
    detail: field("treatment-plant-crane-lift"),
    closing: field("crew-huddle"),
  },
  // A crew installing a pump skid; an equipment operator; a supervisor briefing an operator.
  "support/workforce": {
    hero: field("pump-install-crew"),
    detail: field("telehandler-operator"),
    closing: field("operator-briefing"),
  },
  // A crew member at an RAS truck; a telehandler setting equipment at a facility; crew at process equipment.
  "support/operations-support": {
    hero: field("ras-truck-crew"),
    detail: ras("facility-maintenance-8"),
    closing: field("crew-conversation"),
  },

  /* Sustainables */
  // A membrane module lifted at a reuse plant; a membrane cassette; a wastewater plant project.
  "sustainables/water-wastewater-reuse": {
    hero: field("membrane-module-lift"),
    detail: field("membrane-cassette"),
    closing: field("wastewater-plant-wide"),
  },
  // Inspecting a large culvert; a new storm drain inlet; labeled storm water piping.
  "sustainables/stormwater-water": {
    hero: ras("environmental-hero"),
    detail: field("storm-drain-inlet"),
    closing: ras("water-stormwater"),
  },
  // Chargers behind protective guardrails; forklifts at chargers; installed impact guardrails.
  "sustainables/ev-energy": {
    hero: field("guardrails-charging"),
    detail: field("forklift-charging"),
    closing: field("safety-guardrails"),
  },
  // A suited crew clearing a containment pit; an entry team in a pit; a vacuum tanker.
  "sustainables/remediation": {
    hero: field("hazmat-suits"),
    detail: field("hazmat-entry-team"),
    closing: ras("environmental-specialty"),
  },
  // Pumps on a new secondary containment pad; labeled storm water piping; a reuse membrane cassette.
  "sustainables/compliance-conservation": {
    hero: field("pump-containment"),
    detail: ras("water-stormwater"),
    closing: field("membrane-cassette"),
  },
};

export const serviceLineMedia = (divisionSlug: string, capabilityId: string) =>
  SERVICE_LINE_MEDIA[`${divisionSlug}/${capabilityId}`];
