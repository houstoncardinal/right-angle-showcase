import { waterDetails } from "@/data/panels";
import { serviceLines } from "@/data/service-lines";
import { PanelStrip, type Panel } from "./Landing";

const field = (name: string) => `/images/field/${name}.jpg`;
const ras = (name: string) => `/images/ras/${name}.jpg`;

/** A Sustainables service-line page, by the line's id in the division data. */
const sustainablesLine = (id: string) => {
  const line = serviceLines.find(
    (item) => item.division.slug === "sustainables" && item.capability.id === id,
  );
  return line ? { division: line.division.slug, service: line.slug } : undefined;
};

/**
 * Water, wastewater, water reuse and stormwater: the core of the Sustainables
 * division. Every card pairs two photos of that exact work, chosen so none
 * repeats a photo already shown higher up the Sustainables page.
 */
const waterPanels: Panel[] = [
  {
    key: "water-systems",
    title: "Water Systems",
    tagline: "Pumps, pump stations and pipelines—installed, maintained and kept running.",
    image: field("pump-install-crew"),
    imageAlt: "RAS crew installing a pump and motor assembly on a process skid",
    secondImage: ras("water-specialty"),
    secondImageAlt: "An RAS technician installing vertical turbine pumps in a pump room",
    to: "/capabilities/stormwater-water-systems",
    details: waterDetails("systems"),
  },
  {
    key: "wastewater",
    title: "Wastewater Management",
    tagline: "Treatment plants, lift stations and discharge compliance—kept running.",
    image: field("wastewater-plant-wide"),
    imageAlt: "A wastewater treatment plant with a mobile crane, trucks and staged equipment",
    secondImage: field("plant-walkthrough"),
    secondImageAlt: "A technician walking through the pipe gallery of a treatment plant",
    service: sustainablesLine("water-wastewater-reuse"),
    details: waterDetails("wastewater"),
  },
  {
    key: "water-reuse",
    title: "Water Reuse",
    tagline: "Membrane filtration and reuse systems that turn wastewater into a resource.",
    image: field("membrane-lift-sky"),
    imageAlt: "A membrane filtration module lifted from its shipping crate by crane",
    secondImage: field("tank-catwalk"),
    secondImageAlt:
      "A technician in a harness climbing a caged ladder to an elevated treatment tank platform",
    to: "/markets/sustainability",
    details: waterDetails("reuse"),
  },
  {
    key: "stormwater",
    title: "Stormwater",
    tagline: "Drainage, NPDES compliance and storm systems that perform when it rains.",
    image: ras("water-stormwater"),
    imageAlt: "Labeled storm water piping in a facility utility space",
    secondImage: ras("div-environmental-card"),
    secondImageAlt: "A crew member inspecting the inside of a large culvert pipe",
    service: sustainablesLine("stormwater-water"),
    details: waterDetails("stormwater"),
  },
];

/** The Sustainables page's water band: four photo cards on a light band. */
export function WaterBand() {
  return (
    <PanelStrip
      id="water"
      tone="light"
      eyebrow="Water & wastewater"
      title="Critical water infrastructure, managed end to end."
      lead="The Sustainables division builds, maintains and restores the water systems, wastewater treatment and water reuse infrastructure that facilities and communities depend on—and keeps it compliant."
      label="Water and wastewater services"
      panels={waterPanels}
      action={{
        label: "Explore water & wastewater",
        to: "/capabilities/stormwater-water-systems",
      }}
      accent
    />
  );
}
