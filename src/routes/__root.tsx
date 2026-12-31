import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AutoLinkScope } from "@/components/site/AutoLink";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NotFoundPage } from "@/components/site/NotFoundPage";
import { REVIEW_PATH } from "@/data/site-review";
import { trackEvent, useSiteAnalytics } from "@/lib/analytics";
import { A11Y_BOOT_SCRIPT } from "@/lib/a11y";
import { ZOD_BOOT_SCRIPT } from "@/lib/zod-csp";
import { siteGraph } from "@/lib/schema";
import { scriptJson } from "@/lib/seo";

import { IconSprite } from "@/components/site/icons";
import { CredentialsProvider, credentialsQuery } from "@/components/site/credentials/context";
import { LiveUpdates } from "@/components/site/LiveUpdates";
import { setCredentialSnapshot, setLocationPhrases } from "@/lib/credentials/snapshot";
import { ImagesProvider, imagesQuery } from "@/components/site/images/context";
import { LocationsProvider, locationsQuery } from "@/components/site/locations/context";
import { locationPhrases } from "@/lib/locations/model";
import { setLocationSnapshot } from "@/lib/locations/snapshot";
function NotFoundComponent() {
  return <NotFoundPage />;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Live credentials (Supabase), read on every server render so /admin edits
  // appear on the next page load. Never throws: an outage returns the last
  // good copy or an empty, "unavailable" set.
  // Locations (/admin › Locations) load the same way for every map, and image
  // swaps (/admin › Images) for every photo.
  loader: async ({ context }) => {
    const [credentials, locations, images] = await Promise.all([
      context.queryClient.ensureQueryData(credentialsQuery),
      context.queryClient.ensureQueryData(locationsQuery),
      context.queryClient.ensureQueryData(imagesQuery),
    ]);
    setLocationSnapshot(locations);
    setLocationPhrases(locationPhrases(locations));
    setCredentialSnapshot(credentials);
    return { credentials, locations, images };
  },
  // The provider refreshes credentials itself; don't refetch on every navigation.
  shouldReload: false,
  head: ({ loaderData }) => ({
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Right Angle Solutions | People. Solutions. A Stronger Tomorrow." },
      {
        name: "description",
        content:
          "Right Angle Solutions delivers integrated construction, technical services, and workforce solutions to commercial, industrial, and government organizations nationwide.",
      },
      { name: "author", content: "Right Angle Solutions, Inc." },
      { name: "theme-color", content: "#334a76" },
      { name: "format-detection", content: "telephone=yes" },
      { name: "geo.region", content: "US-CA" },
      { name: "geo.placename", content: "Anaheim, California" },
      { property: "og:site_name", content: "Right Angle Solutions, Inc.®" },
      { property: "og:locale", content: "en_US" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      // Every face painted above the fold (body, nav, eyebrows, headlines and
      // buttons), ~15 KB each and cached for a year, so text renders in the
      // brand fonts on first paint instead of swapping in late.
      ...[
        "barlow-normal-400",
        "barlow-normal-500",
        "barlow-condensed-normal-600",
        "barlow-condensed-normal-700",
      ].map((face) => ({
        rel: "preload",
        href: `/fonts/${face}.woff2`,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
      {
        rel: "stylesheet",
        href: appCss,
      },
      // Request Service (Jobber): open the connections early so the form is quick.
      { rel: "preconnect", href: "https://clienthub.getjobber.com" },
      { rel: "preconnect", href: "https://d3ey4dbjkt2f6s.cloudfront.net" },
      { rel: "icon", href: "/brand/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { rel: "icon", href: "/brand/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      { rel: "apple-touch-icon", href: "/brand/favicon-180x180.png" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
    scripts: [
      // Applies saved accessibility preferences before first paint (no flash).
      { children: A11Y_BOOT_SCRIPT },
      // Keeps zod within the Content-Security-Policy (see lib/zod-csp.ts).
      { children: ZOD_BOOT_SCRIPT },
      {
        type: "application/ld+json",
        children: scriptJson({
          "@context": "https://schema.org",
          "@graph": siteGraph(loaderData?.credentials.items ?? []),
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // Accessibility preferences are set on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <IconSprite />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { credentials, locations, images } = Route.useLoaderData();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useSiteAnalytics();

  // The /admin dashboard and the client website review have their own shell —
  // no public header, footer or skip link.
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === REVIEW_PATH) {
    return (
      <QueryClientProvider client={queryClient}>
        <LocationsProvider initial={locations}>
          <ImagesProvider initial={images}>
            <CredentialsProvider initial={credentials}>
              <LiveUpdates />
              {/* Required: nested routes render here. */}
              <Outlet />
            </CredentialsProvider>
          </ImagesProvider>
        </LocationsProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LocationsProvider initial={locations}>
        <ImagesProvider initial={images}>
          <CredentialsProvider initial={credentials}>
            <LiveUpdates />
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-sm focus:bg-primary focus:px-4 focus:py-3 focus:font-display focus:font-semibold focus:uppercase focus:text-primary-foreground"
            >
              Skip to content
            </a>
            <Header />
            <main id="main">
              <AutoLinkScope>
                {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                <Outlet />
              </AutoLinkScope>
            </main>
            <Footer />
          </CredentialsProvider>
        </ImagesProvider>
      </LocationsProvider>
    </QueryClientProvider>
  );
}
