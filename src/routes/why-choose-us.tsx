import { createFileRoute } from "@tanstack/react-router";

import { WhyChoosePage } from "@/components/site/WhyChoosePage";
import { webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";

const title = "Why Choose RAS | Licensed, Bonded & Insured Contractor";
const description =
  "One accountable partner—licensed, bonded, and insured, DOT, EPA & MC registered, with nationwide coverage and a safety-first culture.";

export const Route = createFileRoute("/why-choose-us")({
  head: () =>
    pageHead({
      title,
      description,
      path: "/why-choose-us",
      image: "/images/ras/why-hero.jpg",
      schema: [
        ...webPage({
          path: "/why-choose-us",
          name: title,
          description,
          type: "WebPage",
          image: "/images/ras/why-hero.jpg",
          trail: [{ name: "Why Choose Us", path: "/why-choose-us" }],
        }),
      ],
    }),
  component: WhyChoosePage,
});
