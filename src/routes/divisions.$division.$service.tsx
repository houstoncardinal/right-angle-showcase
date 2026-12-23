import { createFileRoute, notFound } from "@tanstack/react-router";

import { ServiceLinePage } from "@/components/site/ServiceLinePage";
import { serviceLineFaqs } from "@/data/faqs";
import { serviceLineMedia } from "@/data/service-line-media";
import { getServiceLine, serviceLineDescription, serviceLineTitle } from "@/data/service-lines";
import { faqPage, serviceLineService, webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";

/** One service line inside a division, e.g. /divisions/safety/confined-space-entry-rescue. */
export const Route = createFileRoute("/divisions/$division/$service")({
  loader: ({ params }) => {
    const line = getServiceLine(params.division, params.service);
    if (!line) throw notFound();
    return { division: line.division.slug, service: line.slug };
  },
  head: ({ loaderData }) => {
    const line = loaderData ? getServiceLine(loaderData.division, loaderData.service) : undefined;
    if (!line) return {};
    const title = serviceLineTitle(line);
    const description = serviceLineDescription(line);
    const image =
      serviceLineMedia(line.division.slug, line.capability.id)?.hero ?? line.capability.image;
    return pageHead({
      title,
      description,
      path: line.path,
      image,
      imageAlt: `${line.capability.title} — Right Angle Solutions ${line.division.title} division`,
      card: {
        src: image,
        alt: `${line.capability.title} by Right Angle Solutions`,
      },
      schema: [
        ...webPage({
          path: line.path,
          name: title,
          description,
          image,
          about: `${line.path}#service`,
          trail: [
            { name: "Divisions", path: "/divisions" },
            { name: line.division.title, path: line.division.path },
            { name: line.capability.title, path: line.path },
          ],
        }),
        serviceLineService(line),
        faqPage(line.path, serviceLineFaqs(line)),
      ],
    });
  },
  component: ServiceLineRoute,
});

function ServiceLineRoute() {
  const { division, service } = Route.useLoaderData();
  const line = getServiceLine(division, service)!;
  return <ServiceLinePage line={line} />;
}
