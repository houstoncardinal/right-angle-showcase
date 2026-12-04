import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("stormwater-water-systems");

export const Route = createFileRoute("/capabilities/stormwater-water-systems")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
