/**
 * Tells the website that admin data changed (see ./live-updates.ts).
 *
 * Call announceSiteChange(...) from a server-function handler after a save
 * has reached the database. It never throws: the save already succeeded, and
 * pages still pick the change up on their own (every page render reads the
 * database, and open pages re-check every minute).
 */
import {
  PAGE_CACHE_TAG,
  PUBLIC_SCOPES,
  SITE_CHANNEL,
  SITE_EVENT,
  type SiteScope,
} from "./live-updates";
import { supabaseEnv } from "./supabase-store";

const TIMEOUT_MS = 3000;

type NetlifyGlobal = { context?: { waitUntil?: (promise: Promise<unknown>) => void } | null };

export async function announceSiteChange(...scopes: SiteScope[]) {
  const work = Promise.allSettled([
    scopes.some((scope) => PUBLIC_SCOPES.includes(scope)) ? clearPageCache() : null,
    broadcast(scopes),
  ]).then((results) => {
    for (const result of results)
      if (result.status === "rejected")
        console.warn(
          "[live-updates]",
          result.reason instanceof Error ? result.reason.message : result.reason,
        );
  });
  // On Netlify, finish after the response is sent so saves stay fast.
  const netlify = (globalThis as { Netlify?: NetlifyGlobal }).Netlify;
  if (netlify?.context?.waitUntil) netlify.context.waitUntil(work);
  else await work;
}

/** Drops Netlify's cached copies of the public pages (production only). */
async function clearPageCache() {
  if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) return; // local dev: nothing is cached
  const { purgeCache } = await import("@netlify/cache");
  await Promise.race([
    purgeCache({ tags: [PAGE_CACHE_TAG] }),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("page cache purge timed out")), TIMEOUT_MS),
    ),
  ]);
}

/** Sends the "changed" message to every open page through Supabase Realtime. */
async function broadcast(scopes: SiteScope[]) {
  const { url, secretKey } = supabaseEnv();
  if (!url || !secretKey) return;
  const headers: Record<string, string> = { apikey: secretKey, "content-type": "application/json" };
  // Older service-role keys are JWTs and also go in Authorization.
  if (secretKey.startsWith("eyJ")) headers["authorization"] = `Bearer ${secretKey}`;
  const response = await fetch(`${url}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      messages: [{ topic: SITE_CHANNEL, event: SITE_EVENT, payload: { scopes, at: Date.now() } }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`realtime broadcast returned ${response.status}`);
}
