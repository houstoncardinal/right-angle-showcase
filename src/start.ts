import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { contentSecurityPolicy, createNonce, FRAME_ANCESTORS } from "./lib/csp";
import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

/**
 * Browser security headers for server-rendered pages and server functions.
 * Netlify applies the [[headers]] rules in netlify.toml only to static files,
 * not to responses from the server function, so pages get them here (keep the
 * two lists in step). HSTS and nosniff are already added by Netlify.
 *
 * Content-Security-Policy (src/lib/csp.ts): on the built site, only this
 * site's own scripts run; each response gets a fresh nonce that the router
 * puts on its inline scripts (src/router.tsx reads it from this context).
 * The dev server injects its own unmarked scripts (hot reload, the Lovable
 * editor), so there only the framing rule applies. Setting CSP_REPORT_ONLY=1
 * in the hosting environment switches the script rules to report-only
 * (logged in the browser console, not enforced) without a code change.
 *
 * Framing: only this site and the Lovable editor (which previews the site in
 * an iframe) may embed pages; every other site is blocked (clickjacking).
 * Browsers that support CSP use frame-ancestors and ignore X-Frame-Options;
 * older ones fall back to SAMEORIGIN.
 */
const SECURITY_HEADERS: Record<string, string> = {
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
};

function policyHeaders(nonce: string): Record<string, string> {
  const framing = `frame-ancestors ${FRAME_ANCESTORS}`;
  if (!import.meta.env.PROD) return { "Content-Security-Policy": framing };
  const policy = contentSecurityPolicy(nonce);
  if (process.env["CSP_REPORT_ONLY"] === "1")
    return { "Content-Security-Policy": framing, "Content-Security-Policy-Report-Only": policy };
  return { "Content-Security-Policy": policy };
}

const securityHeadersMiddleware = createMiddleware().server(async ({ next }) => {
  const cspNonce = createNonce();
  const result = await next({ context: { cspNonce } });
  // A route that sets its own policy (uploaded files are sandboxed) keeps it.
  const missing = Object.entries({ ...SECURITY_HEADERS, ...policyHeaders(cspNonce) }).filter(
    ([name]) => !result.response.headers.has(name),
  );
  if (!missing.length) return result;
  try {
    for (const [name, value] of missing) result.response.headers.set(name, value);
    return result;
  } catch {
    // Some responses (redirects, fetched responses) have read-only headers: copy them.
    const response = new Response(result.response.body, result.response);
    for (const [name, value] of missing) response.headers.set(name, value);
    return { ...result, response };
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// requestMiddleware runs on every request; functionMiddleware only on server functions, where
// client sendContext is unvalidated input. Append to these arrays, never replace them.
// Enabling Lovable Cloud adds functionMiddleware: [attachSupabaseAuth], the bearer token that
// requireSupabaseAuth server functions need. Add it by hand only if Lovable Cloud or a
// user-managed Supabase project is connected, no middleware here sets Authorization, and the
// project did not intentionally replace it.
export const startInstance = createStart(() => ({
  // Security headers first, so they also cover the error page.
  requestMiddleware: [securityHeadersMiddleware, errorMiddleware, csrfMiddleware],
}));
