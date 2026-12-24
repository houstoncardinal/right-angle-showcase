/**
 * How well a federal notice fits the company, from its own credentials: NAICS
 * codes, the states it's licensed in and its business classifications
 * (set-aside eligibility). Shared by Gov contracts › Open bids, the bid
 * pipeline and the Command Center.
 */
import { usStates } from "@/data/us-map";
import type { Opportunity } from "@/lib/contracts-api";
import type { AdminCredential } from "@/lib/credentials/model";
import { VIZ } from "./chart-utils";

/* --------------------------------------------------------- Formatting -- */

export const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: value >= 1e9 ? 2 : 1,
  }).format(value);

export const moneyFull = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const STATE_BY_NAME = new Map(usStates.map((state) => [state.name.toLowerCase(), state.code]));
export const STATE_NAME = new Map(usStates.map((state) => [state.code, state.name]));
export const toStateCode = (value: string) => {
  const text = value.trim();
  if (/^[A-Z]{2}$/.test(text)) return text;
  return STATE_BY_NAME.get(text.toLowerCase()) ?? null;
};

export const DAY = 86_400_000;
/** Whole days until the end of a YYYY-MM-DD date (0 = today, negative = past). */
export const daysUntil = (iso: string | null) =>
  iso ? Math.floor((new Date(`${iso.slice(0, 10)}T23:59:59`).getTime() - Date.now()) / DAY) : null;

export const shortDate = (iso: string | null) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

/* ------------------------------------------------------------- Market -- */

export type Market = {
  naics: { code: string; name: string }[];
  states: string[];
  classifications: string;
};

/** The company's market, straight from its credentials. */
export function marketFrom(items: AdminCredential[]): Market {
  const live = items.filter((item) => !item.deletedAt);
  const naics = live
    .filter((item) => item.category === "naics" && /^\d{6}$/.test(item.number.trim()))
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    .map((item) => ({ code: item.number.trim(), name: item.name }));
  const states = [
    ...new Set(
      live
        .filter((item) => ["contractor_license", "government_registration"].includes(item.category))
        .map((item) => toStateCode(item.state))
        .filter((code): code is string => Boolean(code)),
    ),
  ].sort();
  const classifications = live
    .filter((item) => item.category === "business_classification")
    .map((item) => `${item.name} ${item.number}`)
    .join(" | ");
  return { naics, states, classifications };
}

/* ---------------------------------------------------------------- Fit -- */

/** SAM.gov set-aside codes and the business classification words that qualify. */
const SET_ASIDES: { codes: string[]; label: string; needs: RegExp | null }[] = [
  { codes: ["SBA", "SBP"], label: "Small business", needs: /small business|\bsb\b/i },
  { codes: ["8A", "8AN"], label: "8(a)", needs: /8\s*\(?a\)?/i },
  { codes: ["HZC", "HZS"], label: "HUBZone", needs: /hubzone/i },
  {
    codes: ["SDVOSBC", "SDVOSBS"],
    label: "Service-disabled veteran",
    needs: /service[- ]disabled/i,
  },
  { codes: ["VSA", "VSS"], label: "Veteran-owned", needs: /veteran/i },
  { codes: ["WOSB", "WOSBSS", "EDWOSB", "EDWOSBSS"], label: "Women-owned", needs: /wom[ae]n/i },
  { codes: ["ISBEE", "IEE"], label: "Indian economic enterprise", needs: /indian|native/i },
];

export type Fit = { score: number; reasons: string[]; blocked: string | null };

type FitInput = Pick<Opportunity, "naics" | "state" | "setAsideCode" | "due" | "type">;

/** How well a notice fits the company: NAICS, place, set-aside and time to respond. */
export function fitFor(opp: FitInput, market: Market): Fit {
  const reasons: string[] = [];
  let score = 30;
  const primary = market.naics[0]?.code;
  if (opp.naics && opp.naics === primary) {
    score += 30;
    reasons.push("Your primary NAICS code");
  } else if (opp.naics && market.naics.some((item) => item.code === opp.naics)) {
    score += 22;
    reasons.push(`NAICS ${opp.naics} is on your record`);
  }
  if (opp.state && market.states.includes(opp.state)) {
    score += 20;
    reasons.push(`In ${STATE_NAME.get(opp.state) ?? opp.state}, where you're licensed`);
  } else if (!opp.state) {
    score += 8;
    reasons.push("No fixed location");
  }
  let blocked: string | null = null;
  const setAside = SET_ASIDES.find(
    (entry) => opp.setAsideCode && entry.codes.includes(opp.setAsideCode),
  );
  if (setAside) {
    if (setAside.needs && setAside.needs.test(market.classifications)) {
      score += 15;
      reasons.push(`${setAside.label} set-aside you qualify for`);
    } else {
      score -= 25;
      blocked = `${setAside.label} set-aside: not on your business classifications`;
    }
  } else if (!opp.setAsideCode) {
    score += 5;
    reasons.push("Open to all businesses");
  }
  const days = daysUntil(opp.due);
  if (days !== null) {
    if (days >= 14) score += 5;
    else if (days < 4) {
      score -= 10;
      reasons.push(`Only ${Math.max(0, days)} day${days === 1 ? "" : "s"} to respond`);
    }
  }
  if (/sources sought|presolicitation|special notice/i.test(opp.type)) {
    reasons.push("Early stage: shape the requirement before the bid");
  }
  return { score: Math.max(0, Math.min(100, score)), reasons, blocked };
}

/**
 * What the company's records already answer on the bid/no-bid checklist:
 * true = met, false = not met, null = can't tell from the records.
 */
export function autoChecks(opp: FitInput, market: Market) {
  const setAside = SET_ASIDES.find(
    (entry) => opp.setAsideCode && entry.codes.includes(opp.setAsideCode),
  );
  return {
    naics: opp.naics ? market.naics.some((item) => item.code === opp.naics) : null,
    license: opp.state ? market.states.includes(opp.state) : null,
    setAside: !opp.setAsideCode
      ? true
      : setAside
        ? Boolean(setAside.needs?.test(market.classifications))
        : null,
  };
}

export const fitTone = (score: number) =>
  score >= 75 ? VIZ.good : score >= 55 ? VIZ.brand : score >= 40 ? VIZ.warning : VIZ.slate;
export const fitLabel = (score: number) =>
  score >= 75 ? "Strong fit" : score >= 55 ? "Good fit" : score >= 40 ? "Possible" : "Long shot";
