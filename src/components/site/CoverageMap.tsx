/**
 * Interactive coverage map: the headquarters, offices and service areas from
 * /admin › Locations, with every other state in the nationwide-deployment
 * shade. Saves in the admin show here on the next refresh (see
 * ./locations/context).
 *
 * Every location is reachable three ways, on any device: tap its pin, tap a
 * state or area label, or pick it from the location list beside (or under)
 * the map. Each opens a contact card with the location's phone, email and the
 * 24/7 emergency line; only a location with a real street address (the
 * headquarters) offers directions. Nothing depends on hover.
 *
 * `layout="side"` puts the location list beside the map on large screens.
 * `layout="stacked"` always puts it under the map.
 */
import { Building2, ChevronLeft, ChevronRight, Earth, Siren } from "lucide-react";
import { ArrowUpRight, Mail, MapPin, Phone } from "@/components/site/icons";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { EMERGENCY_PHONE, EMERGENCY_TEL } from "@/data/contact";
import { US_MAP_VIEWBOX, usStates } from "@/data/us-map";
import {
  DEPLOY_FILL,
  MAP_HEIGHT,
  MAP_WIDTH,
  addressLines,
  areaForState,
  areaLabelAt,
  branchOffices,
  contactOf,
  directionsUrl,
  joinAnd,
  officesIn,
  servedStates,
  stateName,
  type MapPoint,
  type ServiceArea,
  type SiteOffice,
} from "@/lib/locations/model";
import { cn } from "@/lib/utils";
import { useLocations } from "./locations/context";
import { MapboxCoverage } from "./mapbox/MapboxCoverage";

/**
 * Rewrites a generated outline path (absolute "M…L…Z" at 0.1 precision) as
 * the same shape in relative coordinates, dropping zero-area specks. Same
 * drawing, roughly half the markup—this map is the largest thing in the
 * page's HTML.
 */
function compactPath(d: string): string {
  const num = (value: number) => {
    const text = (Math.round(value * 10) / 10).toString();
    return text.replace(/^(-?)0\./, "$1.");
  };
  const join = (values: number[]) =>
    values.reduce((out, value, index) => {
      const text = num(value);
      return out + (index && !text.startsWith("-") ? " " : "") + text;
    }, "");
  return (d.match(/M[^MZ]*Z?/g) ?? [])
    .map((part) => {
      const points = (part.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      const xy: [number, number][] = [];
      for (let i = 0; i + 1 < points.length; i += 2) {
        xy.push([Math.round(points[i]! * 10), Math.round(points[i + 1]! * 10)]);
      }
      if (xy.length < 3 || xy.every(([x, y]) => x === xy[0]![0] && y === xy[0]![1])) return "";
      const deltas: number[] = [];
      for (let i = 1; i < xy.length; i++) {
        deltas.push((xy[i]![0] - xy[i - 1]![0]) / 10, (xy[i]![1] - xy[i - 1]![1]) / 10);
      }
      return `M${join([xy[0]![0] / 10, xy[0]![1] / 10])}l${join(deltas)}${part.endsWith("Z") ? "z" : ""}`;
    })
    .join("");
}

const compactStates = usStates.map((state) => ({ ...state, d: compactPath(state.d) }));

const pct = ([x, y]: MapPoint) => ({ x: (x / MAP_WIDTH) * 100, y: (y / MAP_HEIGHT) * 100 });

/** The live locations with the lookups the map and lists need. */
function useMapData() {
  const { offices, areas } = useLocations();
  return useMemo(
    () => ({
      offices,
      areas,
      areaFor: (code: string) => areaForState(areas, code),
      officesOf: (area: ServiceArea) => officesIn(offices, area),
      fill: (id: string | null) =>
        (id ? areas.find((area) => area.id === id)?.color : undefined) ?? DEPLOY_FILL,
      served: servedStates(areas),
    }),
    [offices, areas],
  );
}

/* ------------------------------------------------------------ The map -- */

function mapLabel(offices: SiteOffice[], areas: ServiceArea[], served: string[]) {
  const hq = offices.find((office) => office.kind === "headquarters");
  const branches = branchOffices(offices);
  return `Map of RAS locations: ${hq ? `headquarters in ${hq.city}, ${stateName(hq.state)}; ` : ""}${branches.length ? `offices in ${joinAnd(branches.map((item) => `${item.city}, ${item.state}`))}; ` : ""}${areas.length} service areas covering ${served.length} states; and crews that deploy to all 50 states and OCONUS.`;
}

/** What the visitor has opened: an office, a regional team, or nothing. */
type Pick = { kind: "office"; id: string } | { kind: "region"; id: string } | null;

function MapCanvas({
  focus,
  pick,
  onPick,
}: {
  /** The highlighted regional team, if any. */
  focus: string | null;
  pick: Pick;
  onPick: (pick: Pick) => void;
}) {
  const { offices, areas, areaFor, served } = useMapData();
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const hovered = usStates.find((state) => state.code === hoveredState);
  const hoveredTeam = hovered ? areaFor(hovered.code) : undefined;
  const pickedOffice = pick?.kind === "office" ? pick.id : null;

  return (
    <div className="@container relative">
      <svg
        viewBox={US_MAP_VIEWBOX}
        className="block h-auto w-full"
        role="img"
        aria-label={mapLabel(offices, areas, served)}
      >
        {compactStates.map((state) => {
          const team = areaFor(state.code);
          const dimmed = focus !== null && team?.id !== focus;
          return (
            <path
              key={state.code}
              d={state.d}
              onMouseEnter={() => setHoveredState(state.code)}
              onMouseLeave={() => setHoveredState(null)}
              onClick={() =>
                onPick(
                  team && !(pick?.kind === "region" && pick.id === team.id)
                    ? { kind: "region", id: team.id }
                    : null,
                )
              }
              style={{ fill: team ? team.color : DEPLOY_FILL }}
              className={cn(
                "cursor-pointer stroke-navy-deep transition-[opacity,filter] duration-300 [stroke-width:1.2]",
                dimmed && "opacity-30",
                state.code === hoveredState && "brightness-125",
              )}
            >
              <title>{`${state.name} — ${team ? team.name : "nationwide deployment"}`}</title>
            </path>
          );
        })}
      </svg>

      {/* Region names (tap to open the regional team) */}
      {areas.map((region) => {
        const { x, y } = pct(areaLabelAt(region));
        return (
          <button
            key={region.id}
            type="button"
            onClick={() => onPick({ kind: "region", id: region.id })}
            aria-label={`${region.name}: contact details`}
            className={cn(
              "absolute inline-flex min-h-6 -translate-x-1/2 -translate-y-1/2 items-center gap-[0.35em] whitespace-nowrap rounded-full bg-navy-deep/85 px-[0.6em] py-[0.3em] font-display text-[clamp(0.62rem,1.6cqw,0.86rem)] font-semibold uppercase leading-none tracking-[0.08em] text-white ring-1 ring-white/15 transition-[opacity,background-color] duration-300 hover:bg-navy-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
              focus !== null && focus !== region.id && "opacity-30",
            )}
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <span className="size-[0.7em] rounded-full" style={{ background: region.color }} />
            {region.short}
          </button>
        );
      })}

      {/* Offices: each pin is a button with a finger-sized hit area */}
      {offices.map((item) => {
        const { x, y } = pct(item.pin);
        const hq = item.kind === "headquarters";
        const on = pickedOffice === item.id;
        const side = item.labelSide;
        return (
          <span key={item.id}>
            {hq ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute size-[clamp(0.8rem,2.2cqw,1.25rem)] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-safety-red/35 motion-reduce:animate-none"
                style={{ left: `${x}%`, top: `${y}%` }}
              />
            ) : null}
            <button
              type="button"
              onClick={() => onPick(on ? null : { kind: "office", id: item.id })}
              aria-label={`${item.city}, ${stateName(item.state)} — ${item.label}: contact details`}
              aria-pressed={on}
              className="group absolute z-[2] grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-none sm:size-11"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "bg-safety-red shadow-[0_2px_6px_rgb(0_0_0/0.45)] ring-2 transition-transform duration-200 group-hover:scale-125 group-focus-visible:ring-4",
                  hq
                    ? "size-[clamp(0.5rem,1.3cqw,0.75rem)] rounded-[2px]"
                    : "size-[clamp(0.45rem,1.15cqw,0.68rem)] rounded-full",
                  on ? "scale-150 ring-white" : "ring-white",
                )}
              />
            </button>
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute whitespace-nowrap font-display text-[clamp(0.52rem,1.5cqw,0.82rem)] font-semibold uppercase leading-none tracking-[0.08em] text-white [text-shadow:0_1px_2px_#0f1830,0_0_6px_#0f1830,0_0_10px_#0f1830]",
                side === "below" || side === "above" ? "-translate-x-1/2" : "-translate-y-1/2",
                side === "above" && "-translate-y-full",
              )}
              style={
                side === "left"
                  ? { right: `calc(${100 - x}% + 0.8em)`, top: `${y}%` }
                  : side === "right"
                    ? { left: `calc(${x}% + 0.8em)`, top: `${y}%` }
                    : side === "above"
                      ? { left: `${x}%`, top: `calc(${y}% - 0.95em)` }
                      : { left: `${x}%`, top: `calc(${y}% + 0.95em)` }
              }
            >
              {item.city}
              {hq ? (
                <span className="ml-[0.35em] rounded-[3px] bg-safety-red px-[0.35em] py-[0.15em] [text-shadow:none]">
                  HQ
                </span>
              ) : null}
            </span>
          </span>
        );
      })}

      {/* OCONUS */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[3%] right-[1.5%] inline-flex items-center gap-[0.4em] rounded-full border border-white/25 bg-navy-deep/80 px-[0.7em] py-[0.35em] font-display text-[clamp(0.5rem,1.4cqw,0.74rem)] font-semibold uppercase leading-none tracking-[0.12em] text-white"
      >
        <Earth className="size-[1.1em]" /> + OCONUS
      </span>

      {hovered ? (
        <span
          className="pointer-events-none absolute z-10 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-white px-2.5 py-1.5 font-display text-[0.86rem] font-semibold uppercase tracking-[0.1em] text-navy-deep shadow-card [@media(hover:hover)]:block"
          style={{
            left: `${pct(hovered.c).x}%`,
            top: `calc(${pct(hovered.c).y}% - 0.75rem)`,
          }}
        >
          {hovered.name}
          <span className="ml-1.5 text-brand">
            {hoveredTeam ? `· ${hoveredTeam.short} regional team` : "· Nationwide deployment"}
          </span>
        </span>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------- Location panel -- */

function Swatch({ color, className }: { color: string | null; className?: string | undefined }) {
  return (
    <span
      className={cn("size-3 shrink-0 rounded-[3px]", !color && "ring-1 ring-white/40", className)}
      style={{ background: color ?? DEPLOY_FILL }}
      aria-hidden="true"
    />
  );
}

/** One-tap contact actions: call, email, the 24/7 line and (street addresses only) directions. */
function ContactActions({
  phone,
  tel,
  email,
  directions,
}: {
  phone: string;
  tel: string;
  email: string;
  directions?: string | undefined;
}) {
  const row =
    "flex min-h-11 items-center gap-3 rounded-md px-3 transition-colors hover:bg-white/[0.07] focus-visible:bg-white/[0.07] focus-visible:outline-none";
  const label =
    "block font-display text-[0.74rem] font-semibold uppercase tracking-[0.16em] text-on-dark/70";
  return (
    <ul className="-mx-3 mt-3 space-y-0.5">
      <li>
        <a href={tel} className={row}>
          <Phone className="size-4 shrink-0 text-mist" aria-hidden="true" />
          <span className="min-w-0">
            <span className={label}>Office · POC</span>
            <span className="block font-semibold text-on-dark">{phone}</span>
          </span>
        </a>
      </li>
      <li>
        <a href={`mailto:${email}`} className={row}>
          <Mail className="size-4 shrink-0 text-mist" aria-hidden="true" />
          <span className="min-w-0">
            <span className={label}>Email</span>
            <span className="block break-all text-[0.92rem] font-semibold text-on-dark">
              {email}
            </span>
          </span>
        </a>
      </li>
      <li>
        <a href={EMERGENCY_TEL} className={row}>
          <Siren className="size-4 shrink-0 text-safety-red" aria-hidden="true" />
          <span className="min-w-0">
            <span className={label}>24/7 emergency</span>
            <span className="block font-semibold text-on-dark">{EMERGENCY_PHONE}</span>
          </span>
        </a>
      </li>
      {directions ? (
        <li>
          <a href={directions} target="_blank" rel="noreferrer" className={row}>
            <MapPin className="size-4 shrink-0 text-mist" aria-hidden="true" />
            <span className="flex-1 font-semibold text-on-dark">Directions</span>
            <ArrowUpRight className="size-3.5 text-on-dark/70" aria-hidden="true" />
          </a>
        </li>
      ) : null}
    </ul>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-1.5 flex min-h-9 w-fit items-center gap-1 rounded-sm px-1.5 font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-on-dark/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <ChevronLeft className="size-4" aria-hidden="true" /> All locations
    </button>
  );
}

function OfficeCard({ office, onPick }: { office: SiteOffice; onPick: (pick: Pick) => void }) {
  const { areas } = useMapData();
  const team = areas.find((region) => region.id === office.areaId);
  const hq = office.kind === "headquarters";
  const contact = contactOf(office);
  return (
    <div>
      <BackButton onClick={() => onPick(null)} />
      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-safety-red px-2.5 py-1 font-display text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-white">
        {hq ? <Building2 className="size-3" aria-hidden="true" /> : null}
        {office.label}
      </p>
      <h3 className="mt-2 font-display text-[1.5rem] font-semibold uppercase leading-none tracking-[0.02em] text-white">
        {office.city}, {office.state}
      </h3>
      {office.street ? (
        <address className="mt-2 text-[0.95rem] not-italic leading-snug text-on-dark/85">
          {addressLines(office).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
      ) : null}
      {team ? (
        <button
          type="button"
          onClick={() => onPick({ kind: "region", id: team.id })}
          className="mt-2 flex items-start gap-2 text-left text-[0.92rem] leading-snug text-on-dark/80 hover:text-white"
        >
          <Swatch color={team.color} className="mt-0.5" />
          <span>
            {team.name}: {team.states.map(stateName).join(", ")}
          </span>
        </button>
      ) : null}
      <ContactActions
        phone={contact.phone}
        tel={contact.tel}
        email={contact.email}
        directions={directionsUrl(office)}
      />
    </div>
  );
}

function RegionCard({ region, onPick }: { region: ServiceArea; onPick: (pick: Pick) => void }) {
  const { officesOf } = useMapData();
  const here = officesOf(region);
  const contact = contactOf(region);
  return (
    <div>
      <BackButton onClick={() => onPick(null)} />
      <p className="mt-2 flex items-center gap-2 font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-mist">
        <Swatch color={region.color} /> Service area
      </p>
      <h3 className="mt-1.5 font-display text-[1.5rem] font-semibold uppercase leading-none tracking-[0.02em] text-white">
        {region.name}
      </h3>
      <p className="mt-2 text-[0.92rem] leading-snug text-on-dark/85">
        <span className="font-semibold text-white">
          Serves {region.states.length} state{region.states.length === 1 ? "" : "s"}:
        </span>{" "}
        {region.states.map(stateName).join(", ")}
      </p>
      {here.length ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {here.map((office) => (
            <button
              key={office.id}
              type="button"
              onClick={() => onPick({ kind: "office", id: office.id })}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/20 px-2.5 text-[0.88rem] font-semibold text-on-dark transition-colors hover:border-white/50 hover:bg-white/5"
            >
              <MapPin className="size-3.5 text-safety-red" aria-hidden="true" />
              {office.city}, {office.state}
              {office.kind === "headquarters" ? " (HQ)" : ""}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[0.88rem] text-on-dark/70">
          Crews deploy from our nearest office; call the regional line to dispatch.
        </p>
      )}
      <ContactActions phone={contact.phone} tel={contact.tel} email={contact.email} />
    </div>
  );
}

/** Every location as a tappable row: offices first, then teams without an office. */
function LocationList({
  onPick,
  onPreview,
}: {
  onPick: (pick: Pick) => void;
  onPreview: (region: string | null) => void;
}) {
  const { offices, areas, officesOf } = useMapData();
  const teamsWithoutOffice = areas.filter((region) => !officesOf(region).length);
  const row =
    "flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.08] focus-visible:outline-none sm:px-5";
  return (
    <div>
      <p className="px-4 pb-1.5 pt-3 font-display text-[0.78rem] font-semibold uppercase tracking-[0.18em] text-mist sm:px-5">
        Locations · tap for contacts
      </p>
      <ul className="divide-y divide-white/10 border-y border-white/10">
        {offices.map((office) => (
          <li key={office.id}>
            <button
              type="button"
              onClick={() => onPick({ kind: "office", id: office.id })}
              onMouseEnter={() => onPreview(office.areaId || null)}
              onMouseLeave={() => onPreview(null)}
              className={row}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "shrink-0 bg-safety-red ring-2 ring-white",
                  office.kind === "headquarters" ? "size-2.5 rounded-[2px]" : "size-2 rounded-full",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[1.04rem] font-semibold uppercase leading-tight tracking-[0.05em] text-white">
                  {office.city}, {office.state}
                </span>
                <span className="block text-[0.86rem] leading-tight text-on-dark/75">
                  {office.label}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-on-dark/60" aria-hidden="true" />
            </button>
          </li>
        ))}
        {teamsWithoutOffice.map((region) => (
          <li key={region.id}>
            <button
              type="button"
              onClick={() => onPick({ kind: "region", id: region.id })}
              onMouseEnter={() => onPreview(region.id)}
              onMouseLeave={() => onPreview(null)}
              className={row}
            >
              <Swatch color={region.color} />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[1.04rem] font-semibold uppercase leading-tight tracking-[0.05em] text-white">
                  {region.name}
                </span>
                <span className="block text-[0.86rem] leading-tight text-on-dark/75">
                  Serves {region.states.join(", ")}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-on-dark/60" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2.5 px-4 py-3 text-[0.88rem] leading-snug text-on-dark/75 sm:px-5">
        <Swatch color={null} className="mt-0.5" />
        <span>
          <span className="font-semibold text-white">Nationwide deployment:</span> all 50 states +
          OCONUS, mobilized from any office.
        </span>
      </p>
    </div>
  );
}

function LocationPanel({
  pick,
  onPick,
  onPreview,
}: {
  pick: Pick;
  onPick: (pick: Pick) => void;
  onPreview: (region: string | null) => void;
}) {
  const { offices, areas } = useMapData();
  const office = pick?.kind === "office" ? offices.find((item) => item.id === pick.id) : undefined;
  const region = pick?.kind === "region" ? areas.find((item) => item.id === pick.id) : undefined;
  return (
    <div aria-live="polite">
      {office ? (
        <div className="px-4 py-3 sm:px-5">
          <OfficeCard office={office} onPick={onPick} />
        </div>
      ) : region ? (
        <div className="px-4 py-3 sm:px-5">
          <RegionCard region={region} onPick={onPick} />
        </div>
      ) : (
        <LocationList onPick={onPick} onPreview={onPreview} />
      )}
    </div>
  );
}

/* -------------------------------------------------------------- Panel -- */

export function CoveragePanel({
  layout = "stacked",
  fit = false,
  footer,
  className,
}: {
  layout?: "side" | "stacked";
  /**
   * Desktop: fill the parent's height, map beside the details, with the map
   * scaled to fit so nothing scrolls (the /admin › Locations preview).
   */
  fit?: boolean;
  /** Extra row under the map. */
  footer?: ReactNode;
  className?: string;
}) {
  const [pick, setPick] = useState<Pick>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const fromMap = useRef(false);
  const side = layout === "side" || fit;
  const { offices, areas, served } = useMapData();
  const branchCount = branchOffices(offices).length;

  const pickedRegion =
    pick?.kind === "region"
      ? pick.id
      : pick?.kind === "office"
        ? offices.find((item) => item.id === pick.id)?.areaId || null
        : null;
  const focus = preview ?? pickedRegion;

  // A tap on the map opens the card under it on phones: bring it into view.
  useEffect(() => {
    if (!fromMap.current || !pick) return;
    fromMap.current = false;
    const panel = panelRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    if (rect.top > window.innerHeight - 120 || rect.bottom < 0) {
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [pick]);

  const pickFromMap = (next: Pick) => {
    fromMap.current = true;
    setPreview(null);
    setPick(next);
  };

  return (
    <div
      className={cn(
        "surface-dark relative isolate flex flex-col overflow-hidden rounded-xl bg-navy-deep text-on-dark shadow-[0_40px_80px_-50px_rgb(5_10_25/0.9)]",
        fit && "lg:h-full lg:min-h-0",
        className,
      )}
    >
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_40%_45%,rgb(91_127_196/0.18),transparent_65%)]"
        aria-hidden="true"
      />

      {/* Summary + pin legend */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-white/10 px-4 py-3 sm:px-5">
        <p className="font-display text-[0.86rem] font-semibold uppercase tracking-[0.16em] text-on-dark">
          HQ + {branchCount} field office{branchCount === 1 ? "" : "s"} · {areas.length} regional
          team{areas.length === 1 ? "" : "s"} · <span className="text-mist">Nationwide</span>
        </p>
        <ul className="flex items-center gap-4 font-display text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-on-dark/85">
          <li className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-[2px] bg-safety-red ring-2 ring-white"
              aria-hidden="true"
            />
            Headquarters
          </li>
          <li className="flex items-center gap-1.5">
            <span
              className="size-2 rounded-full bg-safety-red ring-2 ring-white"
              aria-hidden="true"
            />
            Field office
          </li>
        </ul>
      </div>

      <div
        className={cn(
          "flex-1",
          side && "lg:grid lg:grid-cols-[minmax(0,1fr)_19rem]",
          fit &&
            "lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_17rem] 2xl:grid-cols-[minmax(0,1fr)_19rem]",
        )}
      >
        <div
          className={cn(
            "flex min-w-0 flex-col justify-center px-2 py-3 sm:px-5 sm:py-4",
            fit && "lg:min-h-0 lg:items-center lg:[container-type:size]",
          )}
        >
          {/* Side by side, the map is capped by the screen height (at its 8:5
              shape) so the whole panel is in view without scrolling. */}
          <div
            className={cn(
              "w-full",
              side && !fit && "mx-auto lg:max-w-[max(30rem,calc((100svh-15rem)*1.6))]",
              // The largest 8:5 map that fits the box, so the whole country shows.
              fit && "lg:w-[min(100cqw,calc(100cqh*1.6))]",
            )}
          >
            <MapboxCoverage
              offices={offices}
              areas={areas}
              focus={focus}
              pick={pick}
              onPick={pickFromMap}
              label={mapLabel(offices, areas, served)}
              fallback={<MapCanvas focus={focus} pick={pick} onPick={pickFromMap} />}
            />
          </div>
          <p
            className={cn(
              "mt-2 hidden text-center text-[0.82rem] text-on-dark/60 sm:block",
              fit && "lg:hidden",
            )}
          >
            Select a pin, region or state for contact details.
          </p>
        </div>
        <div
          ref={panelRef}
          className={cn(
            "scroll-mb-4 border-t border-white/10",
            side && "lg:flex lg:flex-col lg:justify-center lg:border-l lg:border-t-0",
            fit && "lg:min-h-0 lg:justify-start lg:overflow-y-auto",
          )}
        >
          <LocationPanel pick={pick} onPick={setPick} onPreview={setPreview} />
        </div>
      </div>

      {footer ? <div className="border-t border-white/10">{footer}</div> : null}
    </div>
  );
}

/* ------------------------------------------------- Location directory -- */

/**
 * Every RAS location as a plain card with its POC phone and email visible at a
 * glance—no interaction needed, readable by search engines and AI assistants.
 * Headquarters, the field offices, then the regional teams without a field
 * office.
 */
export function LocationDirectory({ className }: { className?: string }) {
  const { offices, areas, officesOf } = useMapData();
  const teamsWithoutOffice = areas.filter((region) => !officesOf(region).length);
  const cards = [
    ...offices.map((office) => {
      const area = areas.find((region) => region.id === office.areaId);
      return {
        key: office.id,
        eyebrow: office.label,
        title: `${office.city}, ${office.state}`,
        lines: office.street
          ? addressLines(office)
          : area
            ? [`Serves the ${area.short} region`]
            : [],
        hq: office.kind === "headquarters",
        href: directionsUrl(office),
        ...contactOf(office),
      };
    }),
    ...teamsWithoutOffice.map((region) => ({
      key: region.id,
      eyebrow: "Regional team",
      title: region.name,
      lines: [`Serves ${region.states.map(stateName).join(", ")}`],
      hq: false,
      href: undefined as string | undefined,
      ...contactOf(region),
    })),
  ];
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {cards.map((card) => (
        <li
          key={card.key}
          className={cn(
            "flex flex-col rounded-lg border bg-card p-4",
            card.hq ? "border-brand/40 shadow-[inset_3px_0_0_var(--safety-red)]" : "border-border",
          )}
        >
          <p className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-brand">
            {card.eyebrow}
          </p>
          <h3 className="mt-1 font-display text-[1.12rem] font-semibold uppercase leading-tight tracking-[0.03em] text-brand-ink">
            {card.title}
          </h3>
          <p className="mt-1 text-[0.92rem] leading-snug text-muted-foreground">
            {card.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
          <div className="mt-auto space-y-0.5 pt-3 text-[0.95rem]">
            <a
              href={card.tel}
              className="flex min-h-8 items-center gap-2 font-semibold text-brand-ink hover:text-brand"
            >
              <Phone className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
              {card.phone}
            </a>
            <a
              href={`mailto:${card.email}`}
              className="flex min-h-8 items-center gap-2 break-all text-foreground hover:text-brand"
            >
              <Mail className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
              {card.email}
            </a>
            {card.href ? (
              <a
                href={card.href}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-8 items-center gap-2 font-display text-[0.82rem] font-semibold uppercase tracking-[0.14em] text-brand hover:text-brand-ink"
              >
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                Directions
                <ArrowUpRight className="size-3" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </li>
      ))}
      <li className="flex flex-col rounded-lg border border-border bg-tint p-4">
        <p className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-brand">
          Nationwide deployment
        </p>
        <h3 className="mt-1 font-display text-[1.12rem] font-semibold uppercase leading-tight tracking-[0.03em] text-brand-ink">
          All 50 states + OCONUS
        </h3>
        <p className="mt-1 text-[0.92rem] leading-snug text-muted-foreground">
          Labor, equipment and resources mobilize from any office—including remote, contingency and
          expeditionary support.
        </p>
        <a
          href={EMERGENCY_TEL}
          className="mt-auto flex min-h-8 items-center gap-2 pt-3 text-[0.95rem] font-semibold text-safety-red hover:text-safety-red-hover"
        >
          <Siren className="size-3.5 shrink-0" aria-hidden="true" />
          24/7: {EMERGENCY_PHONE}
        </a>
      </li>
    </ul>
  );
}
