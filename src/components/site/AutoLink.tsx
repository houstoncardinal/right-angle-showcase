/**
 * Contextual internal links in body copy. When a paragraph mentions a service,
 * division or market RAS has a page for ("confined space", "stormwater",
 * "federal agencies", "contact our team"…), that mention links to the page.
 *
 * Rules, so links help rather than clutter:
 * - never a link to the page you're on;
 * - each destination is linked once per page, at its first mention;
 * - at most two links in one block of text.
 *
 * Pages render top to bottom the same way on the server and in the browser,
 * so "first mention" is the same in both and hydration matches.
 */
import { Link, useRouterState } from "@tanstack/react-router";
import { createContext, useContext, useMemo, type ReactNode } from "react";

import { serviceLinePath } from "@/data/service-lines";
import { divisionBySlug } from "@/data/site";

type Target = { to: string; hash?: string };

const line = (division: string, id: string): Target | null => {
  const found = divisionBySlug[division];
  const path = found ? serviceLinePath(found, id) : undefined;
  return path ? { to: path } : null;
};

/** Longer, more specific phrases first; each pattern is matched case-insensitively. */
const RULES: [RegExp, Target | null][] = [
  [/confined[- ]spaces?/i, line("safety", "confined-space")],
  [/fall protection/i, line("safety", "audits-fall-protection")],
  [/safety training|OSHA[- ]compliant training|HAZWOPER training/i, line("safety", "training")],
  [/design-build/i, line("specialty", "design-build")],
  [
    /welding(?: (?:&|and) fabrication)?|steel fabrication/i,
    line("specialty", "welding-fabrication"),
  ],
  [/theme parks?|live venues?|entertainment venues?/i, line("specialty", "live-venues")],
  [/master planning/i, line("strategic", "master-planning")],
  [/life[- ]cycle (?:capital )?planning|capital planning/i, line("strategic", "lifecycle-capital")],
  [/rapid mobilization/i, line("support", "rapid-mobilization")],
  [/water reuse|wastewater treatment|wastewater/i, line("sustainables", "water-wastewater-reuse")],
  [/EV charging/i, line("sustainables", "ev-energy")],
  [/remediation|hazardous waste/i, line("sustainables", "remediation")],
  [
    /emergency (?:and|&) disaster response|emergency response|disaster response/i,
    { to: "/capabilities/emergency-response" },
  ],
  [
    /operations (?:and|&) maintenance|preventive maintenance/i,
    { to: "/capabilities/operations-maintenance" },
  ],
  [
    /facility maintenance|facility support|base operations support/i,
    { to: "/capabilities/facility-support-services" },
  ],
  [/tenant improvements?|renovations?/i, { to: "/capabilities/construction-renovation" }],
  [
    /site development|utility infrastructure|civil (?:and|&) utility/i,
    { to: "/capabilities/civil-utility-infrastructure" },
  ],
  [
    /stormwater|pump (?:and|&) lift stations|lift stations?/i,
    { to: "/capabilities/stormwater-water-systems" },
  ],
  [/OCONUS|expeditionary/i, { to: "/capabilities/expeditionary-oconus-support" }],
  [
    /program (?:and|&) project management|program management|construction management/i,
    { to: "/capabilities/program-project-management" },
  ],
  [
    /SAM\.gov|CMMC Level 1|CAGE code|Unique Entity ID/i,
    { to: "/why-choose-us", hash: "credentials" },
  ],
  [
    /federal agencies|military installations|federal facilities|government agencies/i,
    { to: "/markets/federal-defense" },
  ],
  [/commercial (?:and|&) industrial/i, { to: "/markets/commercial-industrial" }],
  [/sustainability/i, { to: "/markets/sustainability" }],
  [/contact (?:us|our team)|talk to our team|ask our team|reach our team/i, { to: "/contact" }],
];

const ACTIVE = RULES.flatMap(([pattern, target]) => (target ? [{ pattern, target }] : []));
const keyOf = (target: Target) => `${target.to}#${target.hash ?? ""}`;

/** Destination → the text that claimed it first on this page. */
const Claims = createContext<Map<string, string> | null>(null);

/** Wrap the page so each destination is linked only once. Resets on navigation. */
export function AutoLinkScope({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const claims = useMemo(() => new Map<string, string>(), [pathname]);
  return <Claims.Provider value={claims}>{children}</Claims.Provider>;
}

const LINK_CLASS =
  "smart-link font-medium text-brand underline decoration-brand/30 decoration-1 underline-offset-[3px] transition-colors hover:text-brand-ink hover:decoration-brand";

/** `text` with up to `max` contextual links. */
export function AutoLink({ text, max = 2 }: { text: string; max?: number }) {
  const claims = useContext(Claims);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const here = pathname.replace(/\/+$/, "") || "/";

  // Find candidate matches (first match per rule), earliest first, no overlaps.
  const found: { start: number; end: number; target: Target }[] = [];
  for (const { pattern, target } of ACTIVE) {
    if (target.to === here && !target.hash) continue;
    const match = pattern.exec(text);
    if (!match) continue;
    const start = match.index;
    const end = start + match[0].length;
    // Whole words only (the patterns don't carry \b, so check here).
    if (/\w/.test(text[start - 1] ?? "") || /\w/.test(text[end] ?? "")) continue;
    if (found.some((item) => start < item.end && end > item.start)) continue;
    if (found.some((item) => keyOf(item.target) === keyOf(target))) continue;
    found.push({ start, end, target });
  }
  found.sort((a, b) => a.start - b.start);

  const picked = [];
  for (const item of found) {
    if (picked.length >= max) break;
    const key = keyOf(item.target);
    const owner = claims?.get(key);
    if (owner !== undefined && owner !== text) continue;
    claims?.set(key, text);
    picked.push(item);
  }
  if (!picked.length) return <>{text}</>;

  const parts: ReactNode[] = [];
  let at = 0;
  for (const item of picked) {
    parts.push(text.slice(at, item.start));
    parts.push(
      <Link
        key={item.start}
        to={item.target.to}
        {...(item.target.hash ? { hash: item.target.hash } : {})}
        className={LINK_CLASS}
      >
        {text.slice(item.start, item.end)}
      </Link>,
    );
    at = item.end;
  }
  parts.push(text.slice(at));
  return <>{parts}</>;
}
