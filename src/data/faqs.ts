/**
 * FAQs shown on division and market pages (and mirrored into FAQPage schema).
 * Every answer restates facts published elsewhere on the site.
 */
import type { Market } from "./markets";
import { companyInfo, coreCapabilities, specialEquipment } from "./company";
import { EMERGENCY_PHONE, OFFICE_PHONE, divisions, type Division } from "./site";
import { serviceLineContent } from "./service-line-content";
import type { ServiceLine } from "./service-lines";

/**
 * An answer may use {{tokens}} for credential details (UEI, licenses, NAICS…)
 * and locations ({{hq_city}}, {{office_summary}}…). They are filled from the
 * live records in /admin › Credentials and /admin › Locations wherever the
 * FAQ is shown or put in structured data (see fillText in
 * src/lib/credentials/model.ts); {{!token}} hides the answer if it's missing.
 */
export type Faq = { question: string; answer: string };

/** Lower-cases a list item's first letter for mid-sentence use, keeping acronyms and proper names. */
const inline = (item: string) =>
  /^[A-Z][a-z]+ [A-Z]/.test(item) || !/^[A-Z][a-z]/.test(item)
    ? item
    : item[0]!.toLowerCase() + item.slice(1);

/** Title Case → lower case, keeping acronyms such as "OCONUS" or "EV". */
export const lowerTitle = (title: string) =>
  title
    .split(" ")
    .map((word) => (/^[A-Z]{2,}/.test(word) ? word : word.toLowerCase()))
    .join(" ");

const listSentence = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join("; ")}; and ${items.at(-1)}` : (items[0] ?? "");

export const coverageFaq: Faq = {
  question: "Where does Right Angle Solutions provide services?",
  answer:
    "RAS has nationwide and OCONUS deployment capability, with teams built for rapid mobilization. Our corporate headquarters is in {{hq_city}}, with {{office_summary}}, and regional teams serving {{served_states}}—with crews that deploy anywhere in the country.",
};

/** Bonding capacity, live from /admin › Credentials (dropped if the record is hidden). */
export const bondingFaq: Faq = {
  question: "What is Right Angle Solutions’ bonding capacity?",
  answer: `RAS carries bonding capacity of {{!bonding}}, as listed on its SBA Small Business Search profile. Contracting officers, prime contractors and owners can request surety details from our contracting point of contact at ${companyInfo.pointOfContact.email} or ${companyInfo.pointOfContact.phone}.`,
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
    ...(market.slug === "federal-defense" || market.slug === "infrastructure" ? [bondingFaq] : []),
    emergencyFaq,
    coverageFaq,
  ];
}

/**
 * Questions buyers ask when deciding whether to shortlist RAS (Why Choose Us).
 * Credential details come from the live records ({{tokens}}).
 */
export const whyFaqs: Faq[] = [
  {
    question: "Is Right Angle Solutions licensed, bonded and insured?",
    answer:
      "Yes, RAS is {{!coverage}}. Its bonding capacity is {{bonding}}. RAS holds contractor licenses or registrations in {{license_states}}, including {{cslb}}. Other registrations include {{regulatory_ids}}. Every license and registration is listed under Credentials & Compliance on this page.",
  },
  {
    question: "How is RAS different from a general contractor?",
    answer:
      "A general contractor mostly manages subcontractors. RAS self-performs across trades—facility maintenance, construction and renovation, civil and utility work, welding and fabrication, water systems and safety services—and coordinates them as one team. One partner owns scope, schedule, safety and quality, so nothing falls between contracts.",
  },
  {
    question: "Is RAS a certified minority-owned business?",
    answer:
      "Yes, RAS is an {{!mbe_name}}. Federal registrations and compliance include {{federal}}.",
  },
  {
    question: "Can RAS work inside an active facility without stopping operations?",
    answer:
      "Yes—it’s most of what we do. RAS crews routinely work inside active manufacturing plants, distribution centers, utility systems, theme parks and government installations, phasing each task around production, guests and mission schedules so the operation keeps running.",
  },
  {
    question: "How quickly can RAS mobilize?",
    answer: `Our 24/7/365 emergency line (${EMERGENCY_PHONE}) is answered around the clock. Crews, equipment and resources mobilize on compressed timelines from our corporate office in {{hq_city}}, and field offices in {{office_places}}.`,
  },
  {
    question: "What safety credentials do RAS crews hold?",
    answer:
      "Crew training and credentials include {{!training}}. Memberships include {{memberships}}.",
  },
  {
    question: "Does RAS support projects outside the United States?",
    answer:
      "Yes. RAS has OCONUS deployment capability for remote, contingency and expeditionary missions outside the continental United States, planned, staffed and executed with the same discipline as work at home.",
  },
  startFaq,
];

const serviceCount = divisions.reduce(
  (total, division) =>
    total + division.capabilities.reduce((sum, capability) => sum + capability.items.length, 0),
  0,
);

/**
 * Questions buyers and contracting officers ask on the capabilities overview.
 * Every fact comes from the capability statement, NAICS list and catalog.
 */
export const capabilitiesFaqs: Faq[] = [
  {
    question: "What services does Right Angle Solutions provide?",
    answer: `RAS provides ${listSentence(coreCapabilities.map((capability) => lowerTitle(capability.title)))}—${serviceCount} services in all across six divisions, for federal, military, utility, industrial and commercial clients. That includes facility maintenance and MRO, base operations support, range maintenance and range operations, construction services and EPC, infrastructure maintenance and infrastructure support, and industrial services for commercial facilities, industrial facilities, critical infrastructure and mission-critical facilities.`,
  },
  {
    question: "Does RAS self-perform its work?",
    answer:
      "Yes. RAS combines self-performed crews with broad technical expertise and disciplined project execution, so one accountable team assesses the problem, mobilizes and does the work—in active facilities where operations must continue.",
  },
  {
    question: "What are Right Angle Solutions' UEI, CAGE code and NAICS codes?",
    answer:
      "UEI {{uei}}. CAGE code {{cage}}. Federal registrations and compliance include {{federal}}. NAICS codes: {{naics_list}}.",
  },
  {
    question: "Can RAS support federal and military contracts?",
    answer: `Yes. RAS supports federal agencies and military installations, with nationwide and OCONUS deployment capability. Federal registrations and compliance include {{federal}}. RAS is an {{mbe_name}}. Contracting officers can reach our government contracting point of contact at ${OFFICE_PHONE}.`,
  },
  {
    question: "What equipment does RAS own and operate?",
    answer: `${specialEquipment.summary} It includes ${listSentence(specialEquipment.items.map((item) => item.toLowerCase()))}, which enable ${specialEquipment.outcome}.`,
  },
  bondingFaq,
  emergencyFaq,
  coverageFaq,
  startFaq,
];

/** Questions people ask before they get in touch (Contact page). */
export const contactFaqs: Faq[] = [
  {
    question: "What is the fastest way to reach Right Angle Solutions?",
    answer: `For anything urgent—a failure, spill, flood or safety issue—call the 24/7 emergency line at ${EMERGENCY_PHONE}; it is answered every hour of every day. For planned work, request service online or call our office at ${OFFICE_PHONE}.`,
  },
  {
    question: "What should I include in a service request?",
    answer:
      "The site address, what you need done, how soon, and any access, safety or permit requirements we should know about. Photos help. The right division reviews it and follows up, usually within one business day.",
  },
  coverageFaq,
  {
    question: "Who do contracting officers and primes contact?",
    answer: `Our government contracting point of contact at ${companyInfo.pointOfContact.email} or ${companyInfo.pointOfContact.phone}. Our UEI is {{uei}} and our CAGE code is {{cage}}.`,
  },
  bondingFaq,
];

/**
 * Service-line pages (/divisions/…/…): built only from the service line's own
 * copy and its division's, plus the site-wide coverage, emergency and
 * getting-started answers.
 */
export function serviceLineFaqs(line: ServiceLine): Faq[] {
  const { capability, division } = line;
  const name = lowerTitle(capability.title);
  const included = capability.items.filter((item) => !item.includes("{{")).map(inline);
  const siblings = division.capabilities
    .filter((item) => item.id !== capability.id)
    .map((item) => lowerTitle(item.title));
  return [
    ...(serviceLineContent(division.slug, capability.id)?.faqs ?? []),
    {
      question: `What does RAS’s ${name} service include?`,
      answer: `${capability.paragraphs[0] ?? ""}${
        included.length ? ` The scope includes ${listSentence(included)}.` : ""
      }`.trim(),
    },
    {
      question: `Which RAS division delivers ${name}?`,
      answer: `${capability.title} is part of the RAS ${division.title} division (“${division.tagline}”), alongside ${listSentence(siblings)}. ${division.overview}`,
    },
    coverageFaq,
    emergencyFaq,
    startFaq,
  ];
}
