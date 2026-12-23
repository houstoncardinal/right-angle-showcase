/**
 * RAS locations: the headquarters, offices and service areas managed in
 * /admin › Locations and drawn on every interactive map on the site.
 *
 * One document holds everything (stored under the "locations" key, in the
 * Supabase `app_state` table once the database is connected). Pure helpers
 * only; the server code is in ./repo.server and ./api.
 */
import {
  CONTACT_EMAIL,
  HQ_ADDRESS,
  OFFICE_PHONE,
  formatPhone,
  mapsUrl,
  telHref,
} from "@/data/contact";
import { usStates } from "@/data/us-map";

/* --------------------------------------------------------------- Types -- */

export type OfficeKind = "headquarters" | "office";
export type LabelSide = "right" | "left" | "below" | "above";
/** A point on the site map, in its 960 × 600 drawing units. */
export type MapPoint = [number, number];
/** A real-world position as [longitude, latitude] (the order Mapbox uses). */
export type LngLat = [number, number];

export type SiteOffice = {
  /** Stable id, e.g. "dallas". */
  id: string;
  kind: OfficeKind;
  /** How the office is described: "Southern field office". */
  label: string;
  city: string;
  /** Two-letter state code. */
  state: string;
  /**
   * Street address. Only for a real, published address: a location with a
   * street gets a Directions link, one without shows just its city.
   */
  street: string;
  postalCode: string;
  /** The service area it belongs to ("" for none). */
  areaId: string;
  /** Leave blank to use the main office line and inbox. */
  phone: string;
  email: string;
  pin: MapPoint;
  /**
   * The exact position, set when the pin is placed on the Mapbox map or from
   * coordinates. Offices saved before it existed fall back to `pin`
   * converted back to longitude/latitude (accurate to about half a km).
   */
  lngLat?: LngLat | null;
  labelSide: LabelSide;
  published: boolean;
  /** Internal note, never shown on the website. */
  note: string;
};

export type ServiceArea = {
  id: string;
  /** "West Regional Office". */
  name: string;
  /** Map label: "West". */
  short: string;
  /** Two-letter state codes. */
  states: string[];
  color: string;
  /** Where the map label sits; null places it in the middle of its states. */
  labelAt: MapPoint | null;
  phone: string;
  email: string;
  published: boolean;
  note: string;
};

export type LocationChange = { at: string; by: string; summary: string };

export type LocationSet = {
  offices: SiteOffice[];
  areas: ServiceArea[];
  /** Bumped on every save. */
  version: number;
  updatedAt: string;
  updatedBy: string;
  /** "seed" until the first save writes the set to the database. */
  source: "seed" | "database";
  history: LocationChange[];
};

/** What visitors receive: published locations only, no notes or history. */
export type PublicLocations = {
  offices: SiteOffice[];
  areas: ServiceArea[];
  version: number;
  updatedAt: string;
  status: "live" | "unavailable";
};

/* ---------------------------------------------------------- Constants -- */

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 600;

export const STATE_CODES = usStates.map((state) => state.code);
export const stateName = (code: string) =>
  usStates.find((state) => state.code === code)?.name ?? code;
export const stateAnchor = (code: string): MapPoint =>
  usStates.find((state) => state.code === code)?.c ?? [MAP_WIDTH / 2, MAP_HEIGHT / 2];

/** Area colours chosen to read on the navy map and against each other. */
export const AREA_COLORS = [
  "#7aa7f7",
  "#48b5c4",
  "#a594f5",
  "#5a7fe0",
  "#b9d3f7",
  "#6fcf97",
  "#f2b366",
  "#e58fb8",
] as const;
/** States outside every area (nationwide deployment). */
export const DEPLOY_FILL = "#2a4272";

export const LABEL_SIDES: { value: LabelSide; label: string }[] = [
  { value: "right", label: "Right" },
  { value: "left", label: "Left" },
  { value: "below", label: "Below" },
  { value: "above", label: "Above" },
];

/* ---------------------------------------------------------- Projection -- */

// Albers equal-area conic for the lower 48, fitted to the generated map
// (US Census outlines via us-atlas): standard parallels 29.5°N / 45.5°N,
// centred on 96°W. Matches the published office pins to 0.1 units.
const RAD = Math.PI / 180;
const SY0 = Math.sin(29.5 * RAD);
const N = (SY0 + Math.sin(45.5 * RAD)) / 2;
const C = 1 + SY0 * (2 * N - SY0);
const R0 = Math.sqrt(C) / N;
const K = 1204.293;
const TX = 524.741;
const TY = 1073.945;

/**
 * Map position for a latitude/longitude in the lower 48 states (null outside
 * them: Alaska and Hawaii are drawn as insets, so use their state centre).
 */
export function projectLatLng(lat: number, lng: number): MapPoint | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 24 || lat > 50 || lng < -125.5 || lng > -66) return null;
  const lambda = (lng + 96) * RAD * N;
  const r = Math.sqrt(C - 2 * N * Math.sin(lat * RAD)) / N;
  const x = K * r * Math.sin(lambda) + TX;
  const y = -K * (R0 - r * Math.cos(lambda)) + TY;
  return [round1(x), round1(y)];
}

/**
 * The inverse of `projectLatLng`: the longitude/latitude under a point of the
 * lower-48 drawing (null in the Alaska and Hawaii insets or off the map).
 */
export function unprojectPoint([x, y]: MapPoint): LngLat | null {
  const a = (x - TX) / K;
  const b = R0 - (TY - y) / K;
  const r = Math.hypot(a, b);
  const sinLat = (C - (r * N) ** 2) / (2 * N);
  if (!Number.isFinite(r) || Math.abs(sinLat) > 1) return null;
  const lng = Math.atan2(a, b) / N / RAD - 96;
  const lat = Math.asin(sinLat) / RAD;
  if (lat < 24 || lat > 50 || lng < -125.5 || lng > -66) return null;
  return [round5(lng), round5(lat)];
}

/** Lower-48 view used to frame every Mapbox map. */
export const LOWER48_BOUNDS: [LngLat, LngLat] = [
  [-124.8, 24.4],
  [-66.9, 49.4],
];

/** Where Alaska and Hawaii offices sit when only their inset pin is known. */
const INSET_STATES: Record<string, LngLat> = { AK: [-149.9, 61.2], HI: [-157.86, 21.31] };

/** Best known longitude/latitude for an office. */
export function officeLngLat(office: Pick<SiteOffice, "lngLat" | "pin" | "state">): LngLat {
  if (office.lngLat) return office.lngLat;
  return (
    INSET_STATES[office.state] ??
    unprojectPoint(office.pin) ??
    unprojectPoint(stateAnchor(office.state)) ?? [-96, 38]
  );
}

/** The drawing point for a longitude/latitude (insets use the state centre). */
export function pointForLngLat([lng, lat]: LngLat, state: string): MapPoint {
  return projectLatLng(lat, lng) ?? stateAnchor(state);
}

const round5 = (value: number) => Math.round(value * 1e5) / 1e5;

/** Reads "33.8366, -117.9143" (as copied from Google Maps). */
export function parseLatLng(text: string): { lat: number; lng: number } | null {
  const match = text.trim().match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

const round1 = (value: number) => Math.round(value * 10) / 10;
export const clampPoint = ([x, y]: MapPoint): MapPoint => [
  round1(Math.min(MAP_WIDTH, Math.max(0, x))),
  round1(Math.min(MAP_HEIGHT, Math.max(0, y))),
];

/* ------------------------------------------------------------- Helpers -- */

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** The phone, tel: link and inbox a location publishes (main line by default). */
export function contactOf(location: { phone: string; email: string }) {
  const phone = location.phone.trim() ? formatPhone(location.phone) : OFFICE_PHONE;
  return {
    phone,
    tel: telHref(phone),
    email: location.email.trim() || CONTACT_EMAIL,
    custom: Boolean(location.phone.trim() || location.email.trim()),
  };
}

/** "3818 E Coronado Street, Suite 100" / "Anaheim, CA 92807", or "Dallas, TX". */
export function addressLines(office: SiteOffice): string[] {
  const city = `${office.city}, ${office.state}${office.postalCode ? ` ${office.postalCode}` : ""}`;
  return office.street.trim() ? [office.street.trim(), city] : [city];
}

/** Directions only for a location with a real street address. */
export function directionsUrl(office: SiteOffice): string | undefined {
  if (!office.street.trim()) return undefined;
  const prefix = office.kind === "headquarters" ? "Right Angle Solutions, " : "";
  return mapsUrl(`${prefix}${addressLines(office).join(", ")}`);
}

/** Where an area's map label sits: its chosen spot, or the middle of its states. */
export function areaLabelAt(area: ServiceArea): MapPoint {
  if (area.labelAt) return area.labelAt;
  if (!area.states.length) return [MAP_WIDTH / 2, MAP_HEIGHT / 2];
  const points = area.states.filter((code) => code !== "AK" && code !== "HI").map(stateAnchor);
  const list = points.length ? points : area.states.map(stateAnchor);
  const x = list.reduce((sum, [px]) => sum + px, 0) / list.length;
  const y = list.reduce((sum, [, py]) => sum + py, 0) / list.length;
  return [round1(x), round1(y)];
}

export const areaForState = (areas: ServiceArea[], code: string) =>
  areas.find((area) => area.states.includes(code));
export const officesIn = (offices: SiteOffice[], area: ServiceArea) =>
  offices.filter((office) => office.areaId === area.id);
export const headquartersOf = (offices: SiteOffice[]) =>
  offices.find((office) => office.kind === "headquarters");
export const branchOffices = (offices: SiteOffice[]) =>
  offices.filter((office) => office.kind === "office");

/** Every state in a published area, sorted. */
export const servedStates = (areas: ServiceArea[]) =>
  [...new Set(areas.flatMap((area) => area.states))].sort();

/** "A, B and C". */
export function joinAnd(items: string[]) {
  if (items.length < 2) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/**
 * The offices grouped by description, as one phrase: "Southeast field
 * offices in Gainesville, GA and Winter Haven, FL; the Southern field office
 * in Dallas, TX; and the Northwest field office in Twin Falls, ID".
 */
export function officeSummary(offices: SiteOffice[]) {
  const groups = new Map<string, SiteOffice[]>();
  for (const office of branchOffices(offices)) {
    const key = office.label.trim() || "field office";
    groups.set(key, [...(groups.get(key) ?? []), office]);
  }
  const parts = [...groups].map(([label, list]) => {
    const where = joinAnd(list.map((office) => `${office.city}, ${office.state}`));
    return list.length > 1 ? `${plural(label)} in ${where}` : `the ${label} in ${where}`;
  });
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts.slice(0, -1).join("; ")}; and ${parts.at(-1)}`;
}

/** "A; B; and C" (items that contain commas). */
export function joinSemi(items: string[]) {
  if (items.length < 2) return items[0] ?? "";
  return `${items.slice(0, -1).join("; ")}; and ${items.at(-1)}`;
}

const plural = (label: string) => (/s$/i.test(label) ? label : `${label}s`);

/**
 * Values for {{tokens}} in site copy, merged with the credential tokens.
 * {{office_summary}}, {{hq_city}}, {{office_count}}, {{area_count}},
 * {{area_names}}, {{served_state_count}}, {{served_states}}, {{office_places}}.
 */
export function locationPhrases(set: Pick<PublicLocations, "offices" | "areas">) {
  const hq = headquartersOf(set.offices);
  const branches = branchOffices(set.offices);
  const states = servedStates(set.areas);
  return {
    office_summary: officeSummary(set.offices),
    hq_city: hq ? `${hq.city}, ${stateName(hq.state)}` : "",
    office_count: branches.length ? String(branches.length) : "",
    area_count: set.areas.length ? String(set.areas.length) : "",
    area_names: joinAnd(set.areas.map((area) => area.short)),
    served_state_count: states.length ? String(states.length) : "",
    served_states: states.join(", "),
    /** "Twin Falls, Idaho; Dallas, Texas; and Winter Haven, Florida". */
    office_places: joinSemi(branches.map((office) => `${office.city}, ${stateName(office.state)}`)),
  };
}

/** Only what visitors may see: published offices and areas. */
export function toPublic(set: LocationSet): PublicLocations {
  const areas = set.areas.filter((area) => area.published);
  const areaIds = new Set(areas.map((area) => area.id));
  const offices = set.offices
    .filter((office) => office.published)
    .map((office) => ({
      ...office,
      areaId: areaIds.has(office.areaId) ? office.areaId : "",
      note: "",
    }));
  return {
    offices,
    areas: areas.map((area) => ({ ...area, note: "" })),
    version: set.version,
    updatedAt: set.updatedAt,
    status: "live",
  };
}

/* ---------------------------------------------------------- Validation -- */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Problems that stop an office from saving (empty when it's fine). */
export function officeProblems(office: SiteOffice, all: SiteOffice[]): Record<string, string> {
  const problems: Record<string, string> = {};
  if (!office.city.trim()) problems["city"] = "Add the city.";
  if (!STATE_CODES.includes(office.state)) problems["state"] = "Pick the state.";
  if (!office.label.trim())
    problems["label"] = "Describe the location, e.g. “Southern field office”.";
  if (office.email.trim() && !EMAIL.test(office.email.trim()))
    problems["email"] = "That email address doesn’t look right.";
  if (office.phone.trim() && office.phone.replace(/\D/g, "").replace(/^1/, "").length !== 10)
    problems["phone"] = "Use a 10-digit US phone number.";
  if (office.postalCode.trim() && !/^\d{5}(-\d{4})?$/.test(office.postalCode.trim()))
    problems["postalCode"] = "Use a 5-digit ZIP code.";
  if (office.kind === "headquarters") {
    const other = all.find((item) => item.kind === "headquarters" && item.id !== office.id);
    if (other)
      problems["kind"] =
        `${other.city}, ${other.state} is the headquarters. Edit that location to move it.`;
  }
  return problems;
}

export function areaProblems(area: ServiceArea, all: ServiceArea[]): Record<string, string> {
  const problems: Record<string, string> = {};
  if (!area.name.trim()) problems["name"] = "Name the service area.";
  if (!area.short.trim()) problems["short"] = "Add the short map label.";
  if (!area.states.length) problems["states"] = "Pick at least one state.";
  const taken = area.states
    .map((code) => ({
      code,
      owner: all.find((item) => item.id !== area.id && item.states.includes(code)),
    }))
    .filter((entry) => entry.owner);
  if (taken.length)
    problems["states"] =
      `${joinAnd(taken.map((entry) => `${stateName(entry.code)} (${entry.owner!.short})`))} ${taken.length > 1 ? "are" : "is"} already in another area. Remove ${taken.length > 1 ? "them" : "it"} there first.`;
  if (area.email.trim() && !EMAIL.test(area.email.trim()))
    problems["email"] = "That email address doesn’t look right.";
  if (area.phone.trim() && area.phone.replace(/\D/g, "").replace(/^1/, "").length !== 10)
    problems["phone"] = "Use a 10-digit US phone number.";
  return problems;
}

/** A unique id from a name, e.g. "dallas", "dallas-2". */
export function uniqueId(base: string, taken: string[]) {
  const root = slugify(base) || "location";
  let id = root;
  for (let n = 2; taken.includes(id); n++) id = `${root}-${n}`;
  return id;
}

export const blankOffice = (): SiteOffice => ({
  id: "",
  kind: "office",
  label: "",
  city: "",
  state: "",
  street: "",
  postalCode: "",
  areaId: "",
  phone: "",
  email: "",
  pin: [MAP_WIDTH / 2, MAP_HEIGHT / 2],
  lngLat: null,
  labelSide: "right",
  published: true,
  note: "",
});

export const blankArea = (taken: string[]): ServiceArea => ({
  id: "",
  name: "",
  short: "",
  states: [],
  color: AREA_COLORS.find((color) => !taken.includes(color)) ?? AREA_COLORS[0],
  labelAt: null,
  phone: "",
  email: "",
  published: true,
  note: "",
});

/* ---------------------------------------------------------------- Seed -- */

/**
 * The locations published before /admin › Locations existed, per the client:
 * the Anaheim corporate office; Southeast field offices in Gainesville, GA
 * and Winter Haven, FL; the Southern field office in Dallas, TX; the
 * Northwest field office in Twin Falls, ID; and the five regional teams.
 * The first save in /admin writes this set to the database.
 */
export const SEED_LOCATIONS: LocationSet = {
  offices: [
    {
      id: "anaheim",
      kind: "headquarters",
      label: "Corporate headquarters",
      city: HQ_ADDRESS.city,
      state: HQ_ADDRESS.region,
      street: `${HQ_ADDRESS.street}${HQ_ADDRESS.suite ? `, ${HQ_ADDRESS.suite}` : ""}`,
      postalCode: HQ_ADDRESS.postal,
      areaId: "west",
      phone: "",
      email: "",
      pin: [148.3, 355.4],
      labelSide: "below",
      published: true,
      note: "",
    },
    seedOffice(
      "twin-falls",
      "Northwest field office",
      "Twin Falls",
      "ID",
      "west",
      [242.5, 186.4],
      "right",
    ),
    seedOffice(
      "dallas",
      "Southern field office",
      "Dallas",
      "TX",
      "southwest",
      [510.8, 421.3],
      "right",
    ),
    seedOffice(
      "gainesville",
      "Southeast field office",
      "Gainesville",
      "GA",
      "southeast",
      [733.9, 375.8],
      "left",
    ),
    seedOffice(
      "winter-haven",
      "Southeast field office",
      "Winter Haven",
      "FL",
      "southeast",
      [789.4, 501.6],
      "left",
    ),
  ],
  areas: [
    seedArea(
      "west",
      "West Regional Office",
      "West",
      ["WA", "OR", "CA", "NV", "UT", "ID", "MT"],
      "#7aa7f7",
      [196, 262],
    ),
    seedArea(
      "southwest",
      "Southwest Regional Office",
      "Southwest",
      ["NM", "TX"],
      "#48b5c4",
      [430, 482],
    ),
    seedArea("midwest", "Midwest Regional Office", "Midwest", ["NE"], "#a594f5", [462, 192]),
    seedArea(
      "southeast",
      "Southeast Regional Office",
      "Southeast",
      ["GA", "FL", "SC", "TN", "KY", "VA", "AR", "LA"],
      "#5a7fe0",
      [688, 316],
    ),
    seedArea(
      "northeast",
      "Northeast Regional Office",
      "Northeast",
      ["MD", "PA"],
      "#b9d3f7",
      [800, 184],
    ),
  ],
  version: 0,
  updatedAt: "2026-12-23T00:00:00.000Z",
  updatedBy: "Website launch data",
  source: "seed",
  history: [],
};

function seedOffice(
  id: string,
  label: string,
  city: string,
  state: string,
  areaId: string,
  pin: MapPoint,
  labelSide: LabelSide,
): SiteOffice {
  return { ...blankOffice(), id, label, city, state, areaId, pin, labelSide };
}

function seedArea(
  id: string,
  name: string,
  short: string,
  states: string[],
  color: string,
  labelAt: MapPoint,
): ServiceArea {
  return { ...blankArea([]), id, name, short, states, color, labelAt };
}

export const SEED_PUBLIC: PublicLocations = toPublic(SEED_LOCATIONS);
