import responsiveWidths from "./responsive-images.json";

/**
 * What is actually in every RAS photograph, written from looking at each one.
 *
 * This is the single source of alt text for photos across the site, so search
 * engines, screen readers and AI assistants all get an accurate description
 * of the work shown, wherever the photo appears. `image-catalog.test.ts`
 * fails when a photo is added to public/images/field or public/images/ras
 * without an entry here, so the catalog can't fall out of date.
 *
 * Writing rules: describe what is visible (people, equipment, setting, task)
 * in one plain sentence; name RAS only where RAS branding or crews are shown;
 * no "image of", no keyword lists.
 */
export const IMAGE_ALT: Record<string, string> = {
  /* ---------------------------------------------------- Field photography */
  "/images/field/aerial-lift-ceiling.jpg":
    "Two RAS technicians in hard hats working from an aerial lift on an overhead ceiling opening inside a facility",
  "/images/field/bypass-pump-night.jpg":
    "Trailer-mounted bypass pump running at night with suction and discharge hoses during an emergency pumping operation",
  "/images/field/catwalk-work-at-height.jpg":
    "Worker in a fall-protection harness on a yellow guarded platform at height above a treatment tank",
  "/images/field/concrete-crew.jpg":
    "RAS crew in hard hats and safety vests finishing a newly placed concrete slab on a commercial site",
  "/images/field/crane-lift-wide.jpg":
    "Mobile crane lifting a crated equipment module at a water treatment plant, with a telehandler and flatbed trucks staged nearby",
  "/images/field/crane-mobilization.jpg":
    "Yellow all-terrain mobile crane rigged for a lift beside a treatment plant building",
  "/images/field/crane-modular-building.jpg":
    "Mobile crane lifting a modular building unit into place beside an RAS equipment trailer",
  "/images/field/crane-truck-arrival.jpg":
    "Oversize-load crane truck arriving on site beside large wooden equipment crates",
  "/images/field/crate-rigging-team.jpg":
    "Three RAS crew members in hard hats rigging large wooden shipping crates for deployment",
  "/images/field/crew-briefing-sunrise.jpg":
    "Two RAS supervisors in safety vests reviewing staged pumps and motors on site at sunrise",
  "/images/field/crew-conversation.jpg":
    "RAS crew members in safety vests talking beside process equipment at an industrial plant",
  "/images/field/crew-huddle.jpg":
    "RAS crew in hard hats and branded safety vests huddled beside work trucks and equipment crates",
  "/images/field/crew-mobilization-walk.jpg":
    "RAS crew members mobilizing on an industrial site beside pickup trucks and equipment crates",
  "/images/field/crew-sunrise-equipment.jpg":
    "Two RAS crew members inspecting pumps and motors staged on pallets beside a site trailer at sunrise",
  "/images/field/crew-teamwork-loading.jpg":
    "RAS crew members unloading bagged material together beside a process tank and stair tower",
  "/images/field/crew-trio-golden-hour.jpg":
    "Three RAS site leaders in hard hats and safety vests talking in an equipment yard at golden hour",
  "/images/field/distribution-center-interior.jpg":
    "Newly finished distribution center interior with a polished concrete floor and rows of LED high-bay lights",
  "/images/field/dock-door.jpg":
    "New insulated loading dock door with dock seal and safety railings on a metal building",
  "/images/field/excavator-trenching.jpg":
    "Mini excavator digging a footing trench, with lumber, a grade rod and hand tools laid out in the foreground",
  "/images/field/forklift-charging.jpg":
    "Electric forklifts at wall-mounted charging stations protected by yellow guardrails in a warehouse",
  "/images/field/foundation-formwork-steel.jpg":
    "Steel concrete forms set in an excavation beside the foundation of a metal building",
  "/images/field/golden-hour-walkthrough.jpg":
    "Two RAS site leaders discussing the work plan in a plant equipment yard at golden hour",
  "/images/field/grader-sitework.jpg":
    "Motor grader spreading aggregate base during site work, with a dump truck unloading behind it",
  "/images/field/guardrails-charging.jpg":
    "Row of wall-mounted electric vehicle chargers with conduit, protective yellow guardrails and wheel stops in a warehouse",
  "/images/field/hazmat-entry-team.jpg":
    "Entry team in white protective suits working inside a confined underground pit with a large vacuum hose",
  "/images/field/hazmat-suits.jpg":
    "Remediation crew in white protective suits and respirators spraying and clearing debris in a containment pit",
  "/images/field/loader-asphalt-removal.jpg":
    "Wheel loader loading broken asphalt into a dump truck at an industrial site beneath high-voltage power lines",
  "/images/field/loading-ramp.jpg":
    "New concrete loading ramp with yellow safety railings leading to a dock door on a metal building",
  "/images/field/membrane-cassette.jpg":
    "Technician on a yellow guarded platform beside a membrane filtration cassette at a water reuse plant",
  "/images/field/membrane-lift-sky.jpg":
    "Membrane filtration module lifted from its shipping crate while crew guide it from a boom lift",
  "/images/field/membrane-module-lift.jpg":
    "RAS crew on a boom lift guiding a membrane filtration module out of its crate at a treatment plant",
  "/images/field/new-building-docks.jpg":
    "Newly completed metal warehouse building with four loading dock doors and fresh paving",
  "/images/field/new-building-formwork.jpg":
    "Concrete formwork set beside a new metal building at dusk",
  "/images/field/new-parking-lot.jpg": "Newly paved and striped parking lot with concrete curbs",
  "/images/field/night-crew-perimeter.jpg":
    "Crew members with headlamps reviewing a task at night inside a secured perimeter fence",
  "/images/field/night-utility-work.jpg":
    "Hydro-excavation truck and crew performing utility work on a city street at night behind traffic cones",
  "/images/field/operator-briefing.jpg":
    "RAS supervisor briefing a telehandler operator seated in the cab",
  "/images/field/plant-panorama.jpg":
    "Wide view of a water treatment plant project with a mobile crane, telehandler, trucks and equipment crates",
  "/images/field/plant-walkthrough.jpg":
    "Worker in a safety vest walking through the pipe gallery of a treatment plant",
  "/images/field/pump-alignment.jpg":
    "Technician in flame-resistant clothing aligning a centrifugal pump and motor under rigging",
  "/images/field/pump-containment.jpg":
    "Two vertical pumps installed on a new secondary containment pad in a pump room",
  "/images/field/pump-crew-rigging.jpg":
    "RAS crew rigging a pump and motor onto a process skid at a treatment plant",
  "/images/field/pump-install-crew.jpg":
    "RAS crew installing a pump and motor assembly on a process skid",
  "/images/field/pump-skid-crew.jpg":
    "RAS crew members inspecting large blower and silencer skids at an industrial plant",
  "/images/field/ras-fleet.jpg": "Fleet of white RAS pickup trucks parked and ready to deploy",
  "/images/field/ras-truck-crew.jpg":
    "RAS crew member carrying a tool past an RAS pickup truck and trailer on site",
  "/images/field/ras-truck-sunrise.jpg":
    "RAS service truck at an industrial processing facility at sunrise",
  "/images/field/safety-guardrails.jpg":
    "Yellow steel impact guardrails installed along a wall inside a warehouse",
  "/images/field/secured-site-trailer.jpg":
    "RAS equipment trailer and safety vehicle staged at a secured project site",
  "/images/field/site-briefing-team.jpg":
    "RAS supervisor holding a radio while leading a pre-task safety briefing with the crew",
  "/images/field/site-plan-review.jpg":
    "Three RAS project leads reviewing the plan beside a flatbed loaded with lumber",
  "/images/field/storm-drain-inlet.jpg":
    "New concrete storm drain inlet with grate and rock-lined swale beside a parking lot",
  "/images/field/subgrade-compaction.jpg":
    "Crew compacting a graded excavation with a plate compactor while a track loader and excavator work behind",
  "/images/field/tank-catwalk.jpg":
    "Worker in a harness climbing a caged ladder on an elevated treatment tank platform",
  "/images/field/telehandler-operator.jpg":
    "Equipment operator in a hard hat at the controls of a telehandler",
  "/images/field/treatment-plant-crane-lift.jpg":
    "Mobile crane lifting equipment at a water treatment plant with crates staged on a flatbed",
  "/images/field/venue-night-washdown.jpg":
    "RAS crew member pressure-washing a venue plaza at night beside an RAS service truck",
  "/images/field/warehouse-dock-fans.jpg":
    "Row of loading dock doors inside a distribution warehouse with dock fans, wheel chocks and yellow safety bollards",
  "/images/field/warehouse-floor-striping.jpg":
    "Warehouse floor with fresh yellow safety striping, protective bollards and forklifts",
  "/images/field/warehouse-striping.jpg":
    "Empty warehouse with fresh yellow floor striping and a row of loading dock doors",
  "/images/field/wastewater-plant-crane.jpg":
    "Mobile crane lifting equipment crates at a wastewater treatment plant",
  "/images/field/wastewater-plant-wide.jpg":
    "Wide view of a wastewater treatment plant with a mobile crane, trucks and staged equipment",
  "/images/field/welding-fabrication.jpg":
    "Welder fabricating a steel frame at night under work lights",
  "/images/field/welding-steel.jpg": "Welder welding structural steel in a fabrication shop",

  /* ------------------------------------------------- Brand & legacy photos */
  "/images/ras/about-banner.jpg":
    "Oceanfront entertainment district and amusement pier lit up at night",
  "/images/ras/about-dark.jpg": "Right Angle Solutions logo over RAS vacuum trucks",
  "/images/ras/about-environment.jpg":
    "RAS vacuum tanker truck and pickup working along a hillside road",
  "/images/ras/coast-to-coast.jpg":
    "Vacuum truck with an arrow board and traffic cones set up for roadside work at sunset",
  "/images/ras/construction-tall.jpg":
    "Concrete foundation forms laid out in front of a new metal building",
  "/images/ras/div-environmental-card.jpg":
    "Crew member in high-visibility gear inspecting the inside of a large culvert pipe",
  "/images/ras/div-fabrication-card.jpg": "Welder fabricating a steel frame at night",
  "/images/ras/div-facility-card.jpg":
    "RAS technician placing concrete during a facility repair beside a fire valve and bollards",
  "/images/ras/div-safety-card.jpg":
    "Confined space entrant in a harness and hard hat descending into an underground vault",
  "/images/ras/div-water-card.jpg": "New concrete storm drain inlet and rock-lined swale at sunset",
  "/images/ras/environment-crew.jpg":
    "RAS vacuum truck and crew working at night behind traffic barricades",
  "/images/ras/environmental-hero.jpg":
    "Crew member in high-visibility gear inspecting the inside of a large culvert pipe",
  "/images/ras/environmental-specialty.jpg": "RAS vacuum tanker truck parked at a facility",
  "/images/ras/fabrication-detail.jpg": "Welder working inside a large steel pipe section",
  "/images/ras/fabrication-specialty.jpg": "Welder at work in a fabrication shop",
  "/images/ras/facility-maintenance-2.jpg": "Newly paved and striped commercial parking lot",
  "/images/ras/facility-maintenance-6.jpg":
    "RAS service truck with an excavator and wheel loader at a facility work site",
  "/images/ras/facility-maintenance-7.jpg": "Concrete formwork beside a new metal building",
  "/images/ras/facility-maintenance-8.jpg":
    "Telehandler setting a baler in place in a facility parking lot",
  "/images/ras/facility-specialty.jpg":
    "Newly built metal building with a loading dock and ramp under a dramatic sky",
  "/images/ras/facility-sunrise.jpg": "Downtown high-rise buildings at sunrise",
  "/images/ras/footer-partner.jpg": "Right Angle Solutions logo over a crew working on site",
  "/images/ras/legal-partner.jpg": "Right Angle Solutions wordmark over a water facility",
  "/images/ras/ras-coverage-map.png":
    "Map of the United States marking where Right Angle Solutions supports clients",
  "/images/ras/safety-environmental-team.jpg":
    "RAS supervisors with a crew member in a protective suit and respirator during hazardous work",
  "/images/ras/safety-hero.jpg":
    "RAS safety observer in a branded high-visibility vest monitoring a crane operation beside covered trailers",
  "/images/ras/safety-priority.jpg":
    "Safety observer in a high-visibility vest monitoring a crane operation",
  "/images/ras/safety-rescue.jpg":
    "Confined space rescue team in harnesses preparing a rescue stretcher at a vault opening",
  "/images/ras/safety-specialty.jpg":
    "Electric forklifts at wall-mounted chargers protected by yellow guardrails",
  "/images/ras/warehouse-construction.jpg":
    "Completed warehouse interior with striped floor and loading dock doors",
  "/images/ras/water-environment.jpg":
    "Technician working beneath large process piping in a tight crawl space",
  "/images/ras/water-hero.jpg":
    "RAS technician in a harness working at a large pipe flange inside a confined space",
  "/images/ras/water-specialty.jpg":
    "RAS technician in a branded safety vest installing vertical turbine pumps in a pump room",
  "/images/ras/water-stormwater.jpg": "Labeled storm water piping in a facility utility space",
  "/images/hero-site-lead.jpg":
    "RAS site lead in a hard hat and branded safety vest overlooking a large steel-frame construction site with tower cranes at sunset",
  "/images/hero-sunrise-poster.jpg":
    "RAS site lead in a hard hat and branded safety vest watching the sun rise over a steel-frame construction site with tower cranes",
  "/images/hero-video-poster.jpg":
    "RAS site lead overlooking a large steel-frame construction site with tower cranes at sunset",
};

/**
 * Alt text for a photo: the catalog description, or the fallback when the
 * photo isn't catalogued (uploaded blog images carry their own alt text).
 */
export function altFor(src: string | undefined, fallback = ""): string {
  if (!src) return fallback;
  const path = src.replace(/^https?:\/\/[^/]+/, "").split("?")[0]!;
  return IMAGE_ALT[path] ?? fallback;
}

/**
 * `srcset` for a site photo: the WebP copies made by
 * scripts/responsive-images.py plus the original JPEG as the widest choice,
 * so a phone downloads a ~50 KB WebP instead of the full-size photo. Returns
 * undefined for anything that has no copies (logos, uploads, other hosts).
 */
export function srcSetFor(src: string | undefined): string | undefined {
  if (!src) return undefined;
  const path = src.replace(/^https?:\/\/[^/]+/, "").split("?")[0]!;
  const widths = (responsiveWidths as Record<string, number[]>)[path];
  if (!widths || widths.length < 2) return undefined;
  const original = widths[widths.length - 1]!;
  const stem = path.replace(/^\/images\//, "/images/r/").replace(/\.jpe?g$/i, "");
  return [
    ...widths.slice(0, -1).map((width) => `${stem}-${width}.webp ${width}w`),
    `${path} ${original}w`,
  ].join(", ");
}

/** `src`, `srcSet` and `sizes` for a site photo; spread onto an <img>. */
export function photoProps(src: string, sizes = "100vw") {
  const srcSet = srcSetFor(src);
  return srcSet ? { src, srcSet, sizes } : { src };
}
