import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("operations-maintenance");

export const Route = createFileRoute("/capabilities/operations-maintenance")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
