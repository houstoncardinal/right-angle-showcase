import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("emergency-response");

export const Route = createFileRoute("/capabilities/emergency-response")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
