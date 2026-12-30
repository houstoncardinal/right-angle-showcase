import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { getGlobalStartContext } from "@tanstack/react-start";
import { routeTree } from "./routeTree.gen";

/**
 * This response's Content-Security-Policy nonce (src/lib/csp.ts): set by the
 * security middleware in src/start.ts on the server; in the browser, read
 * back from the <meta property="csp-nonce"> the router renders, so scripts
 * it adds after hydration carry the same nonce.
 */
function cspNonce(): string | undefined {
  if (typeof document !== "undefined")
    return (
      document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content || undefined
    );
  try {
    return (getGlobalStartContext() as { cspNonce?: string } | undefined)?.cspNonce;
  } catch {
    return undefined;
  }
}

export const getRouter = () => {
  const nonce = cspNonce();
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    // New pages always open at the top, instantly (the stylesheet's smooth
    // scrolling is kept for in-page anchors only). Back/forward restores position.
    scrollRestoration: true,
    scrollRestorationBehavior: "instant",
    // Load a page's code as soon as a link is hovered or focused, so clicks
    // (e.g. in the mega menus) open the page immediately.
    defaultPreload: "intent",
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    ...(nonce ? { ssr: { nonce } } : {}),
  });

  return router;
};
