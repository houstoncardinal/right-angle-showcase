import { createFileRoute } from "@tanstack/react-router";

import { CapabilitiesPage } from "@/components/site/CapabilitiesPage";
import { capabilityStatement, coreCapabilities } from "@/data/company";
import { itemList, webPage } from "@/lib/schema";
import { pageHead } from "@/lib/seo";

const title = "Capabilities & Capability Statement | UEI, CAGE, NAICS | RAS";
const description =
  "Core capabilities, past performance, NAICS codes, certifications, UEI and CAGE code for Right Angle Solutions—mission-critical facilities, infrastructure and operational support.";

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
      ],
    }),
  component: CapabilitiesPage,
});
