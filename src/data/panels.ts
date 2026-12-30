/**
 * "At a glance" details for the expanding photo strips (PanelStrip). Everything
 * here is derived from the same data the detail pages render, so a card's
 * preview always matches the page it links to.
 */
import type { PastPerformance } from "./company";
import type { Market } from "./markets";
import { divisions } from "./site";

/**
 * What the open card shows: a short excerpt taken from the detail page itself.
 * (Deliberately no figures, codes or certifications — the card is a preview
 * and a doorway, not a data sheet.)
 */
export type PanelDetails = {
  summary?: string | undefined;
};

const divisionTitle = (path: string) =>
  divisions.find((division) => division.path === path)?.title ?? "";

/** A market: the opening line of its own page. */
export function marketDetails(market: Market): PanelDetails {
  return { summary: market.intro[0] };
}

/** A past-performance engagement: its scope, as published. */
export function projectDetails(item: PastPerformance): PanelDetails {
  return { summary: item.scope };
}

/**
 * Projects have no page of their own, so their card opens the division that
 * led the work (or, on a division's own page, the next division involved).
 */
export function projectLink(item: PastPerformance, current?: string) {
  const lead = item.divisions.find((path) => path !== current) ?? item.divisions[0];
  return lead ? { to: lead, cta: `Explore the ${divisionTitle(lead)} division` } : {};
}
