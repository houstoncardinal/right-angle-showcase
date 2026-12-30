import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { PAGE_CACHE_TAG } from "./lib/live-updates";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * Public pages are the same for every visitor, so Netlify's edge may keep a
 * copy: fresh for 30 s, then served instantly while a new copy renders in the
 * background (up to 5 min). Every admin save that affects the site clears
 * these copies straight away (cache tag below), so the next page load shows
 * the change; every deploy clears them too. The dashboard, review pages, APIs and server
 * functions are never cached.
 */
const NEVER_CACHE = /^\/(admin|review|api|_server|_serverFn|__)/;
function withEdgeCache(request: Request, response: Response): Response {
  if (request.method !== "GET" || response.status !== 200) return response;
  const url = new URL(request.url);
  if (NEVER_CACHE.test(url.pathname)) return response;
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  if (response.headers.has("set-cookie") || response.headers.has("netlify-cdn-cache-control"))
    return response;
  const headers = new Headers(response.headers);
  headers.set(
    "Netlify-CDN-Cache-Control",
    "public, durable, s-maxage=30, stale-while-revalidate=300",
  );
  headers.set("Netlify-Vary", "query");
  // Lets an admin save clear every cached page at once (lib/site-updates.server.ts).
  headers.set("Netlify-Cache-Tag", PAGE_CACHE_TAG);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    // One address per page: "/about-us/" → "/about-us" with a permanent 301
    // (the router's own redirect is a temporary 307, which search engines
    // don't treat as a move). Matters most for the old site's indexed URLs.
    if (request.method === "GET" || request.method === "HEAD") {
      const url = new URL(request.url);
      if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
        url.pathname = url.pathname.replace(/\/+$/, "") || "/";
        return new Response(null, {
          status: 301,
          headers: { location: url.pathname + url.search },
        });
      }
    }
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return withEdgeCache(request, await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
