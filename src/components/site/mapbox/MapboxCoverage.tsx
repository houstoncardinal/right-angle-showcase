/**
 * The Mapbox version of the coverage map (used when VITE_MAPBOX_TOKEN is set).
 * Same behaviour as the SVG map it replaces: tap a pin, a state or an area
 * chip to open its contact card; plus zoom, pan, full screen and a popup on
 * the chosen pin. Until Mapbox is ready (or if it can't load) the SVG map in
 * `fallback` is shown, so there is never an empty box.
 */
import { Earth, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ArrowUpRight, Phone } from "@/components/site/icons";
import {
  addressLines,
  contactOf,
  directionsUrl,
  officeLngLat,
  stateName,
  type ServiceArea,
  type SiteOffice,
} from "@/lib/locations/model";
import { cn } from "@/lib/utils";
import {
  areaLngLat,
  chipElement,
  onMarker,
  paintAreas,
  pinElement,
  showAll,
  showArea,
  showPoint,
  stateHit,
  trackHover,
  useLatest,
  useMapbox,
  useMapboxWanted,
} from "./engine";

type Pick = { kind: "office"; id: string } | { kind: "region"; id: string } | null;

export function MapboxCoverage({
  offices,
  areas,
  focus,
  pick,
  onPick,
  label,
  fallback,
}: {
  offices: SiteOffice[];
  areas: ServiceArea[];
  focus: string | null;
  pick: Pick;
  onPick: (pick: Pick) => void;
  label: string;
  fallback: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const wanted = useMapboxWanted();
  const mapbox = useMapbox(container, { enabled: wanted });
  const [hover, setHover] = useState<{ code: string; name: string } | null>(null);
  const [popupNode, setPopupNode] = useState<HTMLDivElement | null>(null);
  const latest = useLatest({ areas, pick, onPick });
  const ready = mapbox.status === "ready";

  // Hover highlight + clicks on states.
  useEffect(() => {
    if (mapbox.status !== "ready") return;
    const { map } = mapbox;
    trackHover(map, (state) => setHover(state));
    map.on("click", "ras-state-fill", (event) => {
      if (onMarker(event)) return;
      const code = stateHit(event.features?.[0])?.properties?.code;
      const { areas: all, pick: current, onPick: choose } = latest.current;
      const team = all.find((area) => code && area.states.includes(code));
      choose(
        team && !(current?.kind === "region" && current.id === team.id)
          ? { kind: "region", id: team.id }
          : null,
      );
    });
  }, [mapbox, latest]);

  // Area colours, focus and the chosen region's outline.
  useEffect(() => {
    if (mapbox.status !== "ready") return;
    const region = pick?.kind === "region" ? areas.find((area) => area.id === pick.id) : undefined;
    paintAreas(mapbox.map, areas, focus, region?.states ?? []);
  }, [mapbox, areas, focus, pick]);

  // Pins and area chips.
  useEffect(() => {
    if (mapbox.status !== "ready") return;
    const { map, gl, states } = mapbox;
    const markers = [
      ...areas.map((area) => {
        const element = chipElement(area, `${area.name}: contact details`);
        element.addEventListener("click", () =>
          latest.current.onPick({ kind: "region", id: area.id }),
        );
        return new gl.Marker({ element }).setLngLat(areaLngLat(area, states)).addTo(map);
      }),
      ...offices.map((office) => {
        const hq = office.kind === "headquarters";
        const element = pinElement({
          label: `${office.city}, ${stateName(office.state)} (${office.label}): contact details`,
          city: office.city,
          hq,
          side: office.labelSide,
        });
        element.dataset["office"] = office.id;
        element.addEventListener("click", () => {
          const current = latest.current.pick;
          latest.current.onPick(
            current?.kind === "office" && current.id === office.id
              ? null
              : { kind: "office", id: office.id },
          );
        });
        return new gl.Marker({ element }).setLngLat(officeLngLat(office)).addTo(map);
      }),
    ];
    return () => markers.forEach((marker) => marker.remove());
  }, [mapbox, offices, areas, latest]);

  // Camera + popup follow what's picked.
  const lastPick = useRef<Pick>(null);
  useEffect(() => {
    if (mapbox.status !== "ready") return;
    const { map, gl, states } = mapbox;
    const was = lastPick.current;
    lastPick.current = pick;
    map
      .getCanvasContainer()
      .querySelectorAll<HTMLElement>(".map-pin")
      .forEach((pin) =>
        pin.setAttribute(
          "aria-pressed",
          String(pick?.kind === "office" && pin.dataset["office"] === pick.id),
        ),
      );
    if (pick?.kind === "office") {
      const office = offices.find((item) => item.id === pick.id);
      if (!office) return;
      const at = officeLngLat(office);
      showPoint(map, at, 6.5);
      const node = document.createElement("div");
      const popup = new gl.Popup({
        offset: 16,
        closeOnClick: false,
        maxWidth: "17rem",
        className: "map-popup",
        focusAfterOpen: false,
      })
        .setLngLat(at)
        .setDOMContent(node)
        .addTo(map);
      setPopupNode(node);
      popup.on("close", () => {
        setPopupNode((current) => (current === node ? null : current));
        const current = latest.current.pick;
        if (current?.kind === "office" && current.id === office.id) latest.current.onPick(null);
      });
      return () => {
        popup.remove();
      };
    }
    if (pick?.kind === "region") {
      const area = areas.find((item) => item.id === pick.id);
      if (area) showArea(map, states, area);
      return;
    }
    if (was) showAll(map);
    return undefined;
  }, [mapbox, pick, offices, areas, latest]);

  const popupOffice =
    pick?.kind === "office" ? offices.find((item) => item.id === pick.id) : undefined;
  const hoverTeam = hover ? areas.find((area) => area.states.includes(hover.code)) : undefined;

  if (!wanted || mapbox.status === "failed") return <>{fallback}</>;

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg sm:aspect-[8/5]">
      {/* The SVG map until Mapbox is drawn */}
      <div
        aria-hidden={ready}
        className={cn(
          "absolute inset-0 flex items-center transition-opacity duration-500",
          ready && "pointer-events-none opacity-0",
        )}
      >
        <div className="w-full">{fallback}</div>
      </div>
      <div
        ref={container}
        role="region"
        aria-label={label}
        className={cn(
          "map-canvas absolute inset-0 transition-opacity duration-500",
          !ready && "pointer-events-none opacity-0",
        )}
      />
      {ready ? (
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-[2] flex items-center gap-2">
          <button
            type="button"
            onClick={() => (pick ? onPick(null) : showAll(mapbox.map))}
            className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full bg-navy-deep/90 px-3 font-display text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-white ring-1 ring-white/15 transition-colors hover:bg-navy-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" /> Reset view
          </button>
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-navy-deep/80 px-3 font-display text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-white ring-1 ring-white/15">
            <Earth className="size-3.5" aria-hidden="true" /> + OCONUS
          </span>
        </div>
      ) : null}
      {ready && hover ? (
        <p className="pointer-events-none absolute bottom-2.5 left-2.5 z-[2] hidden rounded-md bg-white px-2.5 py-1.5 font-display text-[0.82rem] font-semibold uppercase tracking-[0.1em] text-navy-deep shadow-card [@media(hover:hover)]:block">
          {hover.name}
          <span className="ml-1.5 text-brand">
            {hoverTeam ? `· ${hoverTeam.short} regional team` : "· Nationwide deployment"}
          </span>
        </p>
      ) : null}
      {popupNode && popupOffice ? createPortal(<PinPopup office={popupOffice} />, popupNode) : null}
    </div>
  );
}

function PinPopup({ office }: { office: SiteOffice }) {
  const contact = contactOf(office);
  const directions = directionsUrl(office);
  return (
    <div className="font-sans">
      <p className="font-display text-[0.74rem] font-semibold uppercase tracking-[0.16em] text-safety-red">
        {office.label}
      </p>
      <p className="mt-0.5 font-display text-[1.05rem] font-semibold uppercase leading-tight text-navy-deep">
        {office.city}, {office.state}
      </p>
      {office.street ? (
        <p className="mt-1 text-[0.88rem] leading-snug text-slate-600">
          {addressLines(office).join(", ")}
        </p>
      ) : null}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <a
          href={contact.tel}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-brand px-2.5 text-[0.86rem] font-semibold text-white hover:bg-primary-hover"
        >
          <Phone className="size-3.5" aria-hidden="true" /> {contact.phone}
        </a>
        {directions ? (
          <a
            href={directions}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[0.86rem] font-semibold text-navy-deep hover:border-brand"
          >
            Directions <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </div>
  );
}
