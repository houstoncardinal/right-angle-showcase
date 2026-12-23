import { createFileRoute } from "@tanstack/react-router";

import { CapabilitiesPage } from "@/components/site/CapabilitiesPage";
import { capabilityStatement, coreCapabilities } from "@/data/company";
import { capabilitiesFaqs } from "@/data/faqs";
import { faqPage, itemList, webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";

const title = "Services & Capability Statement | UEI, CAGE, NAICS | RAS";
const description =
  "Facility maintenance and support, construction, civil infrastructure, water and wastewater systems, emergency response and O&M—plus UEI, CAGE and NAICS.";

export const Route = createFileRoute("/capabilities/")({
  head: () =>
    pageHead({
      title,
      description,
      path: "/capabilities",
      image: "/images/hero-site-lead.jpg",
      schema: [
        ...webPage({
          path: "/capabilities",
          name: title,
          description,
          type: "CollectionPage",
          trail: [{ name: "Capabilities", path: "/capabilities" }],
        }),
        itemList(
          "/capabilities",
          `Right Angle Solutions core capabilities — ${capabilityStatement.headline}`,
          coreCapabilities.map((capability) => ({
            name: capability.title,
            path: capability.path,
            description: capability.summary,
          })),
        ),
        faqPage("/capabilities", capabilitiesFaqs),
      ],
    }),
  component: CapabilitiesPage,
});
