import { createFileRoute } from "@tanstack/react-router";

import { CapabilityPage, capabilityHead } from "@/components/site/CapabilityPage";
import { getCapability } from "@/data/capabilities";

const capability = getCapability("program-project-management");

export const Route = createFileRoute("/capabilities/program-project-management")({
  head: () => capabilityHead(capability),
  component: () => <CapabilityPage capability={capability} />,
});
