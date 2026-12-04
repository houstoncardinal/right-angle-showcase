import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/components/site/HomePage";
import { webPage, itemList } from "@/lib/schema";
import { pageHead } from "@/lib/seo";
import { divisions } from "@/data/site";

const title = "Construction, Technical & Workforce Solutions | RAS";
const description =
  "Right Angle Solutions delivers integrated construction, technical services, and workforce solutions nationwide. Built for what’s next. 24/7: (855) 218-0440.";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      title,
      description,
      path: "/",
      image: "/images/hero-site-lead.jpg",
      schema: [
        ...webPage({
          path: "/",
          name: title,
          description,
          type: "WebPage",
          image: "/images/hero-site-lead.jpg",
        }),
        itemList(
          "/",
          "Right Angle Solutions divisions",
          divisions.map((d) => ({ name: d.title, path: d.path, description: d.overview })),
        ),
      ],
    }),
  component: HomePage,
});
