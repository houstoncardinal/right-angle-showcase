import { createFileRoute } from "@tanstack/react-router";

import { ContractsScreen } from "@/components/admin/ContractsScreen";

export const Route = createFileRoute("/admin/contracts")({
  component: ContractsScreen,
});
