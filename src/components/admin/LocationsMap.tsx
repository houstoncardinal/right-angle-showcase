/**
 * /admin › Locations: the big map editor. Three tools:
 *  - Move & edit: drag a pin to move it, click a pin to edit the office,
 *    click a state to see which area it's in.
 *  - Add office: click the map where the new office is.
 *  - Assign states: pick an area, then click states to add or remove them.
 * Moves and state changes are staged and saved together ("Save changes"), so
 * nothing reaches the website by accident. Uses Mapbox when VITE_MAPBOX_TOKEN
 * is set (zoom to street level), otherwise the built-in SVG map.
 */
import {
  AlertTriangle,
  Crosshair,
  Loader2,
  MousePointer2,
  Paintbrush,
  RotateCcw,
  Undo2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";

import {
  AREA_CHIP_LAYER,
  areaChipAt,
  fitOnResize,
  moveOfficeLabel,
  onMarker,
  paintAreas,
  pinElement,
  showAll,
  stateAt,
  syncAreaChips,
  syncOfficeLabels,
  trackHover,
  useLatest,
  useMapbox,
  useMapboxWanted,
} from "@/components/site/mapbox/engine";
import { US_MAP_VIEWBOX, usStates } from "@/data/us-map";
import { LIGHT_MAP, MAPBOX_TOKEN, labelInkFor } from "@/lib/mapbox";
import {
  areaLabelAt,
  clampPoint,
  isCorporate,
  joinAnd,
  officeLngLat,
  pointForLngLat,
  stateName,
  unprojectPoint,
  type LngLat,
  type MapPoint,
  type ServiceArea,
  type SiteOffice,
} from "@/lib/locations/model";
import { cn } from "@/lib/utils";
import { Button, Pill, Segmented } from "./kit";
import { problemText, type AdminLocations, type useLocationActions } from "./locations-data";

type Actions = ReturnType<typeof useLocationActions>;
type Tool = "select" | "place" | "paint";
type Move = { pin: MapPoint; lngLat: LngLat | null; droppedIn: string | null };

export type OfficeDraft = { pin: MapPoint; lngLat: LngLat | null; state: string };

type EngineOffice = {
  office: SiteOffice;
  pin: MapPoint;
  lngLat: LngLat;
  moved: boolean;
};

type EngineProps = {
  offices: EngineOffice[];
  areas: ServiceArea[];
  tool: Tool;
  marked: string[];
  onPinClick: (id: string) => void;
  onPinMove: (id: string, move: Move) => void;
  onStateClick: (code: string) => void;
  onAreaClick: (id: string) => void;
  onPlace: (draft: { pin: MapPoint; lngLat: LngLat | null; state: string | null }) => void;
  onHover: (code: string | null) => void;
  /** Mapbox only: hands over "show the whole country" once the map is ready. */
  onFitReady?: (fit: (() => void) | null) => void;
};

export function LocationsMapEditor({
  data,
  actions,
  onEditOffice,
  onEditArea,
  onNewOffice,
  say,
}: {
  data: AdminLocations;
  actions: Actions;
  onEditOffice: (office: SiteOffice) => void;
  onEditArea: (area: ServiceArea) => void;
  onNewOffice: (draft: OfficeDraft) => void;
  say: (text: string, isError?: boolean) => void;
}) {
  const [tool, setTool] = useState<Tool>("select");
  const [brush, setBrush] = useState<string>(() => data.areas[0]?.id ?? "");
  const [moves, setMoves] = useState<Record<string, Move>>({});
  const [paint, setPaint] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fitAll, setFitAll] = useState<(() => void) | null>(null);
  const wantMapbox = useMapboxWanted();

  // Drop staged moves for offices that no longer exist.
  const officeIds = data.offices.map((office) => office.id).join(",");
  useEffect(() => {
    setMoves((current) => {
      const ids = new Set(officeIds.split(","));
      const kept = Object.fromEntries(Object.entries(current).filter(([id]) => ids.has(id)));
      return Object.keys(kept).length === Object.keys(current).length ? current : kept;
    });
  }, [officeIds]);

  const ownerOf = (areas: ServiceArea[], code: string) =>
    areas.find((area) => area.states.includes(code));

  /** The areas as they'd be saved. */
  const staged = useMemo(
    () =>
      data.areas.map((area) => ({
        ...area,
        states: [
          ...area.states.filter((code) => !(code in paint)),
          ...Object.entries(paint)
            .filter(([, id]) => id === area.id)
            .map(([code]) => code)
            .filter((code) => !area.states.includes(code)),
        ],
      })),
    [data.areas, paint],
  );

  const engineOffices = useMemo<EngineOffice[]>(
    () =>
      data.offices.map((office) => {
        const move = moves[office.id];
        return {
          office,
          pin: move?.pin ?? office.pin,
          lngLat: move?.lngLat ?? officeLngLat(move ? { ...office, ...move } : office),
          moved: Boolean(move),
        };
      }),
    [data.offices, moves],
  );

  const changes = [
    ...Object.entries(moves).map(([id, move]) => {
      const office = data.offices.find((item) => item.id === id);
      const warn =
        office && move.droppedIn && move.droppedIn !== office.state
          ? ` (now inside ${stateName(move.droppedIn)}; update its city and state)`
          : "";
      return `${office ? office.city : id} pin moved${warn}`;
    }),
    ...Object.entries(paint).map(([code, id]) => {
      const area = data.areas.find((item) => item.id === id);
      return `${stateName(code)} → ${area ? area.short : "nationwide"}`;
    }),
  ];
  const emptied = staged.filter((area) => !area.states.length);

  const togglePaint = (code: string) => {
    const before = ownerOf(data.areas, code)?.id ?? "";
    const now = ownerOf(staged, code)?.id ?? "";
    const next = now === brush ? "" : brush;
    setPaint((current) => {
      const copy = { ...current };
      if (next === before) delete copy[code];
      else copy[code] = next;
      return copy;
    });
  };

  const discard = () => {
    setMoves({});
    setPaint({});
  };

  const save = async () => {
    if (emptied.length) {
      say(
        `${joinAnd(emptied.map((area) => area.name))} would have no states left. Give ${emptied.length > 1 ? "them" : "it"} at least one state, or delete the area.`,
        true,
      );
      return;
    }
    setSaving(true);
    try {
      // Removals first, then additions, so no state is ever in two areas.
      const changed = staged.filter((area) => {
        const before = data.areas.find((item) => item.id === area.id);
        return before && before.states.join() !== area.states.join();
      });
      for (const area of changed) {
        const before = data.areas.find((item) => item.id === area.id)!;
        const kept = before.states.filter((code) => area.states.includes(code));
        if (kept.length !== before.states.length && kept.length)
          await actions.saveArea.mutateAsync({
            area: { ...before, states: kept },
            previousId: area.id,
          });
      }
      for (const area of changed) {
        const before = data.areas.find((item) => item.id === area.id)!;
        await actions.saveArea.mutateAsync({
          area: { ...before, states: area.states },
          previousId: area.id,
        });
      }
      for (const [id, move] of Object.entries(moves)) {
        const office = data.offices.find((item) => item.id === id);
        if (!office) continue;
        await actions.saveOffice.mutateAsync({
          office: { ...office, pin: move.pin, lngLat: move.lngLat },
          previousId: id,
        });
      }
      say(`Saved ${changes.length} map change${changes.length === 1 ? "" : "s"}`);
      discard();
    } catch (cause) {
      say(`Couldn’t save every change: ${problemText(cause)}`, true);
    } finally {
      setSaving(false);
    }
  };

  // Leaving the page with staged edits asks first.
  const pending = changes.length > 0;
  useEffect(() => {
    if (!pending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  const brushArea = staged.find((area) => area.id === brush);
  const pickedOwner = picked ? ownerOf(staged, picked) : undefined;
  const hoverOwner = hover ? ownerOf(staged, hover) : undefined;
  const marked = tool === "paint" ? Object.keys(paint) : picked ? [picked] : [];

  const engine: EngineProps = {
    offices: engineOffices,
    areas: staged,
    tool,
    marked,
    onPinClick: (id) => {
      const office = data.offices.find((item) => item.id === id);
      if (office && tool === "select") onEditOffice(office);
    },
    onPinMove: (id, move) => setMoves((current) => ({ ...current, [id]: move })),
    onStateClick: (code) => (tool === "paint" ? togglePaint(code) : setPicked(code)),
    onAreaClick: (id) => {
      const area = data.areas.find((item) => item.id === id);
      if (!area) return;
      if (tool === "paint") setBrush(id);
      else onEditArea(area);
    },
    onPlace: ({ pin, lngLat, state }) => {
      if (!state) {
        say("Click inside a US state to place the office.", true);
        return;
      }
      setTool("select");
      onNewOffice({ pin, lngLat, state });
    },
    onHover: setHover,
    onFitReady: (fit) => setFitAll(() => fit),
  };

  const hints: Record<Tool, string> = {
    select:
      "Drag a pin to move it. Click a pin to edit the office, or an area label to edit the area.",
    place: "Click the map where the new office is. You’ll fill in its details next.",
    paint: brushArea
      ? `Click states to add them to the ${brushArea.name}, or click one of its states to remove it.`
      : "Pick an area, then click states to add or remove them.",
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Tools: one fixed-height row, so switching tools never resizes the map. */}
      <div className="flex h-12 shrink-0 items-center gap-2 overflow-x-auto overflow-y-hidden border-b border-slate-100 px-3 [scrollbar-width:thin] sm:px-4">
        <div className="shrink-0">
          <Segmented
            label="Map tool"
            value={tool}
            onChange={(value) => {
              setTool(value);
              setPicked(null);
            }}
            options={[
              {
                value: "select",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <MousePointer2 className="size-3.5" /> Move & edit
                  </span>
                ),
              },
              {
                value: "place",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Crosshair className="size-3.5" /> Add office
                  </span>
                ),
              },
              {
                value: "paint",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Paintbrush className="size-3.5" /> Assign states
                  </span>
                ),
              },
            ]}
          />
        </div>
        {tool === "paint" ? (
          <div
            className="flex shrink-0 items-center gap-1.5 border-l border-slate-200 pl-2"
            role="radiogroup"
            aria-label="Area"
          >
            {staged.map((area) => (
              <button
                key={area.id}
                type="button"
                role="radio"
                aria-checked={brush === area.id}
                onClick={() => setBrush(area.id)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[0.76rem] font-medium transition-colors",
                  brush === area.id
                    ? "border-brand bg-brand/5 text-brand-ink"
                    : "border-slate-200 text-slate-600 hover:border-slate-300",
                )}
              >
                <span className="size-2.5 rounded-full" style={{ background: area.color }} />
                {area.short}
                <span className="tabular-nums text-slate-400">{area.states.length}</span>
              </button>
            ))}
          </div>
        ) : null}
        {fitAll ? (
          <button
            type="button"
            onClick={fitAll}
            className="ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[0.76rem] font-medium text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="size-3.5" /> Whole country
          </button>
        ) : null}
      </div>

      {/* Map */}
      <div className="relative min-h-[18rem] flex-1 bg-[#f4f6fa] sm:min-h-[28rem] lg:min-h-[16rem]">
        {wantMapbox ? <MapboxEngine {...engine} /> : <SvgEngine {...engine} />}

        {/* What the current tool does, over the map so it never pushes it down. */}
        <p
          key={tool}
          className="pointer-events-none absolute left-3 top-3 z-[2] max-w-[min(30rem,calc(100%-4.5rem))] rounded-lg bg-white/95 px-3 py-1.5 text-[0.74rem] leading-snug text-slate-700 shadow-[var(--lux-shadow-raised)] backdrop-blur"
        >
          {hints[tool]}
        </p>

        {/* What's under the pointer / the clicked state */}
        {(hover ?? picked) ? (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[3] max-w-[calc(100%-1.5rem)] rounded-lg bg-white/95 px-3 py-2 text-[0.8rem] shadow-lg ring-1 ring-slate-200">
            <span className="font-semibold text-slate-900">{stateName((hover ?? picked)!)}</span>
            <span className="text-slate-500">
              {" · "}
              {(hover ? hoverOwner : pickedOwner)?.name ?? "Nationwide deployment (no area)"}
            </span>
          </div>
        ) : null}
        {picked && pickedOwner && tool === "select" && !hover ? (
          <div className="absolute bottom-3 right-3 z-[3]">
            <Button size="sm" variant="secondary" onClick={() => onEditArea(pickedOwner)}>
              Edit {pickedOwner.short}
            </Button>
          </div>
        ) : null}
      </div>

      {/* Staged changes */}
      {pending ? (
        <div className="flex min-h-12 shrink-0 items-center gap-2 border-t border-amber-200 bg-amber-50 px-3 py-1.5 sm:gap-3 sm:px-4">
          <AlertTriangle className="size-4 shrink-0 text-amber-600" />
          <div
            className="min-w-0 flex-1 truncate text-[0.8rem] text-amber-900"
            title={changes.join(" · ")}
          >
            <span className="font-semibold">
              {changes.length} unsaved map change{changes.length === 1 ? "" : "s"}:
            </span>{" "}
            {changes.slice(0, 4).join(" · ")}
            {changes.length > 4 ? ` · and ${changes.length - 4} more` : ""}
          </div>
          <Button size="sm" variant="ghost" onClick={discard} disabled={saving}>
            <Undo2 className="size-4" /> Discard
          </Button>
          <Button size="sm" onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : null} Save changes
          </Button>
        </div>
      ) : (
        <div className="flex min-h-12 shrink-0 items-center gap-x-4 overflow-x-auto whitespace-nowrap border-t border-slate-100 px-3 py-1.5 text-[0.74rem] text-slate-500 [scrollbar-width:thin] sm:px-4">
          {staged.map((area) => (
            <button
              key={area.id}
              type="button"
              onClick={() => onEditArea(area)}
              className="inline-flex items-center gap-1.5 hover:text-brand-ink"
            >
              <span className="size-2.5 rounded-full" style={{ background: area.color }} />
              <span title={area.name}>{area.short}</span>
              {!area.published ? <Pill tone="amber">Hidden</Pill> : null}
            </button>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: LIGHT_MAP.base }} />
            Nationwide deployment
          </span>
          {!wantMapbox ? (
            <span className="ml-auto pl-4 text-slate-400 max-xl:hidden">
              {MAPBOX_TOKEN
                ? "This browser can’t show the street-level map."
                : "Add VITE_MAPBOX_TOKEN to zoom to street level."}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------- SVG engine -- */

/** Northeastern states too small to fit a label at country scale. */
const UNLABELLED = new Set(["RI", "DE", "CT", "NJ", "MD", "DC", "MA", "VT", "NH"]);

function SvgEngine({
  offices,
  areas,
  tool,
  marked,
  onPinClick,
  onPinMove,
  onStateClick,
  onAreaClick,
  onPlace,
  onHover,
}: EngineProps) {
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ id: string; at: MapPoint; moved: boolean } | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const toPoint = (clientX: number, clientY: number): MapPoint | null => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return clampPoint([point.x, point.y]);
  };
  const stateUnder = (clientX: number, clientY: number) =>
    document
      .elementsFromPoint(clientX, clientY)
      .map((element) => element.getAttribute("data-state"))
      .find(Boolean) ?? null;
  const fill = (code: string) =>
    areas.find((area) => area.states.includes(code))?.color ?? LIGHT_MAP.base;

  const pinDown = (event: PointerEvent<SVGGElement>, item: EngineOffice) => {
    if (tool !== "select") return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
    setDrag({ id: item.office.id, at: item.pin, moved: false });
  };
  const pinMove = (event: PointerEvent<SVGGElement>) => {
    if (!drag || !start.current) return;
    const far = Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 4;
    const at = toPoint(event.clientX, event.clientY);
    if (at && (far || drag.moved)) setDrag({ ...drag, at, moved: true });
  };
  const pinUp = (event: PointerEvent<SVGGElement>, item: EngineOffice) => {
    if (!drag) return;
    if (drag.moved) {
      const code = stateUnder(event.clientX, event.clientY);
      onPinMove(item.office.id, { pin: drag.at, lngLat: unprojectPoint(drag.at), droppedIn: code });
    } else onPinClick(item.office.id);
    setDrag(null);
    start.current = null;
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center p-3 pt-[4.75rem] sm:pt-12">
      <svg
        ref={svg}
        viewBox={US_MAP_VIEWBOX}
        className={cn(
          "block max-h-full w-full touch-none select-none",
          tool === "place" ? "cursor-crosshair" : "cursor-default",
        )}
        role="application"
        aria-label="Locations map editor"
        onClick={(event) => {
          if (tool !== "place") return;
          const pin = toPoint(event.clientX, event.clientY);
          if (pin)
            onPlace({
              pin,
              lngLat: unprojectPoint(pin),
              state: stateUnder(event.clientX, event.clientY),
            });
        }}
      >
        <defs>
          <filter id="map-lift" x="-5%" y="-5%" width="110%" height="115%">
            <feDropShadow
              dx="0"
              dy="2.5"
              stdDeviation="3.5"
              floodColor="#101c36"
              floodOpacity="0.14"
            />
          </filter>
          <filter id="map-chip" x="-20%" y="-40%" width="140%" height="190%">
            <feDropShadow
              dx="0"
              dy="1.5"
              stdDeviation="2"
              floodColor="#101c36"
              floodOpacity="0.2"
            />
          </filter>
        </defs>
        <g filter="url(#map-lift)">
          {usStates.map((state) => (
            <path
              key={state.code}
              d={state.d}
              data-state={state.code}
              onMouseEnter={() => onHover(state.code)}
              onMouseLeave={() => onHover(null)}
              onClick={(event) => {
                if (tool === "place") return;
                event.stopPropagation();
                onStateClick(state.code);
              }}
              style={{ fill: fill(state.code) }}
              className={cn(
                "cursor-pointer stroke-white transition-[filter] duration-150 [stroke-width:1.2] hover:brightness-95",
                marked.includes(state.code) && "stroke-[var(--lux-accent)] [stroke-width:2.5]",
              )}
            />
          ))}
        </g>
        {/* State codes in ink on a white halo (white on dark area colours). */}
        <g aria-hidden="true" className="pointer-events-none">
          {usStates
            .filter((state) => !UNLABELLED.has(state.code))
            .map((state) => {
              const ink = labelInkFor(fill(state.code));
              return (
                <text
                  key={state.code}
                  x={state.c[0]}
                  y={state.c[1] + 4}
                  textAnchor="middle"
                  className="font-display text-[12.5px] font-semibold uppercase tracking-[0.12em] [paint-order:stroke] [stroke-linejoin:round] [stroke-width:3px]"
                  style={{
                    fill: ink,
                    fillOpacity: 0.82,
                    stroke: ink === "#ffffff" ? "rgb(16 28 54 / 0.4)" : "rgb(255 255 255 / 0.85)",
                  }}
                >
                  {state.code}
                </text>
              );
            })}
        </g>
        {areas.map((area) => {
          const [x, y] = areaLabelAt(area);
          const width = area.short.length * 9.5 + 40;
          return (
            <g
              key={area.id}
              transform={`translate(${x} ${y})`}
              className="cursor-pointer"
              onClick={(event) => {
                event.stopPropagation();
                onAreaClick(area.id);
              }}
            >
              <rect
                x={-width / 2}
                y={-15}
                width={width}
                height={30}
                rx={15}
                filter="url(#map-chip)"
                className="fill-white stroke-[rgb(16_28_54/0.12)]"
              />
              <circle
                cx={-width / 2 + 15}
                cy={0}
                r={5.5}
                fill={area.color}
                className="stroke-[rgb(16_28_54/0.18)]"
              />
              <text
                x={9}
                y={5}
                textAnchor="middle"
                className="pointer-events-none fill-[var(--lux-ink)] font-display text-[14.5px] font-bold uppercase tracking-[0.14em]"
              >
                {area.short}
              </text>
            </g>
          );
        })}
        {offices.map((item) => {
          const at = drag?.id === item.office.id ? drag.at : item.pin;
          const hq = isCorporate(item.office);
          return (
            <g
              key={item.office.id}
              className={cn(
                tool === "select" &&
                  (drag?.id === item.office.id ? "cursor-grabbing" : "cursor-grab"),
                !item.office.published && "opacity-50",
              )}
              onPointerDown={(event) => pinDown(event, item)}
              onPointerMove={pinMove}
              onPointerUp={(event) => pinUp(event, item)}
              onClick={(event) => event.stopPropagation()}
            >
              <title>{`${item.office.city}, ${item.office.state} — ${item.office.label}`}</title>
              <circle cx={at[0]} cy={at[1]} r={16} fill="transparent" />
              {hq ? (
                <rect
                  x={at[0] - 7.5}
                  y={at[1] - 7.5}
                  width={15}
                  height={15}
                  rx={3}
                  className={cn(
                    "stroke-white [stroke-width:2.5]",
                    item.moved ? "fill-white stroke-safety-red" : "fill-safety-red",
                  )}
                />
              ) : (
                <circle
                  cx={at[0]}
                  cy={at[1]}
                  r={7.5}
                  className={cn(
                    "stroke-white [stroke-width:2.5]",
                    item.moved ? "fill-white stroke-safety-red" : "fill-safety-red",
                  )}
                />
              )}
              <text
                x={at[0] + 14}
                y={at[1] + 5.5}
                className="pointer-events-none fill-[var(--lux-ink)] font-display text-[16px] font-bold uppercase tracking-[0.06em] [paint-order:stroke] [stroke-linejoin:round] [stroke-width:5px] [stroke:#ffffff]"
              >
                {item.office.city}
                {item.office.kind === "headquarters" ? (
                  <tspan dx={6} className="fill-safety-red text-[12px]">
                    HQ
                  </tspan>
                ) : null}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------ Mapbox engine -- */

/** Top padding that keeps the tool hint (two lines on phones) off the country. */
const HINT_ROOM = { narrow: 76, wide: 52 };

function MapboxEngine(props: EngineProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapbox = useMapbox(container, { cooperative: false, tone: "light" });
  const latest = useLatest(props);
  const ready = mapbox.status === "ready";

  useEffect(() => {
    if (mapbox.status !== "ready") return;
    const { map } = mapbox;
    // Room for the tool hint drawn over the top of small maps.
    const stopFitting = fitOnResize(map, HINT_ROOM);
    const handOff = latest.current.onFitReady;
    handOff?.(() => showAll(map, HINT_ROOM));
    trackHover(map, (state) => latest.current.onHover(state?.code ?? null));
    map.on("mouseenter", AREA_CHIP_LAYER, () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", AREA_CHIP_LAYER, () => {
      map.getCanvas().style.cursor = latest.current.tool === "place" ? "crosshair" : "";
    });
    map.on("click", (event) => {
      if (onMarker(event)) return;
      const chip = latest.current.tool === "place" ? null : areaChipAt(map, event.point);
      if (chip) {
        latest.current.onAreaClick(chip);
        return;
      }
      const code = stateAt(map, event.point);
      const now = latest.current;
      const at: LngLat = [event.lngLat.lng, event.lngLat.lat];
      if (now.tool === "place")
        now.onPlace({ pin: pointForLngLat(at, code ?? ""), lngLat: at, state: code });
      else if (code) now.onStateClick(code);
    });
    return () => {
      stopFitting();
      handOff?.(null);
    };
  }, [mapbox, latest]);

  useEffect(() => {
    if (mapbox.status !== "ready") return;
    paintAreas(mapbox.map, props.areas, null, props.marked, LIGHT_MAP.base);
  }, [mapbox, props.areas, props.marked]);

  useEffect(() => {
    if (mapbox.status !== "ready") return;
    mapbox.map.getCanvas().style.cursor = props.tool === "place" ? "crosshair" : "";
  }, [mapbox, props.tool]);

  const { offices, areas, tool } = props;
  // Area names: drawn in the map so they move clear of pins and each other.
  useEffect(() => {
    if (mapbox.status !== "ready") return;
    syncAreaChips(mapbox.map, areas, mapbox.states);
  }, [mapbox, areas]);

  useEffect(() => {
    if (mapbox.status !== "ready") return;
    const { map, gl } = mapbox;
    syncOfficeLabels(
      map,
      offices.map((item) => ({
        id: item.office.id,
        city: item.office.city,
        hq: item.office.kind === "headquarters",
        published: item.office.published,
        lngLat: item.lngLat,
      })),
    );
    const markers = offices.map((item) => {
      const { office } = item;
      const element = pinElement({
        label: `${office.city}, ${stateName(office.state)}: ${tool === "select" ? "drag to move, click to edit" : office.label}`,
        city: office.city,
        hq: isCorporate(office),
        badge: office.kind === "headquarters" ? "HQ" : null,
        side: office.labelSide,
      });
      // The name is drawn by the map (syncOfficeLabels); the pin is just the dot.
      element.classList.add("map-pin--bare");
      if (tool === "select") element.classList.add("map-pin--draggable");
      if (item.moved) element.classList.add("map-pin--ghost");
      if (!office.published) element.style.opacity = "0.55";
      let dragged = false;
      const marker = new gl.Marker({ element, draggable: tool === "select" })
        .setLngLat(item.lngLat)
        .addTo(map);
      marker.on("dragstart", () => {
        dragged = true;
        element.classList.add("map-pin--dragging");
      });
      marker.on("drag", () => {
        const { lng, lat } = marker.getLngLat();
        moveOfficeLabel(map, office.id, [lng, lat]);
      });
      marker.on("dragend", () => {
        element.classList.remove("map-pin--dragging");
        const { lng, lat } = marker.getLngLat();
        const code = stateAt(map, map.project([lng, lat]));
        const at: LngLat = [Math.round(lng * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5];
        latest.current.onPinMove(office.id, {
          pin: pointForLngLat(at, code ?? office.state),
          lngLat: at,
          droppedIn: code,
        });
        window.setTimeout(() => {
          dragged = false;
        }, 0);
      });
      element.addEventListener("click", () => {
        if (!dragged) latest.current.onPinClick(office.id);
      });
      return marker;
    });
    return () => markers.forEach((marker) => marker.remove());
  }, [mapbox, offices, tool, latest]);

  if (mapbox.status === "failed")
    return (
      <>
        <SvgEngine {...props} />
        <p className="absolute inset-x-3 top-3 z-[3] rounded-lg bg-amber-50 px-3 py-2 text-[0.76rem] text-amber-900 ring-1 ring-amber-200">
          Mapbox didn’t load, so this is the built-in map. Check that VITE_MAPBOX_TOKEN is a public
          (pk.) token and that its URL restrictions include this site.
        </p>
      </>
    );
  return (
    <>
      {!ready ? (
        <div className="absolute inset-0 grid place-items-center text-[0.8rem] text-slate-500">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Loading map…
          </span>
        </div>
      ) : null}
      <div ref={container} className="map-canvas absolute inset-0" />
    </>
  );
}

/* ---------------------------------------------- Office form pin picker -- */

/**
 * The office form's map: Mapbox with a draggable pin (click anywhere to move
 * it there) when configured, otherwise `fallback` (the SVG picker).
 */
export function OfficePinPicker({
  office,
  areas,
  onPlace,
  fallback,
  zoom,
}: {
  office: SiteOffice;
  areas: ServiceArea[];
  /** How close to show the pin when it's placed for you: street level for an exact address. */
  zoom?: number | undefined;
  onPlace: (place: { pin: MapPoint; lngLat: LngLat; state: string | null }) => void;
  fallback: ReactNode;
}) {
  const wanted = useMapboxWanted();
  const container = useRef<HTMLDivElement>(null);
  const mapbox = useMapbox(container, { enabled: wanted, tone: "light" });
  const latest = useLatest({ onPlace, office });
  const markerRef = useRef<{ setLngLat: (at: LngLat) => unknown } | null>(null);
  const labelRef = useRef<Element | null>(null);
  const at = officeLngLat(office);
  const atKey = at.join(",");

  // Keep the pin's label in step with the city being typed.
  useEffect(() => {
    const text = labelRef.current?.firstChild;
    if (text) text.textContent = office.city || "New office";
  }, [office.city, mapbox.status]);

  useEffect(() => {
    if (mapbox.status !== "ready") return;
    const { map, gl } = mapbox;
    const start = officeLngLat(latest.current.office);
    map.jumpTo({ center: start, zoom: latest.current.office.lngLat ? 10 : 5.5 });
    const element = pinElement({
      label: "Office pin: drag to move",
      city: latest.current.office.city || "New office",
      hq: isCorporate(latest.current.office),
      badge: latest.current.office.kind === "headquarters" ? "HQ" : null,
      side: "right",
    });
    element.classList.add("map-pin--draggable");
    labelRef.current = element.querySelector(".map-pin__label");
    const marker = new gl.Marker({ element, draggable: true }).setLngLat(start).addTo(map);
    markerRef.current = marker;
    const place = (lng: number, lat: number) => {
      const spot: LngLat = [Math.round(lng * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5];
      const code = stateAt(map, map.project(spot));
      latest.current.onPlace({
        pin: pointForLngLat(spot, code ?? latest.current.office.state),
        lngLat: spot,
        state: code,
      });
    };
    marker.on("dragend", () => {
      const { lng, lat } = marker.getLngLat();
      place(lng, lat);
    });
    map.on("click", (event) => {
      if (onMarker(event)) return;
      marker.setLngLat(event.lngLat);
      place(event.lngLat.lng, event.lngLat.lat);
    });
    return () => {
      marker.remove();
      markerRef.current = null;
    };
  }, [mapbox, latest]);

  // Follow changes made elsewhere (state picked, coordinates pasted, address found).
  useEffect(() => {
    if (mapbox.status !== "ready" || !markerRef.current) return;
    const { map } = mapbox;
    const spot = atKey.split(",").map(Number) as LngLat;
    markerRef.current.setLngLat(spot);
    if (zoom !== undefined && Math.abs(map.getZoom() - zoom) > 0.5) {
      map.easeTo({ center: spot, zoom, duration: 900 });
      return;
    }
    // Recentre when the pin lands near an edge, so it never sits half out of view.
    const point = map.project(spot);
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    const margin = 0.2;
    const nearEdge =
      point.x < width * margin ||
      point.x > width * (1 - margin) ||
      point.y < height * margin ||
      point.y > height * (1 - margin);
    if (nearEdge) map.easeTo({ center: spot });
  }, [mapbox, atKey, zoom]);

  useEffect(() => {
    if (mapbox.status !== "ready") return;
    paintAreas(mapbox.map, areas, null, office.state ? [office.state] : [], LIGHT_MAP.base);
  }, [mapbox, areas, office.state]);

  if (!wanted || mapbox.status === "failed") return <>{fallback}</>;
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#f4f6fa] ring-1 ring-slate-900/10">
      {mapbox.status !== "ready" ? (
        <div className="absolute inset-0 grid place-items-center text-[0.8rem] text-slate-500">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Loading map…
          </span>
        </div>
      ) : null}
      <div ref={container} className="map-canvas absolute inset-0" />
    </div>
  );
}
