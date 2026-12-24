/**
 * Server functions behind /admin › Website & SEO.
 *
 * The Search Console module is imported inside the handler so its code (and
 * the credentials it reads) never reaches the browser bundle.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type { SearchConsoleReport, SearchRow, SearchTotals } from "./search-console";

/** Google Search Console: searches, impressions, clicks and positions for the last N days. */
export const getSearchConsole = createServerFn({ method: "GET" })
  .validator(
    z.object({
      days: z.number().int().min(7).max(90),
      /** Skip the 15-minute cache. */
      fresh: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { searchConsoleReport } = await import("./search-console");
    return searchConsoleReport(data.days, data.fresh ?? false);
  });
