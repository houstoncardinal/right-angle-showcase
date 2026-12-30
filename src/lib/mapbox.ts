/**
 * Mapbox for the interactive maps (site coverage maps and /admin › Locations).
 *
 * Everything here is optional: with no VITE_MAPBOX_TOKEN, or a browser that
 * can't run WebGL, every map keeps the built-in SVG map. mapbox-gl (about a
 * megabyte) and the state outlines are only downloaded when a Mapbox map is
 * actually shown.
 */
import type { LngLat } from "@/lib/locations/model";

type MapboxModule = typeof import("mapbox-gl").default;

/** The public (pk.) token, inlined at build time. */
export const MAPBOX_TOKEN = (import.meta.env.VITE_MAPBOX_TOKEN ?? "").trim();

let webgl: boolean | null = null;

/** True when Mapbox can be used here: a public token and WebGL in this browser. */
export function mapboxAvailable(): boolean {
  if (!MAPBOX_TOKEN.startsWith("pk.") || typeof window === "undefined") return false;
  if (webgl === null) {
    try {
      const canvas = document.createElement("canvas");
      webgl = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

let library: Promise<MapboxModule> | null = null;

/** Loads mapbox-gl and its stylesheet once. */
export function loadMapbox(): Promise<MapboxModule> {
  library ??= Promise.all([import("mapbox-gl"), import("mapbox-gl/dist/mapbox-gl.css")]).then(
    ([module]) => {
      const mapboxgl = module.default;
      mapboxgl.accessToken = MAPBOX_TOKEN;
      return mapboxgl;
    },
  );
  library.catch(() => {
    library = null;
  });
  return library;
}

/* ------------------------------------------------------------- States -- */

export type StateFeature = {
  type: "Feature";
  id?: number;
  properties: { code: string; name: string };
  geometry: { type: "MultiPolygon"; coordinates: number[][][][] };
};
export type StateCollection = { type: "FeatureCollection"; features: StateFeature[] };

let states: Promise<StateCollection> | null = null;

/** The 50 states + DC (public/geo/us-states.json, built by scripts/us-states-geojson.py). */
export function loadStates(): Promise<StateCollection> {
  states ??= fetch("/geo/us-states.json")
    .then((response) => {
      if (!response.ok) throw new Error(`State outlines: HTTP ${response.status}`);
      return response.json() as Promise<StateCollection>;
    })
    .then((data) => ({
      ...data,
      // Numeric ids let Mapbox track hover state per feature.
      features: data.features.map((feature, index) => ({ ...feature, id: index + 1 })),
    }));
  states.catch(() => {
    states = null;
  });
  return states;
}

export type Bounds = [LngLat, LngLat];

/** The box around some states (the lower 48 only, so Alaska doesn't stretch it). */
export function boundsOf(data: StateCollection, codes: string[]): Bounds | null {
  const only = codes.filter((code) => code !== "AK" && code !== "HI");
  const wanted = new Set(only.length ? only : codes);
  let west = 180;
  let south = 90;
  let east = -180;
  let north = -90;
  for (const feature of data.features) {
    if (!wanted.has(feature.properties.code)) continue;
    for (const polygon of feature.geometry.coordinates)
      for (const ring of polygon)
        for (const [lng, lat] of ring) {
          if (lng === undefined || lat === undefined) continue;
          if (lng < west) west = lng;
          if (lng > east) east = lng;
          if (lat < south) south = lat;
          if (lat > north) north = lat;
        }
  }
  return west <= east
    ? [
        [west, south],
        [east, north],
      ]
    : null;
}

/* -------------------------------------------------------------- Style -- */

/** Mapbox's dark style, recoloured to the site's navy (the public site). */
export const MAP_STYLE = "mapbox://styles/mapbox/dark-v11";
/** Mapbox's light style, recoloured to porcelain (the /admin editor). */
export const MAP_STYLE_LIGHT = "mapbox://styles/mapbox/light-v11";

/** "dark" is the public site's navy map; "light" is the admin's porcelain map. */
export type MapTone = "dark" | "light";

const NAVY = {
  land: "#13203f",
  water: "#0a1226",
  boundary: "#0f1830",
};

/**
 * The admin's light map: cool porcelain land, a slate-blue sea, crisp white
 * state lines, and every label in deep ink on a white halo so it reads on any
 * area colour. Canada and Mexico recede; the US sits on a soft shadow.
 */
export const LIGHT_MAP = {
  land: "#f1f4f8",
  water: "#d3dcea",
  boundary: "#ffffff",
  /** States outside every service area. */
  base: "#dbe1eb",
  /** Hover tint and selected outline: the logo navy. */
  accent: "#334a76",
  /** Every label on the light map. */
  ink: "#101c36",
  /** The soft shadow under the country. */
  shadow: "rgba(16, 28, 54, 0.13)",
  /** Map label fonts (Mapbox-hosted glyphs). */
  font: ["DIN Pro Medium", "Arial Unicode MS Regular"],
  fontBold: ["DIN Pro Bold", "Arial Unicode MS Bold"],
} as const;

/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex: string) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? [...value].map((c) => c + c).join("") : value;
  const [r, g, b] = [0, 2, 4].map((at) => {
    const channel = parseInt(full.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Label colour for text on `fill`: the map ink, or white on fills too dark for it. */
export function labelInkFor(fill: string) {
  const l = luminance(fill);
  const ink = luminance(LIGHT_MAP.ink);
  return (l + 0.05) / (ink + 0.05) >= 1.05 / (l + 0.05) ? LIGHT_MAP.ink : "#ffffff";
}

type StyledMap = InstanceType<MapboxModule["Map"]>;

/** Recolours the base style and returns the first label layer (fills go under it). */
export function brandStyle(map: StyledMap, tone: MapTone = "dark"): string | undefined {
  const light = tone === "light";
  const colors = light ? LIGHT_MAP : NAVY;
  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    try {
      if (layer.type === "background")
        map.setPaintProperty(layer.id, "background-color", colors.land);
      else if (layer.id === "water" && layer.type === "fill")
        map.setPaintProperty(layer.id, "fill-color", colors.water);
      else if (layer.id.startsWith("land") && layer.type === "fill")
        map.setPaintProperty(layer.id, "fill-opacity", 0.25);
      else if (light && layer.type === "symbol") {
        // The light map draws its own state names (see engine.ts); cities wait
        // until you zoom in, and neighbouring countries' labels fade back.
        if (layer.id === "state-label" || layer.id === "continent-label")
          map.setLayoutProperty(layer.id, "visibility", "none");
        else if (layer.id.startsWith("settlement")) map.setLayerZoomRange(layer.id, 5.5, 24);
        else if (layer.id === "country-label")
          map.setPaintProperty(layer.id, "text-color", "#8792a8");
      }
    } catch {
      // A layer Mapbox renamed: leave it as is.
    }
  }
  return layers.find((layer) => layer.type === "symbol")?.id;
}

/** Opacity of the area colours by zoom: solid nationwide, see-through close up. */
export const FILL_OPACITY_BY_ZOOM = [
  "interpolate",
  ["linear"],
  ["zoom"],
  3,
  0.92,
  5.5,
  0.6,
  8,
  0.28,
  11,
  0.12,
] as const;

export const STATE_BORDER = NAVY.boundary;

/* ---------------------------------------------------------- Geocoding -- */

/**
 * The position of a US address or place, from Mapbox's geocoding service
 * (used by /admin › Locations "Find on map"). Null when nothing matches.
 */
export async function geocode(query: string): Promise<{ lngLat: LngLat; label: string } | null> {
  if (!MAPBOX_TOKEN.startsWith("pk.") || !query.trim()) return null;
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  url.searchParams.set("q", query.trim());
  url.searchParams.set("country", "us");
  url.searchParams.set("limit", "1");
  url.searchParams.set("access_token", MAPBOX_TOKEN);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Address lookup failed (HTTP ${response.status}).`);
  const data = (await response.json()) as {
    features?: {
      geometry?: { coordinates?: number[] };
      properties?: { full_address?: string; name?: string };
    }[];
  };
  const hit = data.features?.[0];
  const [lng, lat] = hit?.geometry?.coordinates ?? [];
  if (lng === undefined || lat === undefined) return null;
  return {
    lngLat: [Math.round(lng * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5],
    label: hit?.properties?.full_address ?? hit?.properties?.name ?? query,
  };
}
