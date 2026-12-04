import { createFileRoute, redirect } from "@tanstack/react-router";

/** Previous-website URL — permanently redirected to its new division. */
export const Route = createFileRoute("/divisions/safety-rescue")({
  beforeLoad: () => {
    throw redirect({ to: "/divisions/safety", statusCode: 301 });
  },
});
