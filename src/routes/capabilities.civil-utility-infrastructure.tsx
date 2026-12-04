import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("civil-utility-infrastructure");

export const Route = createFileRoute("/capabilities/civil-utility-infrastructure")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
