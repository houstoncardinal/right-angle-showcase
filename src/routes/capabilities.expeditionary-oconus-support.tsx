import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("expeditionary-oconus-support");

export const Route = createFileRoute("/capabilities/expeditionary-oconus-support")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
