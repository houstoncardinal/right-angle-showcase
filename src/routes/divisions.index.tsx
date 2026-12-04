import { createFileRoute } from "@tanstack/react-router";

import { DivisionsPage } from "@/components/site/DivisionsPage";
import { webPage, itemList } from "@/lib/schema";
import { pageHead } from "@/lib/seo";
import { divisions } from "@/data/site";

const title = "Six Divisions, One Accountable Partner | RAS";
const description =
  "Safety, Services, Specialty, Strategic, Support, and Sustainables—six specialized divisions delivering integrated solutions through one accountable partner.";

export const Route = createFileRoute("/divisions/")({
  head: () =>
    pageHead({
      title,
      description,
      path: "/divisions",
      image: "/images/ras/safety-environmental-team.jpg",
      schema: [
        ...webPage({
          path: "/divisions",
          name: title,
          description,
          type: "CollectionPage",
          image: "/images/ras/safety-environmental-team.jpg",
          trail: [{ name: "Divisions", path: "/divisions" }],
        }),
        itemList(
          "/divisions",
          "Divisions",
          divisions.map((d) => ({ name: d.title, path: d.path, description: d.overview })),
        ),
      ],
    }),
  component: DivisionsPage,
});
