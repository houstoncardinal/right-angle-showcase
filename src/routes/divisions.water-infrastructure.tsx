import { createFileRoute, redirect } from "@tanstack/react-router";

/** Previous-website URL — permanently redirected to its new division. */
export const Route = createFileRoute("/divisions/water-infrastructure")({
  beforeLoad: () => {
    throw redirect({ to: "/divisions/sustainables", statusCode: 301 });
  },
});
