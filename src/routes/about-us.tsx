import { createFileRoute } from "@tanstack/react-router";

import { AboutPage } from "@/components/site/AboutPage";
import { webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";

const title = "About Right Angle Solutions | A Long-Term Partner";
const description =
  "More than a contractor—a long-term partner. Meet the people, values, and leadership behind Right Angle Solutions and our 20+ years of proven performance.";

export const Route = createFileRoute("/about-us")({
  head: () =>
    pageHead({
      title,
      description,
      path: "/about-us",
      image: "/images/ras/about-environment.jpg",
      schema: [
        ...webPage({
          path: "/about-us",
          name: title,
          description,
          type: "AboutPage",
          image: "/images/ras/about-environment.jpg",
          trail: [{ name: "About Us", path: "/about-us" }],
        }),
      ],
    }),
  component: AboutPage,
});
