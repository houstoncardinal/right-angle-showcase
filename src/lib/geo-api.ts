/**
 * Address and place lookups for /admin › Locations.
 *
 *   locateOffice   street / city / state / ZIP → map coordinates
 *   describePoint  map coordinates → city, state and ZIP
 *
 * Each lookup tries, in order:
 *   1. Mapbox (when a token is set: VITE_MAPBOX_TOKEN or MAPBOX_TOKEN), the most precise
 *   2. US Census Bureau geocoder (free, no key): exact street addresses and
 *      the city/state at a point
 *   3. OpenStreetMap Nominatim (free, no key): city centres, ZIP codes and
 *      anything the Census can't match
 *
 * Results are cached in memory and lookups are throttled, since the portal
 * has no sign-in yet and these services ask for light use.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type GeoPrecision = "address" | "street" | "zip" | "city" | "state";
export type GeoMatch = {
  lngLat: [number, number];
  /** What the service matched, e.g. "1600 Main St, Dallas, TX 75201". */
  label: string;
  precision: GeoPrecision;
  source: "Mapbox" | "US Census" | "OpenStreetMap";
};
/** A provider's answer, with what it matched so it can be checked. */
type Candidate = GeoMatch & { state: string; place: string };
export type PlaceInfo = { city: string; state: string; zip: string; source: string };

const AGENT = "Mozilla/5.0 (compatible; SiteAdmin-Locations/1.0)";
const TIMEOUT = 8000;
const round = (value: number) => Math.round(value * 1e5) / 1e5;

/* ------------------------------------------------- cache and throttle -- */

const cache = new Map<string, { at: number; value: unknown }>();
const DAY = 86_400_000;
function cached<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit || Date.now() - hit.at > DAY) return undefined;
  return hit.value as T;
}
function remember<T>(key: string, value: T) {
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), value });
  return value;
}

let windowStart = 0;
let windowCount = 0;
function throttle() {
  const now = Date.now();
  if (now - windowStart > 60_000) {
    windowStart = now;
    windowCount = 0;
  }
  if (++windowCount > 40) throw new Error("Too many lookups at once. Wait a minute and try again.");
}

async function getJson<T>(url: URL): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: { "user-agent": AGENT, accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

const mapboxToken = () => {
  const token = (process.env["MAPBOX_TOKEN"] ?? process.env["VITE_MAPBOX_TOKEN"] ?? "").trim();
  return token.startsWith("pk.") || token.startsWith("sk.") ? token : "";
};

/** Inside the 50 states (with Alaska's Aleutians and Hawaii), roughly. */
const inUS = ([lng, lat]: [number, number]) =>
  lat > 18 && lat < 72 && ((lng > -180 && lng < -64) || lng > 172);

/* ---------------------------------------------------------- forward -- */

type Query = { street: string; city: string; state: string; zip: string };

async function viaMapbox(q: Query, token: string): Promise<Candidate | null> {
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  if (q.street) url.searchParams.set("address_line1", q.street);
  if (q.city) url.searchParams.set("place", q.city);
  if (q.state) url.searchParams.set("region", q.state);
  if (q.zip) url.searchParams.set("postcode", q.zip);
  url.searchParams.set("country", "us");
  url.searchParams.set("limit", "1");
  url.searchParams.set(
    "types",
    q.street ? "address,street,postcode,place" : q.city ? "place,locality" : "postcode,region",
  );
  url.searchParams.set("access_token", token);
  const data = await getJson<{
    features?: {
      geometry?: { coordinates?: number[] };
      properties?: {
        full_address?: string;
        name?: string;
        feature_type?: string;
        match_code?: { street?: string; address_number?: string; confidence?: string };
        context?: {
          region?: { region_code?: string };
          place?: { name?: string };
          locality?: { name?: string };
        };
      };
    }[];
  }>(url);
  const hit = data?.features?.[0];
  const [lng, lat] = hit?.geometry?.coordinates ?? [];
  if (lng === undefined || lat === undefined) return null;
  const rawType = hit?.properties?.feature_type ?? "";
  const match = hit?.properties?.match_code;
  // Only a matched house number on a matched street counts as the exact building.
  const type =
    rawType === "address" && (!match || (match.street === "matched" && match.confidence !== "low"))
      ? "address"
      : rawType === "address" || rawType === "street"
        ? "street"
        : rawType;
  const context = hit?.properties?.context;
  return {
    state: (context?.region?.region_code ?? "").toUpperCase(),
    place:
      type === "place" || type === "locality"
        ? (hit?.properties?.name ?? "")
        : (context?.place?.name ?? context?.locality?.name ?? ""),
    lngLat: [round(lng), round(lat)],
    label: hit?.properties?.full_address ?? hit?.properties?.name ?? "",
    precision:
      type === "address"
        ? "address"
        : type === "street"
          ? "street"
          : type === "postcode"
            ? "zip"
            : type === "region"
              ? "state"
              : "city",
    source: "Mapbox",
  };
}

async function viaCensus(q: Query): Promise<Candidate | null> {
  if (!q.street) return null;
  const url = new URL("https://geocoding.geo.census.gov/geocoder/locations/onelineaddress");
  url.searchParams.set("address", [q.street, q.city, `${q.state} ${q.zip}`.trim()].join(", "));
  url.searchParams.set("benchmark", "Public_AR_Current");
  url.searchParams.set("format", "json");
  const data = await getJson<{
    result?: {
      addressMatches?: {
        matchedAddress?: string;
        coordinates?: { x?: number; y?: number };
        addressComponents?: { state?: string; city?: string };
      }[];
    };
  }>(url);
  const hit = data?.result?.addressMatches?.[0];
  const x = hit?.coordinates?.x;
  const y = hit?.coordinates?.y;
  if (x === undefined || y === undefined) return null;
  return {
    state: (hit?.addressComponents?.state ?? "").toUpperCase(),
    place: hit?.addressComponents?.city ?? "",
    lngLat: [round(x), round(y)],
    label: hit?.matchedAddress ?? "",
    precision: "address",
    source: "US Census",
  };
}

async function viaNominatim(q: Query): Promise<Candidate | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  if (q.street) url.searchParams.set("street", q.street);
  if (q.city) url.searchParams.set("city", q.city);
  if (q.state) url.searchParams.set("state", q.state);
  if (q.zip) url.searchParams.set("postalcode", q.zip);
  url.searchParams.set("countrycodes", "us");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("addressdetails", "1");
  const data = await getJson<
    {
      lat?: string;
      lon?: string;
      display_name?: string;
      addresstype?: string;
      name?: string;
      address?: Record<string, string>;
    }[]
  >(url);
  const hit = data?.[0];
  if (!hit?.lat || !hit.lon) return null;
  const type = hit.addresstype ?? "";
  const address = hit.address ?? {};
  const iso = address["ISO3166-2-lvl4"] ?? "";
  return {
    state: iso.startsWith("US-") ? iso.slice(3) : "",
    place:
      address["city"] ??
      address["town"] ??
      address["village"] ??
      address["hamlet"] ??
      hit.name ??
      "",
    lngLat: [round(Number(hit.lon)), round(Number(hit.lat))],
    label: (hit.display_name ?? "").replace(/, United States$/, ""),
    precision:
      ["house", "building", "amenity", "office", "place"].includes(type) && /\d/.test(q.street)
        ? "address"
        : type === "road"
          ? "street"
          : type === "postcode"
            ? "zip"
            : type === "state"
              ? "state"
              : "city",
    source: "OpenStreetMap",
  };
}

const publicMatch = ({ state: _state, place: _place, ...match }: Candidate): GeoMatch => match;

const simplify = (name: string) =>
  name
    .toLowerCase()
    .replace(/\bsaint\b/g, "st")
    .replace(/\bfort\b/g, "ft")
    .replace(/\bmount\b/g, "mt")
    .replace(/[^a-z]/g, "");

/** Edit distance, for forgiving small typos in a city name. */
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length]!;
}

function sameCity(found: string, typed: string) {
  const a = simplify(found);
  const b = simplify(typed);
  if (!a || !b) return true;
  return (
    a === b ||
    a.startsWith(b) ||
    b.startsWith(a) ||
    distance(a, b) <= Math.max(1, Math.floor(b.length / 5))
  );
}

const locateInput = z.object({
  street: z.string().trim().max(160).default(""),
  city: z.string().trim().max(80).default(""),
  state: z
    .string()
    .trim()
    .max(40)
    .default("")
    .transform((value) => value.toUpperCase()),
  zip: z.string().trim().max(10).default(""),
});

/** Finds where an office is: the exact building with a street address, else the city centre. */
export const locateOffice = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => locateInput.parse(input))
  .handler(async ({ data }): Promise<GeoMatch | null> => {
    if (!data.city && !data.zip && !data.street) return null;
    const key = `f:${JSON.stringify(data).toLowerCase()}`;
    const hit = cached<GeoMatch | null>(key);
    if (hit !== undefined) return hit;
    throttle();

    const token = mapboxToken();
    const cityOnly = { ...data, street: "" };
    // With a street, every service gets a chance at the exact building before
    // falling back to the city centre.
    const exact: (() => Promise<Candidate | null>)[] = data.street
      ? [
          ...(token ? [() => viaMapbox(data, token)] : []),
          () => viaCensus(data),
          () => viaNominatim(data),
        ]
      : [];
    const area: (() => Promise<Candidate | null>)[] =
      data.city || data.zip
        ? [...(token ? [() => viaMapbox(cityOnly, token)] : []), () => viaNominatim(cityOnly)]
        : [];
    const fits = (match: Candidate | null, needAddress: boolean): match is Candidate =>
      Boolean(
        match &&
        inUS(match.lngLat) &&
        (!needAddress || match.precision === "address") &&
        // Never a different state than the one chosen.
        (!data.state || !match.state || match.state === data.state) &&
        // A city-level answer must be the city that was typed (typos allowed).
        (needAddress ||
          !data.city ||
          match.precision !== "city" ||
          sameCity(match.place, data.city)),
      );
    for (const attempt of exact) {
      const match = await attempt();
      if (fits(match, true)) return remember(key, publicMatch(match));
    }
    for (const attempt of area) {
      const match = await attempt();
      if (fits(match, false)) return remember(key, publicMatch(match));
    }
    return remember(key, null);
  });

/* ---------------------------------------------------------- reverse -- */

const STATE_CODES: Record<string, string> = {
  alabama: "AL",
  alaska: "AK",
  arizona: "AZ",
  arkansas: "AR",
  california: "CA",
  colorado: "CO",
  connecticut: "CT",
  delaware: "DE",
  "district of columbia": "DC",
  florida: "FL",
  georgia: "GA",
  hawaii: "HI",
  idaho: "ID",
  illinois: "IL",
  indiana: "IN",
  iowa: "IA",
  kansas: "KS",
  kentucky: "KY",
  louisiana: "LA",
  maine: "ME",
  maryland: "MD",
  massachusetts: "MA",
  michigan: "MI",
  minnesota: "MN",
  mississippi: "MS",
  missouri: "MO",
  montana: "MT",
  nebraska: "NE",
  nevada: "NV",
  "new hampshire": "NH",
  "new jersey": "NJ",
  "new mexico": "NM",
  "new york": "NY",
  "north carolina": "NC",
  "north dakota": "ND",
  ohio: "OH",
  oklahoma: "OK",
  oregon: "OR",
  pennsylvania: "PA",
  "rhode island": "RI",
  "south carolina": "SC",
  "south dakota": "SD",
  tennessee: "TN",
  texas: "TX",
  utah: "UT",
  vermont: "VT",
  virginia: "VA",
  washington: "WA",
  "west virginia": "WV",
  wisconsin: "WI",
  wyoming: "WY",
};

type CensusGeo = { BASENAME?: string; NAME?: string; STUSAB?: string; ZCTA5?: string };

async function reverseCensus([lng, lat]: [number, number]): Promise<PlaceInfo | null> {
  const url = new URL("https://geocoding.geo.census.gov/geocoder/geographies/coordinates");
  url.searchParams.set("x", String(lng));
  url.searchParams.set("y", String(lat));
  url.searchParams.set("benchmark", "Public_AR_Current");
  url.searchParams.set("vintage", "Current_Current");
  url.searchParams.set(
    "layers",
    "States,Incorporated Places,Census Designated Places,2020 Census ZIP Code Tabulation Areas",
  );
  url.searchParams.set("format", "json");
  const data = await getJson<{ result?: { geographies?: Record<string, CensusGeo[]> } }>(url);
  const geos = data?.result?.geographies;
  if (!geos) return null;
  const state = geos["States"]?.[0]?.STUSAB ?? "";
  if (!state) return null;
  const place = geos["Incorporated Places"]?.[0] ?? geos["Census Designated Places"]?.[0];
  const zipLayer = Object.entries(geos).find(([name]) => /ZIP/i.test(name))?.[1]?.[0];
  return {
    city: place?.BASENAME ?? "",
    state,
    zip: zipLayer?.ZCTA5 ?? zipLayer?.BASENAME ?? "",
    source: "US Census",
  };
}

async function reverseNominatim([lng, lat]: [number, number]): Promise<PlaceInfo | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("zoom", "12");
  url.searchParams.set("format", "jsonv2");
  const data = await getJson<{
    address?: Record<string, string>;
  }>(url);
  const address = data?.address;
  if (!address || address["country_code"] !== "us") return null;
  const iso = address["ISO3166-2-lvl4"] ?? "";
  const state = iso.startsWith("US-")
    ? iso.slice(3)
    : (STATE_CODES[(address["state"] ?? "").toLowerCase()] ?? "");
  if (!state) return null;
  return {
    city:
      address["city"] ??
      address["town"] ??
      address["village"] ??
      address["hamlet"] ??
      address["county"] ??
      "",
    state,
    zip: address["postcode"]?.slice(0, 5) ?? "",
    source: "OpenStreetMap",
  };
}

/** The nearest city, state and ZIP for a point on the map. */
export const describePoint = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({ lngLat: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]) })
      .parse(input),
  )
  .handler(async ({ data }): Promise<PlaceInfo | null> => {
    const point: [number, number] = [round(data.lngLat[0]), round(data.lngLat[1])];
    if (!inUS(point)) return null;
    const key = `r:${point[0].toFixed(3)},${point[1].toFixed(3)}`;
    const hit = cached<PlaceInfo | null>(key);
    if (hit !== undefined) return hit;
    throttle();
    const census = await reverseCensus(point);
    if (census?.city) return remember(key, census);
    const osm = await reverseNominatim(point);
    return remember(key, osm?.city ? osm : (census ?? osm));
  });
