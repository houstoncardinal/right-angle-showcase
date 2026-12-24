/**
 * The Mapbox map behind the site's coverage maps and the /admin › Locations
 * editor: an Albers view of the US (the same projection as the SVG map) in
 * the site's navy, with every state as a clickable shape coloured by its
 * service area. Pins are real DOM buttons so they work with keyboards and
 * screen readers.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

import {
  DEPLOY_FILL,
  LOWER48_BOUNDS,
  areaLabelAt,
  unprojectPoint,
  type LngLat,
  type ServiceArea,
} from "@/lib/locations/model";
import {
  FILL_OPACITY_BY_ZOOM,
  LIGHT_MAP,
  MAP_STYLE,
  MAP_STYLE_LIGHT,
  STATE_BORDER,
  boundsOf,
  brandStyle,
  loadMapbox,
  loadStates,
  mapboxAvailable,
  type MapTone,
  type StateCollection,
} from "@/lib/mapbox";

export type MapboxGl = Awaited<ReturnType<typeof loadMapbox>>;
export type MapboxMap = InstanceType<MapboxGl["Map"]>;

export type MapboxState =
  | { status: "off" }
  | { status: "loading" }
  | { status: "ready"; map: MapboxMap; gl: MapboxGl; states: StateCollection }
  | { status: "failed" };

const PADDING = { top: 28, bottom: 28, left: 24, right: 24 };

const noSubscribe = () => () => {};

/**
 * Whether to show a Mapbox map here. Always false while the server renders
 * and during hydration (so the HTML matches), then true in a browser where
 * Mapbox is configured and supported.
 */
export function useMapboxWanted(): boolean {
  return useSyncExternalStore(noSubscribe, mapboxAvailable, () => false);
}

/**
 * Starts a Mapbox map in `container` once it is near the screen. "off" means
 * Mapbox isn't configured or supported here: show the SVG map instead.
 */
export function useMapbox(
  container: RefObject<HTMLDivElement | null>,
  {
    cooperative = true,
    enabled = true,
    tone = "dark",
  }: { cooperative?: boolean; enabled?: boolean; tone?: MapTone } = {},
): MapboxState {
  const [state, setState] = useState<MapboxState>(() => ({ status: "off" }));

  useEffect(() => {
    const node = container.current;
    if (!enabled || !node || !mapboxAvailable()) return;
    setState({ status: "loading" });
    let map: MapboxMap | null = null;
    let cancelled = false;

    const start = () => {
      Promise.all([loadMapbox(), loadStates()])
        .then(([gl, states]) => {
          if (cancelled) return;
          let loaded = false;
          map = new gl.Map({
            container: node,
            style: tone === "light" ? MAP_STYLE_LIGHT : MAP_STYLE,
            projection: { name: "albers", center: [-96, 37.5], parallels: [29.5, 45.5] },
            bounds: LOWER48_BOUNDS,
            fitBoundsOptions: { padding: PADDING },
            maxBounds: [
              [-200, 5],
              [-40, 75],
            ],
            minZoom: 1.5,
            maxZoom: 15,
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false,
            cooperativeGestures: cooperative,
            attributionControl: false,
            logoPosition: "bottom-left",
          });
          map.touchZoomRotate.disableRotation();
          map.keyboard.disableRotation();
          map.addControl(new gl.AttributionControl({ compact: true }), "bottom-right");
          map.addControl(
            new gl.NavigationControl({ showCompass: false, visualizePitch: false }),
            "top-right",
          );
          map.addControl(new gl.FullscreenControl(), "top-right");
          map.on("error", (event) => {
            const status = (event.error as { status?: number } | undefined)?.status;
            // A bad or restricted token: fall back to the SVG map for good.
            if (!loaded && (status === 401 || status === 403)) {
              setState({ status: "failed" });
              map?.remove();
              map = null;
            }
          });
          map.on("style.load", () => {
            if (!map) return;
            addStateLayers(map, states, tone);
          });
          map.once("load", () => {
            loaded = true;
            if (map && !cancelled) setState({ status: "ready", map, gl, states });
          });
        })
        .catch((error: unknown) => {
          console.warn("[map] Mapbox unavailable, using the built-in map", error);
          if (!cancelled) setState({ status: "failed" });
        });
    };

    // Only download Mapbox when the map is about to be seen.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          start();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(node);

    return () => {
      cancelled = true;
      observer.disconnect();
      map?.remove();
    };
  }, [container, cooperative, enabled, tone]);

  return state;
}

/* ------------------------------------------------------------- Layers -- */

function addStateLayers(map: MapboxMap, states: StateCollection, tone: MapTone) {
  const light = tone === "light";
  const labels = brandStyle(map, tone);
  if (!map.getSource("ras-states")) map.addSource("ras-states", { type: "geojson", data: states });
  map.addLayer(
    {
      id: "ras-state-fill",
      type: "fill",
      source: "ras-states",
      paint: {
        "fill-color": light ? LIGHT_MAP.base : DEPLOY_FILL,
        "fill-opacity": [...FILL_OPACITY_BY_ZOOM],
      },
    },
    labels,
  );
  map.addLayer(
    {
      id: "ras-state-hover",
      type: "fill",
      source: "ras-states",
      paint: {
        "fill-color": light ? LIGHT_MAP.accent : "#ffffff",
        "fill-opacity": [
          "case",
          ["boolean", ["feature-state", "hover"], false],
          light ? 0.14 : 0.16,
          0,
        ],
      },
    },
    labels,
  );
  map.addLayer(
    {
      id: "ras-state-line",
      type: "line",
      source: "ras-states",
      paint: {
        "line-color": light ? LIGHT_MAP.boundary : STATE_BORDER,
        "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.8, 8, 1.6],
      },
    },
    labels,
  );
  map.addLayer(
    {
      id: "ras-state-selected",
      type: "line",
      source: "ras-states",
      filter: ["in", ["get", "code"], ["literal", []]],
      paint: {
        "line-color": light ? LIGHT_MAP.accent : "#ffffff",
        "line-width": light ? 2.5 : 2,
        "line-opacity": 0.9,
      },
    },
    labels,
  );
}

/** Colours each state by its service area and dims the rest when one is in focus. */
export function paintAreas(
  map: MapboxMap,
  areas: ServiceArea[],
  focus: string | null,
  selectedStates: string[] = [],
  /** Colour of states outside every area (the light admin map passes its own). */
  base: string = DEPLOY_FILL,
) {
  if (!map.getLayer("ras-state-fill")) return;
  const pairs: string[] = [];
  const seen = new Set<string>();
  for (const area of areas)
    for (const code of area.states) {
      if (seen.has(code)) continue;
      seen.add(code);
      pairs.push(code, area.color);
    }
  map.setPaintProperty(
    "ras-state-fill",
    "fill-color",
    pairs.length ? ["match", ["get", "code"], ...pairs, base] : base,
  );
  const focused = focus ? (areas.find((area) => area.id === focus)?.states ?? []) : null;
  const stops = FILL_OPACITY_BY_ZOOM.slice(3) as unknown as number[];
  const opacity: unknown[] = ["interpolate", ["linear"], ["zoom"]];
  for (let i = 0; i + 1 < stops.length; i += 2) {
    const value = stops[i + 1]!;
    opacity.push(
      stops[i]!,
      focused
        ? ["case", ["in", ["get", "code"], ["literal", focused]], value, value * 0.32]
        : value,
    );
  }
  map.setPaintProperty("ras-state-fill", "fill-opacity", opacity as never);
  map.setFilter("ras-state-selected", ["in", ["get", "code"], ["literal", selectedStates]]);
}

/** The fields read from a state feature (mapbox-gl types them via @types/geojson). */
type StateHit = { id?: string | number; properties?: { code?: string; name?: string } | null };
export const stateHit = (feature: unknown) => feature as StateHit | undefined;

/** Hover highlight and the state under the pointer. */
export function trackHover(
  map: MapboxMap,
  onChange: (state: { code: string; name: string } | null, at: LngLat | null) => void,
) {
  let hovered: number | string | undefined;
  const clear = () => {
    if (hovered !== undefined)
      map.setFeatureState({ source: "ras-states", id: hovered }, { hover: false });
    hovered = undefined;
  };
  map.on("mousemove", "ras-state-fill", (event) => {
    const feature = stateHit(event.features?.[0]);
    if (!feature || feature.id === undefined) return;
    if (feature.id !== hovered) {
      clear();
      hovered = feature.id;
      map.setFeatureState({ source: "ras-states", id: hovered }, { hover: true });
    }
    const { code = "", name = "" } = feature.properties ?? {};
    onChange({ code, name }, [event.lngLat.lng, event.lngLat.lat]);
    map.getCanvas().style.cursor = "pointer";
  });
  map.on("mouseleave", "ras-state-fill", () => {
    clear();
    onChange(null, null);
    map.getCanvas().style.cursor = "";
  });
}

/** The state code at a map position (null over water or another country). */
export function stateAt(map: MapboxMap, point: { x: number; y: number }): string | null {
  const feature = map.queryRenderedFeatures([point.x, point.y], { layers: ["ras-state-fill"] })[0];
  return stateHit(feature)?.properties?.code ?? null;
}

/** Ignore map clicks that land on a pin or label chip. */
export const onMarker = (event: { originalEvent: Event }) =>
  Boolean((event.originalEvent.target as Element | null)?.closest?.("[data-map-marker]"));

/* ------------------------------------------------------------- Camera -- */

/**
 * Keeps the whole lower 48 in view whenever the map's box changes size
 * (toolbars, panels, rotating a phone), until someone pans or zooms by hand.
 */
/** Room kept clear at the top of the map for a hint drawn over it, by map width. */
export type TopRoom = { narrow: number; wide: number };

function paddingFor(map: MapboxMap, room?: TopRoom) {
  if (!room) return PADDING;
  const top = map.getContainer().clientWidth < 640 ? room.narrow : room.wide;
  return { ...PADDING, top: Math.max(PADDING.top, top) };
}

/**
 * The edges of the lower 48. Under the Albers projection a lat/long box isn't
 * the country's shape, so fitting one leaves the map off-centre; fitting these
 * points centres the country itself.
 */
const OUTLINE: LngLat[] = [
  [-124.73, 48.38],
  [-123, 49],
  [-110, 49],
  [-104, 49],
  [-97.2, 49],
  [-95.15, 49.38],
  [-89.6, 48],
  [-69.23, 47.45],
  [-66.95, 44.81],
  [-70, 41.7],
  [-75.5, 35.2],
  [-80.03, 26.7],
  [-80.4, 25.1],
  [-81.8, 24.55],
  [-97.15, 25.95],
  [-104.5, 29.6],
  [-106.5, 31.8],
  [-111, 31.33],
  [-114.8, 32.5],
  [-117.12, 32.53],
  [-120.6, 34.55],
  [-124.4, 40.44],
  [-124.5, 43.5],
];

/** Where the camera should be for the whole country to fill the padded map. */
function countryCamera(map: MapboxMap, room?: TopRoom) {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  if (!width || !height) return null;
  const pad = paddingFor(map, room);
  const start = { center: map.getCenter(), zoom: map.getZoom() };
  // Start from the box fit, then correct for the projection a few times.
  map.fitBounds(LOWER48_BOUNDS, { padding: pad, duration: 0 });
  for (let step = 0; step < 4; step++) {
    const points = OUTLINE.map((spot) => map.project(spot));
    const left = Math.min(...points.map((point) => point.x));
    const right = Math.max(...points.map((point) => point.x));
    const top = Math.min(...points.map((point) => point.y));
    const bottom = Math.max(...points.map((point) => point.y));
    const roomX = width - pad.left - pad.right;
    const roomY = height - pad.top - pad.bottom;
    if (roomX <= 0 || roomY <= 0 || right <= left || bottom <= top) break;
    const shiftX = (left + right) / 2 - (pad.left + roomX / 2);
    const shiftY = (top + bottom) / 2 - (pad.top + roomY / 2);
    // The camera's centre sits in the middle of its padded area, not the box.
    const now = map.project(map.getCenter());
    const center = map.unproject([now.x + shiftX, now.y + shiftY]);
    const zoom =
      map.getZoom() + Math.log2(Math.min(roomX / (right - left), roomY / (bottom - top)));
    map.jumpTo({ center, zoom });
  }
  const target = { center: map.getCenter(), zoom: map.getZoom() };
  map.jumpTo(start);
  return target;
}

function fitCountry(map: MapboxMap, room: TopRoom | undefined, duration: number) {
  const target = countryCamera(map, room);
  if (!target) return;
  if (duration) map.easeTo({ ...target, duration });
  else map.jumpTo(target);
}

/** Keeps the whole country in view as the map's box changes size, until someone moves the map. */
export function fitOnResize(map: MapboxMap, room?: TopRoom) {
  let touched = false;
  const mark = (event: { originalEvent?: unknown }) => {
    if (event.originalEvent) touched = true;
  };
  map.on("movestart", mark);
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      map.resize();
      if (!touched) fitCountry(map, room, 0);
    });
  });
  observer.observe(map.getContainer());
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    map.off("movestart", mark);
  };
}

export function showAll(map: MapboxMap, room?: TopRoom) {
  fitCountry(map, room, 900);
}

export function showArea(map: MapboxMap, states: StateCollection, area: ServiceArea) {
  const bounds = boundsOf(states, area.states);
  if (bounds) map.fitBounds(bounds, { padding: 48, maxZoom: 6.2, duration: 900 });
}

export function showPoint(map: MapboxMap, at: LngLat, zoom = 7) {
  map.flyTo({ center: at, zoom: Math.max(map.getZoom(), zoom), duration: 1100 });
}

/** Where an area's name chip sits. */
export function areaLngLat(area: ServiceArea, states: StateCollection): LngLat {
  const fromPoint = unprojectPoint(areaLabelAt(area));
  if (fromPoint) return fromPoint;
  const bounds = boundsOf(states, area.states);
  return bounds
    ? [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2]
    : [-96, 38];
}

/* -------------------------------------------------------------- Pins -- */

/** A pin button (styled by .map-pin in styles.css). */
export function pinElement({
  label,
  city,
  hq,
  side,
}: {
  label: string;
  city: string;
  hq: boolean;
  side: string;
}): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset["mapMarker"] = "";
  button.className = `map-pin${hq ? " map-pin--hq" : ""} map-pin--${side}`;
  button.setAttribute("aria-label", label);
  const dot = document.createElement("span");
  dot.className = "map-pin__dot";
  dot.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.className = "map-pin__label";
  text.setAttribute("aria-hidden", "true");
  text.textContent = city;
  if (hq) {
    const badge = document.createElement("b");
    badge.textContent = "HQ";
    text.append(" ", badge);
  }
  button.append(dot, text);
  return button;
}

/** A service-area name chip (styled by .map-chip in styles.css). */
export function chipElement(area: ServiceArea, label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset["mapMarker"] = "";
  button.className = "map-chip";
  button.setAttribute("aria-label", label);
  const swatch = document.createElement("span");
  swatch.style.background = area.color;
  swatch.setAttribute("aria-hidden", "true");
  button.append(swatch, document.createTextNode(area.short));
  return button;
}

/** Keeps a ref pointed at the latest value, for long-lived map event handlers. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
