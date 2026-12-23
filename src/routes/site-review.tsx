import { createFileRoute } from "@tanstack/react-router";

import {
  SiteReview,
  type ReviewMode,
  type ReviewSearch,
  type ReviewView,
} from "@/components/review/SiteReview";

/**
 * /site-review — the client website review. Unlisted: not in the menus,
 * footer, sitemap or site search, and hidden from search engines. Decisions
 * and edits are collected in /admin › Launch readiness.
 */
const MODES: ReviewMode[] = ["pages", "edits"];
const VIEWS: ReviewView[] = ["chrome", "media", "links"];

export const Route = createFileRoute("/site-review")({
  validateSearch: (search: Record<string, unknown>): ReviewSearch => {
    const { mode, page, view } = search;
    return {
      // "feedback" is the old name of the Edits section (older links).
      mode:
        mode === "feedback"
          ? "edits"
          : MODES.includes(mode as ReviewMode) && mode !== "pages"
            ? (mode as ReviewMode)
            : undefined,
      page: typeof page === "string" && page.startsWith("/") ? page.slice(0, 300) : undefined,
      view: VIEWS.includes(view as ReviewView) ? (view as ReviewView) : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Website Review | Right Angle Solutions" },
      { name: "description", content: "Review every page of the Right Angle Solutions website." },
      { name: "robots", content: "noindex, nofollow, noarchive" },
    ],
  }),
  component: SiteReviewRoute,
});

function SiteReviewRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <SiteReview
      search={search}
      navigate={(next) =>
        void navigate({
          search: {
            mode: next.mode === "pages" ? undefined : next.mode,
            page: next.page,
            view: next.page ? undefined : next.view,
          },
        })
      }
    />
  );
}
