import { createFileRoute, redirect } from "@tanstack/react-router";

/** Previous-website URL — permanently redirected to its new division. */
export const Route = createFileRoute("/divisions/amusement-park-novel-venue-services")({
  beforeLoad: () => {
    throw redirect({ to: "/divisions/specialty", statusCode: 301 });
  },
});
