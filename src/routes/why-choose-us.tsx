import { createFileRoute } from "@tanstack/react-router";

import { WhyChoosePage } from "@/components/site/WhyChoosePage";
import { why } from "@/data/content";
import { whyFaqs } from "@/data/faqs";
import { faqPage, webPage } from "@/lib/schema";
import { credentialSnapshot } from "@/lib/credentials/snapshot";
import { pageHead } from "@/lib/seo";

/**
 * Title and description name only credentials that are live in
 * /admin › Credentials (coverage, MBE certification, SAM registration).
 */
function headText() {
  const live = credentialSnapshot().phrases;
  const coverage = live["coverage"] ? "Licensed, Bonded & Insured" : "";
  const mbe = live["mbe"] ? "MBE" : "";
  const title = `Why Choose RAS | ${[coverage, mbe, "Contractor"].filter(Boolean).join(" ")}`;
  const points = [
    "self-performing crews",
    "24/7/365 response",
    live["mbe"] ? "NMSDC-certified MBE" : "",
    live["sam_active"] ? "active SAM" : "",
    "nationwide & OCONUS reach",
  ].filter(Boolean);
  const list = `${points.slice(0, -1).join(", ")}, and ${points.at(-1)}`;
  return {
    title,
    description: `One accountable partner for high-consequence work: ${list}.`,
  };
}

export const Route = createFileRoute("/why-choose-us")({
  head: () => {
    const { title, description } = headText();
    return pageHead({
      title,
      description,
      path: "/why-choose-us",
      image: why.images.hero,
      schema: [
        ...webPage({
          path: "/why-choose-us",
          name: title,
          description,
          type: "WebPage",
          image: why.images.hero,
          trail: [{ name: "Why Choose Us", path: "/why-choose-us" }],
        }),
        faqPage("/why-choose-us", whyFaqs),
      ],
    });
  },
  component: WhyChoosePage,
});
