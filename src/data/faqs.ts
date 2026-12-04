/**
 * FAQs shown on division and market pages (and mirrored into FAQPage schema).
 * Every answer restates facts published elsewhere on the site.
 */
import type { Market } from "./markets";
import { offices } from "./content";
import { EMERGENCY_PHONE, OFFICE_PHONE, type Division } from "./site";

export type Faq = { question: string; answer: string };

const licensedStates = [...new Set(offices.flatMap((office) => office.states))];

/** Lower-cases a list item's first letter for mid-sentence use, keeping acronyms and proper names. */
const inline = (item: string) =>
  /^[A-Z][a-z]+ [A-Z]/.test(item) || !/^[A-Z][a-z]/.test(item)
    ? item
    : item[0]!.toLowerCase() + item.slice(1);

/** Title Case → lower case, keeping acronyms such as "OCONUS" or "EV". */
const lowerTitle = (title: string) =>
  title
    .split(" ")
    .map((word) => (/^[A-Z]{2,}/.test(word) ? word : word.toLowerCase()))
    .join(" ");

const listSentence = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join("; ")}; and ${items.at(-1)}` : (items[0] ?? "");

export const coverageFaq: Faq = {
  question: "Where does Right Angle Solutions provide services?",
  answer: `RAS has nationwide and OCONUS deployment capability, with teams built for rapid mobilization. Our corporate headquarters is in Anaheim, California, and our regional offices are licensed to serve ${licensedStates.join(", ")}.`,
};

export const emergencyFaq: Faq = {
  question: "Does Right Angle Solutions offer 24/7 emergency service?",
  answer: `Yes. Our services are available on a planned or emergency basis, backed by a 24/7 emergency response team. Call our 24-hour emergency line at ${EMERGENCY_PHONE} or submit a service request online through our client hub.`,
};

export const startFaq: Faq = {
  question: "How do I get started with Right Angle Solutions?",
  answer: `Send us a message through our contact form, call our office at ${OFFICE_PHONE}, or request service online. For urgent needs, call our 24-hour emergency line at ${EMERGENCY_PHONE}.`,
};

export function divisionFaqs(division: Division): Faq[] {
  const titles = division.capabilities.map((capability) => lowerTitle(capability.title));
  return [
    {
      question: `What does the RAS ${division.title} division do?`,
      answer: `Our ${division.title} division—“${division.tagline}”—delivers ${listSentence(titles)}.`,
    },
    ...division.faqs,
    emergencyFaq,
    coverageFaq,
    startFaq,
  ];
}

export function marketFaqs(market: Market, divisionTitles: string[]): Faq[] {
  return [
    {
      question: `What ${market.title.toLowerCase()} services does Right Angle Solutions provide?`,
      answer: `For ${market.title.toLowerCase()} clients, RAS delivers ${listSentence(market.capabilities.map(inline))}—through our ${listSentence(divisionTitles)} divisions.`,
    },
    {
      question: `Which sectors does RAS serve in the ${market.title.toLowerCase()} market?`,
      answer: `Our ${market.title.toLowerCase()} work spans ${listSentence(market.sectors)}.`,
    },
    emergencyFaq,
    coverageFaq,
  ];
}
