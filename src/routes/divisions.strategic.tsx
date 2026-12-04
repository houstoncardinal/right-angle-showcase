import { createFileRoute } from "@tanstack/react-router";

import { DivisionPage } from "@/components/site/DivisionPage";
import { divisionFaqs } from "@/data/faqs";
import { getDivision } from "@/data/site";
import { divisionService, faqPage, webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";

const division = getDivision("strategic");
const description = division.metaDescription ?? division.heroText;

export const Route = createFileRoute("/divisions/strategic")({
  head: () =>
    pageHead({
      title: division.metaTitle,
      description,
      path: division.path,
      image: division.images.hero,
      imageAlt: `${division.title} — ${division.tagline}`,
      schema: [
        ...webPage({
          path: division.path,
          name: division.metaTitle,
          description,
          image: division.images.hero,
          about: `${division.path}#service`,
          trail: [
            { name: "Divisions", path: "/divisions" },
            { name: division.title, path: division.path },
          ],
        }),
        divisionService(division),
        faqPage(division.path, divisionFaqs(division)),
      ],
    }),
  component: () => <DivisionPage division={division} />,
});
