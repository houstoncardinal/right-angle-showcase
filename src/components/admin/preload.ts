/**
 * Instant /admin screens.
 *
 * Each admin route preloads the data its screen needs in its loader. On the
 * first visit that happens on the server, so the page arrives fully drawn
 * (no blank screen, no spinners); the results travel with the page and are
 * put into the browser's query cache before anything renders. Moving
 * between screens reuses the cache, and links preload on hover.
 *
 * A slow source never holds a page hostage: anything that isn't back within
 * the time budget is skipped and that panel loads on its own.
 */
import type { QueryClient } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { getAdminData, getAnalytics } from "@/lib/admin-api";
import { getCareersAdmin } from "@/lib/careers-api";
import { getCredentialsAdmin } from "@/lib/credentials/api";
import { getAdminLocations } from "@/lib/locations/api";
import { getAdminImages } from "@/lib/images/api";
import { getBlogAdmin } from "@/lib/blog-api";
import { getReviewAdmin } from "@/lib/review-api";

type Spec = { queryKey: readonly unknown[]; queryFn: () => Promise<unknown> };

export const adminQueries = {
  data: { queryKey: ["admin-data"], queryFn: () => getAdminData() },
  analytics: (days: number) => ({
    queryKey: ["admin-analytics", days],
    queryFn: () => getAnalytics({ data: { days } }),
  }),
  careers: { queryKey: ["admin-careers"], queryFn: () => getCareersAdmin() },
  credentials: { queryKey: ["admin-credentials"], queryFn: () => getCredentialsAdmin() },
  locations: { queryKey: ["admin-locations"], queryFn: () => getAdminLocations() },
  images: { queryKey: ["admin-images"], queryFn: () => getAdminImages() },
  blog: { queryKey: ["admin-blog"], queryFn: () => getBlogAdmin() },
  review: { queryKey: ["site-review-admin"], queryFn: () => getReviewAdmin() },
} satisfies Record<string, Spec | ((days: number) => Spec)>;

export type Seed = { key: readonly unknown[]; data: unknown }[];

const isServer = typeof window === "undefined";

/** Loads the given queries (cache first) within a time budget. */
export async function preload(client: QueryClient, specs: Spec[]): Promise<Seed> {
  const budget = isServer ? 2500 : 900;
  const timeout = new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), budget));
  const results = await Promise.all(
    specs.map(async (spec) => {
      const cached = client.getQueryData(spec.queryKey);
      if (cached !== undefined) return { key: spec.queryKey, data: cached, cached: true };
      const data = await Promise.race([
        client.ensureQueryData(spec).catch(() => undefined),
        timeout,
      ]);
      return { key: spec.queryKey, data: data === "timeout" ? undefined : data, cached: false };
    }),
  );
  // In the browser the cache already holds these; only the server's copy needs to travel.
  return results
    .filter((result) => result.data !== undefined && (isServer || !result.cached))
    .map(({ key, data }) => ({ key, data }));
}

/** Puts preloaded data into the browser's cache before the first render. */
export function useSeed(seed: Seed | undefined) {
  const client = useQueryClient();
  useState(() => {
    for (const { key, data } of seed ?? [])
      if (client.getQueryData(key) === undefined) client.setQueryData(key, data);
    return null;
  });
}
