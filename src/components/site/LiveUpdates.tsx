/**
 * Keeps open pages current: listens for "changed" messages sent after a
 * save in /admin (see lib/live-updates.ts) and reloads only the data that
 * changed. Works the same in admin tabs, so two people editing see each
 * other's changes.
 *
 * Nothing loads until the page is idle, and if Realtime can't connect the
 * page simply keeps its usual refresh (on focus and every minute).
 */
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import {
  SCOPE_PATHS,
  SCOPE_QUERIES,
  SITE_CHANNEL,
  SITE_EVENT,
  type SiteScope,
} from "@/lib/live-updates";

/** The project's origin (any path on the configured URL is dropped). */
const ORIGIN = (() => {
  try {
    const url = new URL((import.meta.env.VITE_SUPABASE_URL ?? "").trim());
    return url.protocol === "https:" ? url.origin : "";
  } catch {
    return "";
  }
})();
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim();
/** Messages within this window are handled together (and repeats are dropped). */
const GAP_MS = 2500;
const ALL = Object.keys(SCOPE_QUERIES) as SiteScope[];

export function LiveUpdates() {
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    if (!ORIGIN || !KEY) return;
    let stopped = false;
    let cleanup = () => {};
    const pending = new Set<SiteScope>();
    let timer: number | undefined;
    let lastRun = 0;

    const flush = () => {
      timer = undefined;
      lastRun = Date.now();
      const scopes = [...pending];
      pending.clear();
      const path = window.location.pathname;
      let reloadRoute = false;
      for (const scope of scopes) {
        for (const queryKey of SCOPE_QUERIES[scope] ?? [])
          void queryClient.invalidateQueries({ queryKey: [...queryKey] });
        if (SCOPE_PATHS[scope]?.test(path)) reloadRoute = true;
      }
      if (reloadRoute) void router.invalidate();
    };

    const queue = (scopes: unknown) => {
      for (const scope of Array.isArray(scopes) ? scopes : [])
        if (typeof scope === "string" && scope in SCOPE_QUERIES) pending.add(scope as SiteScope);
      if (!pending.size || timer !== undefined) return;
      timer = window.setTimeout(flush, Math.max(400, lastRun + GAP_MS - Date.now()));
    };

    const start = async () => {
      const { createClient } = await import("@supabase/supabase-js");
      if (stopped) return;
      const client = createClient(ORIGIN, KEY, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      let connectedBefore = false;
      const channel = client
        .channel(SITE_CHANNEL)
        .on("broadcast", { event: SITE_EVENT }, ({ payload }) =>
          queue((payload as { scopes?: unknown } | undefined)?.scopes),
        )
        .subscribe((status) => {
          if (status !== "SUBSCRIBED") return;
          // Back after a dropped connection: catch up on anything missed.
          if (connectedBefore) queue(ALL);
          connectedBefore = true;
        });
      cleanup = () => void client.removeChannel(channel);
    };

    const idle =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(() => void start(), { timeout: 4000 })
        : window.setTimeout(() => void start(), 2000);

    return () => {
      stopped = true;
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      if (timer !== undefined) window.clearTimeout(timer);
      cleanup();
    };
  }, [queryClient, router]);

  return null;
}
