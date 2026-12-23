/**
 * Service-line landing pages: one page per service line inside each division
 * (/divisions/safety/confined-space-entry-rescue, …), built entirely from the
 * division data in ./site.ts, so a page never says more than the division
 * page already does. Edit the copy there; these pages follow.
 */
import { divisions, type Division, type DivisionCapability } from "./site";

export type ServiceLine = {
  division: Division;
  capability: DivisionCapability;
  /** URL segment, from the service line's name. */
  slug: string;
  path: string;
  /** Position in the division (1-based) and the division's total. */
  index: number;
  total: number;
};

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const serviceLines: ServiceLine[] = divisions.flatMap((division) =>
  division.capabilities.map((capability, index) => {
    const slug = slugify(capability.title);
    return {
      division,
      capability,
      slug,
      path: `${division.path}/${slug}`,
      index: index + 1,
      total: division.capabilities.length,
    };
  }),
);

export function getServiceLine(divisionSlug: string, slug: string): ServiceLine | undefined {
  return serviceLines.find((line) => line.division.slug === divisionSlug && line.slug === slug);
}

/** The service line's page, for links from the division page (by capability id). */
export function serviceLinePath(division: Division, capabilityId: string): string | undefined {
  return serviceLines.find(
    (line) => line.division.slug === division.slug && line.capability.id === capabilityId,
  )?.path;
}

export const siblingsOf = (line: ServiceLine) =>
  serviceLines.filter(
    (other) => other.division.slug === line.division.slug && other.slug !== line.slug,
  );

/** Copy without credential tokens ({{…}}), for meta tags and structured data. */
const plain = (items: readonly string[]) => items.filter((item) => !item.includes("{{"));

const clip = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:—–-]+$/, "")}…`;
};

/** "Confined Space Entry & Rescue | Safety Division | RAS" (falls back to shorter forms). */
export function serviceLineTitle(line: ServiceLine): string {
  const options = [
    `${line.capability.title} | ${line.division.title} Division | Right Angle Solutions`,
    `${line.capability.title} | ${line.division.title} Division | RAS`,
    `${line.capability.title} | Right Angle Solutions`,
    `${line.capability.title} | RAS`,
  ];
  return options.find((option) => option.length <= 60) ?? options.at(-1)!;
}

/** About 150 characters: what it is, then what's included. */
export function serviceLineDescription(line: ServiceLine): string {
  const sentences = line.capability.paragraphs
    .flatMap((paragraph) => paragraph.split(/(?<=[.!?])\s/))
    .filter((sentence) => !sentence.includes("{{"));
  let text = "";
  for (const sentence of sentences.length ? sentences : [line.division.overview]) {
    if (text.length > 110) break;
    text = text ? `${text} ${sentence}` : sentence;
  }
  return clip(text, 158);
}

/** Search phrases for the page (the admin SEO view shows them). */
export function serviceLineKeywords(line: ServiceLine): string[] {
  return [
    line.capability.title.toLowerCase(),
    ...plain(line.capability.items)
      .slice(0, 4)
      .map((item) => item.toLowerCase()),
  ];
}
