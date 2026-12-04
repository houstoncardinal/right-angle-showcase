import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("facility-support-services");

export const Route = createFileRoute("/capabilities/facility-support-services")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
