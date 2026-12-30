import { createFileRoute } from "@tanstack/react-router";

import { RequestsScreen } from "@/components/admin/RequestsScreen";

export const Route = createFileRoute("/admin/requests")({
  // ?layout=board opens the pipeline board (the Command center links straight to it).
  validateSearch: (search: Record<string, unknown>): { layout?: "board" } =>
    search["layout"] === "board" ? { layout: "board" } : {},
  component: RequestsScreen,
});
