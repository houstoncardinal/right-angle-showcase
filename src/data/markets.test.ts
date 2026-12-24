import { describe, expect, it } from "vitest";

import { markets } from "./markets";

describe("market overview headlines", () => {
  it.each(markets.map((market) => [market.slug, market] as const))(
    "%s headline phrases spell the description",
    (_slug, market) => {
      expect(market.headline.join(" ")).toBe(market.description);
      // Each phrase never wraps, so keep it short enough for a phone line.
      for (const phrase of market.headline) expect(phrase.length).toBeLessThanOrEqual(26);
    },
  );
});
