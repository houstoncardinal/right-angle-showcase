import type { ReactNode } from "react";

import { divisions, type DivisionPath } from "@/data/site";

/**
 * The six RAS divisions as landing-page pillars: title, two-line tagline and
 * the division icon. Copy comes from the division data.
 */
export type Pillar = {
  title: string;
  lines: [string, string];
  overview: string;
  path: DivisionPath;
  icon: (props: { className?: string }) => ReactNode;
};

/**
 * Division icons come from the same artwork used everywhere else on the site
 * (`/images/divisions/<slug>-dark.svg` on light backgrounds, `-light.svg` on
 * dark): fine, square-cornered navy line art with one accent where a division
 * has its own colour (the red cross for Safety, green for Sustainables).
 * Regenerate them with scripts/division-icons.mjs.
 */
const iconFor =
  (src: string): Pillar["icon"] =>
  ({ className }) => (
    <img src={src} alt="" aria-hidden="true" width={48} height={48} className={className} />
  );

export const pillarIcons: Record<string, Pillar["icon"]> = Object.fromEntries(
  divisions.map((division) => [division.slug, iconFor(division.icon.dark)]),
);

export const pillars: Pillar[] = divisions.map((division) => ({
  title: division.title,
  lines: division.lines,
  overview: division.overview,
  path: division.path,
  icon: iconFor(division.icon.dark),
}));
