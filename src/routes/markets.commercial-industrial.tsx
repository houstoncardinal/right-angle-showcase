import { createFileRoute } from "@tanstack/react-router";

import { MarketPage } from "@/components/site/MarketPage";
import { getMarket } from "@/data/markets";
import { divisions } from "@/data/site";
import { marketService, webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";

const market = getMarket("commercial-industrial");
// Every market is served by all six divisions.
const divisionTitles = divisions.map((d) => d.title);
const description = market.metaDescription;

export const Route = createFileRoute("/markets/commercial-industrial")({
  head: () =>
    pageHead({
      title: market.metaTitle,
      description,
      path: market.path,
      image: market.image,
      imageAlt: market.imageAlt,
      schema: [
        ...webPage({
          path: market.path,
          name: market.metaTitle,
          description,
          image: market.image,
          about: `${market.path}#service`,
          trail: [
            { name: "Markets", path: "/markets" },
            { name: market.title, path: market.path },
          ],
        }),
        marketService(market, divisionTitles),
      ],
    }),
  component: () => <MarketPage market={market} />,
});
