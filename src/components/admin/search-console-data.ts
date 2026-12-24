/** Google Search Console data for /admin › Website & SEO (see src/lib/search-console.ts). */
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getSearchConsole } from "@/lib/seo-api";

/** Google's reports cover the last 28 days, its own standard window. */
export const GSC_DAYS = 28;

/** Search Console for the last 28 days (cached 15 minutes on the server). */
export function useSearchConsole() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["search-console", GSC_DAYS],
    queryFn: () => getSearchConsole({ data: { days: GSC_DAYS } }),
    staleTime: 10 * 60_000,
  });
  const refresh = async () => {
    const next = await getSearchConsole({ data: { days: GSC_DAYS, fresh: true } });
    client.setQueryData(["search-console", GSC_DAYS], next);
  };
  return { report: query.data, loading: query.isLoading, refresh };
}
