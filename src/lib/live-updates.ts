/**
 * Shared names for live updates (used by the server and the browser).
 *
 * When something is saved in /admin, the server (site-updates.server.ts):
 *  1. clears Netlify's cached copy of the public pages (cache tag below), so
 *     the next page load anywhere renders the new data, and
 *  2. sends a "changed" message on a Supabase Realtime channel. Every open
 *     page and admin tab listens (components/site/LiveUpdates.tsx) and
 *     reloads just the data that changed, within a second or two.
 *
 * The message carries only which kind of data changed, never the data.
 */

/** What changed. The first six appear on the public site. */
export type SiteScope =
  | "credentials"
  | "locations"
  | "images"
  | "settings"
  | "posts"
  | "jobs"
  | "requests"
  | "applications"
  | "pipeline";

export const PUBLIC_SCOPES: readonly SiteScope[] = [
  "credentials",
  "locations",
  "images",
  "settings",
  "posts",
  "jobs",
];

export const SITE_CHANNEL = "site-updates";
export const SITE_EVENT = "changed";

/** Netlify cache tag on every cached public page. */
export const PAGE_CACHE_TAG = "site-pages";

/** The react-query data each scope refreshes in an open browser tab. */
export const SCOPE_QUERIES: Record<SiteScope, readonly (readonly string[])[]> = {
  credentials: [["public-credentials"], ["admin-credentials"]],
  locations: [["public-locations"], ["admin-locations"]],
  images: [["public-images"], ["admin-images"]],
  settings: [["public-settings"], ["admin-data"]],
  posts: [["admin-blog"]],
  jobs: [["admin-careers"]],
  requests: [["admin-data"]],
  applications: [["admin-careers"]],
  pipeline: [["admin-pipeline"]],
};

/** Public pages whose route data (not react-query) comes from a scope. */
export const SCOPE_PATHS: Partial<Record<SiteScope, RegExp>> = {
  posts: /^\/blog(\/|$)/,
  jobs: /^\/careers(\/|$)/,
};
