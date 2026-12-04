import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("construction-renovation");

export const Route = createFileRoute("/capabilities/construction-renovation")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
