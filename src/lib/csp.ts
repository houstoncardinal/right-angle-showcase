/**
 * Content-Security-Policy for the live site: the browser runs only the
 * scripts this site serves itself (its own bundles, plus inline scripts that
 * carry this response's random nonce) and the Jobber request-form snippet.
 * Anything else that ends up in a page — a <script> or onclick="" slipped
 * into a blog post, credential or banner, a script from another website —
 * is refused, so injected text can never run as code.
 *
 * Applied in src/start.ts to every server-rendered page. TanStack Router puts
 * the nonce on its own inline scripts (hydration data, the accessibility
 * boot script) through the router's `ssr.nonce` option (src/router.tsx).
 *
 * When adding a third-party service, add its origins to the matching list
 * below and check the browser console for "Refused to…" messages.
 */

/** Frames: only this site and the Lovable editor may embed pages (clickjacking). */
export const FRAME_ANCESTORS =
  "'self' https://lovable.dev https://*.lovable.dev https://*.lovable.app https://*.lovableproject.com";

/** Jobber's embedded service-request form (ServiceRequestDialog). */
const JOBBER_ASSETS = "https://d3ey4dbjkt2f6s.cloudfront.net";
const JOBBER_HUB = "https://clienthub.getjobber.com https://*.getjobber.com";

/** Mapbox maps (MapboxCoverage, admin › Locations): styles, tiles, fonts, telemetry. */
const MAPBOX = "https://api.mapbox.com https://*.tiles.mapbox.com https://events.mapbox.com";

/** Supabase: live updates (LiveUpdates.tsx) and credential logos/documents. */
const SUPABASE = "https://*.supabase.co wss://*.supabase.co";

/** A random, single-use nonce (base64, 128 bits). */
export function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/** The full policy for one response. */
export function contentSecurityPolicy(nonce: string) {
  const directives: Record<string, string> = {
    "default-src": "'self'",
    "script-src": `'self' 'nonce-${nonce}' ${JOBBER_ASSETS}`,
    // Inline style attributes are part of how React and the map libraries
    // position things; styles can't run code, so they're allowed.
    "style-src": `'self' 'unsafe-inline' ${JOBBER_ASSETS} https://api.mapbox.com`,
    // Photos, credential logos (any https host an admin links), map tiles,
    // review screenshots (data:/blob:).
    "img-src": "'self' data: blob: https:",
    "font-src": "'self' data:",
    "connect-src": `'self' ${MAPBOX} ${SUPABASE} ${JOBBER_HUB}`,
    "frame-src": `'self' ${JOBBER_HUB}`,
    // Mapbox draws in a web worker it creates from a blob: URL.
    "worker-src": "'self' blob:",
    "child-src": "'self' blob:",
    "media-src": "'self' blob: data:",
    "manifest-src": "'self'",
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": `'self' ${JOBBER_HUB}`,
    "frame-ancestors": FRAME_ANCESTORS,
  };
  return Object.entries(directives)
    .map(([name, value]) => `${name} ${value}`)
    .join("; ");
}
