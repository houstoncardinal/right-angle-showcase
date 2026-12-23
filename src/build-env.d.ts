/** Injected by vite.config.ts at build time (YYYY-MM-DD). */
declare const __BUILD_DATE__: string | undefined;

/** Browser-safe Supabase values Vite inlines from VITE_* variables at build time. */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PROJECT_ID?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  /** Public Mapbox token (pk.…) for the interactive maps; optional. */
  readonly VITE_MAPBOX_TOKEN?: string;
  /** Google PageSpeed Insights API key for /admin › Website & SEO speed tests; optional. */
  readonly VITE_PAGESPEED_API_KEY?: string;
}
