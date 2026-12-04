import { createFileRoute, redirect } from "@tanstack/react-router";

/** Previous-website URL — permanently redirected to its new division. */
export const Route = createFileRoute("/divisions/facility-maintenance-and-construction")({
  beforeLoad: () => {
    throw redirect({ to: "/divisions/services", statusCode: 301 });
  },
});
