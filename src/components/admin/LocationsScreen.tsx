/**
 * /admin › Locations: the headquarters, offices and service areas behind
 * every map and location list on the site (Why Choose Us, Contact, Careers,
 * the location FAQs, Google structured data and llms.txt).
 *
 * A save writes the database and the website follows on its own: this tab's
 * preview updates at once, other open site tabs in this browser refresh
 * immediately, and every visitor gets it on their next page load (or within
 * 30 seconds on a page that's already open). No redeploy.
 */
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  Clock3,
  Crosshair,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";

import { CoveragePanel } from "@/components/site/CoverageMap";
import { LocationsPreview } from "@/components/site/locations/context";
import { CONTACT_EMAIL, OFFICE_PHONE } from "@/data/contact";
import { US_MAP_VIEWBOX, usStates } from "@/data/us-map";
import { LIGHT_MAP } from "@/lib/mapbox";
import {
  AREA_COLORS,
  LABEL_SIDES,
  STATE_CODES,
  areaForState,
  areaLabelAt,
  areaProblems,
  blankArea,
  blankOffice,
  clampPoint,
  directionsUrl,
  isCorporate,
  officeProblems,
  parseLatLng,
  pointForLngLat,
  projectLatLng,
  unprojectPoint,
  type LngLat,
  stateAnchor,
  stateName,
  type LabelSide,
  type LocationSet,
  type MapPoint,
  type PublicLocations,
  type ServiceArea,
  type SiteOffice,
} from "@/lib/locations/model";
import { describePoint, locateOffice, type GeoMatch } from "@/lib/geo-api";
import { cn } from "@/lib/utils";
import { useEditorName } from "./credentials-data";
import { LocationsMapEditor, OfficePinPicker, type OfficeDraft } from "./LocationsMap";
import {
  Button,
  Drawer,
  DrawerFooter,
  Empty,
  Field,
  Fill,
  FormSection,
  Loading,
  PageHeader,
  Panel,
  Pill,
  Screen,
  Segmented,
  SwitchRow,
  Tabs,
  inputClass,
  timeAgo,
} from "./kit";
import {
  SaveProblem,
  problemText,
  useAdminLocations,
  useLocationActions,
  type AdminLocations,
} from "./locations-data";

type Editing =
  | { kind: "office"; item: SiteOffice | null; draft?: OfficeDraft }
  | { kind: "area"; item: ServiceArea | null }
  | null;
type MapView = "edit" | "preview";
type Tab = "offices" | "areas" | "history";
type Actions = ReturnType<typeof useLocationActions>;

const SORTED_STATES = [...STATE_CODES].sort((a, b) => stateName(a).localeCompare(stateName(b)));

export function LocationsScreen({ startNew }: { startNew?: "office" | "area" | undefined }) {
  const { data, isLoading, error, refetch } = useAdminLocations();
  const [actor] = useEditorName();
  const actions = useLocationActions(actor);
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("offices");
  const [editing, setEditing] = useState<Editing>(null);
  const [showHidden, setShowHidden] = useState<"live" | "all">("live");
  const [mapView, setMapView] = useState<MapView>("edit");
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const say = (text: string, isError = false) => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, error: isError });
    toastTimer.current = window.setTimeout(() => setToast(null), isError ? 9000 : 5000);
  };
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // ?new=office / ?new=area (Create menu, command palette) opens a blank form.
  const openedNew = useRef(false);
  useEffect(() => {
    if (!startNew || !data || openedNew.current) return;
    openedNew.current = true;
    setEditing({ kind: startNew, item: null });
    setTab(startNew === "area" ? "areas" : "offices");
    void navigate({ to: "/admin/locations", search: {}, replace: true });
  }, [startNew, data, navigate]);

  const preview = useMemo<PublicLocations | null>(() => {
    if (!data) return null;
    const offices = showHidden === "all" ? data.offices : data.offices.filter((o) => o.published);
    const areas = showHidden === "all" ? data.areas : data.areas.filter((a) => a.published);
    const areaIds = new Set(areas.map((area) => area.id));
    return {
      offices: offices.map((office) => ({
        ...office,
        areaId: areaIds.has(office.areaId) ? office.areaId : "",
      })),
      areas,
      version: data.version,
      updatedAt: data.updatedAt,
      status: "live",
    };
  }, [data, showHidden]);

  if (isLoading) return <Loading label="Loading locations…" />;
  if (error || !data || !preview)
    return (
      <Screen>
        <PageHeader title="Locations" />
        <Empty title="Couldn’t load locations" icon={<AlertTriangle className="size-5" />}>
          {problemText(error)}{" "}
          <button
            type="button"
            className="font-medium text-brand underline"
            onClick={() => void refetch()}
          >
            Try again
          </button>
        </Empty>
      </Screen>
    );

  const move = (kind: "offices" | "areas", id: string, by: -1 | 1) => {
    const ids = (kind === "offices" ? data.offices : data.areas).map((item) => item.id);
    const from = ids.indexOf(id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to]!, ids[from]!];
    actions.reorder.mutate(
      { kind, ids },
      { onError: (cause) => say(`Couldn’t reorder: ${problemText(cause)}`, true) },
    );
  };

  const publish = (kind: "offices" | "areas", id: string, published: boolean, name: string) =>
    actions.publish.mutate(
      { kind, id, published },
      {
        onSuccess: () =>
          say(published ? `${name} is now on the website` : `${name} is hidden from the website`),
        onError: (cause) => say(problemText(cause), true),
      },
    );

  const removeOffice = (office: SiteOffice) => {
    if (
      !window.confirm(
        `Delete ${office.city}, ${office.state}? Its pin disappears from every map on the website.`,
      )
    )
      return false;
    actions.deleteOffice.mutate(office.id, {
      onSuccess: () => say(`Deleted ${office.city}, ${office.state}`),
      onError: (cause) => say(problemText(cause), true),
    });
    return true;
  };

  const removeArea = (area: ServiceArea) => {
    const inside = data.offices.filter((office) => office.areaId === area.id).length;
    if (
      !window.confirm(
        `Delete the ${area.name}? Its ${area.states.length} state${area.states.length === 1 ? "" : "s"} go back to “nationwide deployment”${inside ? ` and ${inside} office${inside === 1 ? "" : "s"} lose${inside === 1 ? "s" : ""} their area` : ""}.`,
      )
    )
      return false;
    actions.deleteArea.mutate(area.id, {
      onSuccess: () => say(`Deleted the ${area.name}`),
      onError: (cause) => say(problemText(cause), true),
    });
    return true;
  };

  const busy = actions.reorder.isPending || actions.publish.isPending;

  return (
    <Screen>
      <PageHeader
        title="Locations"
        description="Headquarters, offices and service areas. Changes show on every map on the website within seconds."
        actions={
          <>
            <Button variant="secondary" onClick={() => setEditing({ kind: "area", item: null })}>
              <MapPinned className="size-4" /> Add service area
            </Button>
            <Button onClick={() => setEditing({ kind: "office", item: null })}>
              <Plus className="size-4" /> Add office
            </Button>
          </>
        }
      />

      <StorageNote data={data} />

      <Fill className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_25rem]">
        <Panel
          fill
          flush
          title={mapView === "edit" ? "Map editor" : "Website preview"}
          subtitle={
            mapView === "edit"
              ? "Move pins, add offices and assign states right on the map."
              : "The map visitors see. Click pins and areas to check the details."
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              {mapView === "preview" ? (
                <Segmented
                  label="Preview"
                  value={showHidden}
                  onChange={setShowHidden}
                  options={[
                    { value: "live", label: "On the website" },
                    { value: "all", label: "Include hidden" },
                  ]}
                />
              ) : null}
              <Segmented
                label="Map view"
                value={mapView}
                onChange={setMapView}
                options={[
                  { value: "edit", label: "Edit map" },
                  { value: "preview", label: "Website preview" },
                ]}
              />
            </div>
          }
          bodyClassName={cn(
            "flex flex-col lg:overflow-hidden",
            mapView === "preview" && "gap-3 bg-slate-50/60 p-3 sm:p-4",
          )}
        >
          {mapView === "edit" ? (
            <LocationsMapEditor
              data={data}
              actions={actions}
              say={say}
              onEditOffice={(office) => setEditing({ kind: "office", item: office })}
              onEditArea={(area) => setEditing({ kind: "area", item: area })}
              onNewOffice={(draft) => setEditing({ kind: "office", item: null, draft })}
            />
          ) : (
            <>
              <LocationsPreview value={preview}>
                <CoveragePanel fit className="lg:min-h-0 lg:flex-1" />
              </LocationsPreview>
              <p className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-[0.76rem] text-slate-500">
                <span>Appears on</span>
                {[
                  ["Why Choose Us", "/why-choose-us#coverage"],
                  ["Contact", "/contact"],
                  ["Careers", "/careers"],
                ].map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                  >
                    {label} <ExternalLink className="size-3" />
                  </a>
                ))}
                <span>plus the location FAQs, Google business data and llms.txt.</span>
              </p>
            </>
          )}
        </Panel>

        <Panel
          fill
          flush
          title={
            <Tabs
              label="Locations"
              value={tab}
              onChange={setTab}
              className="-mb-2.5 border-b-0"
              tabs={[
                { value: "offices", label: "Offices", count: data.offices.length },
                { value: "areas", label: "Service areas", count: data.areas.length },
                { value: "history", label: "History" },
              ]}
            />
          }
        >
          {tab === "offices" ? (
            <ul className="divide-y divide-slate-100">
              {data.offices.map((office, index) => {
                const area = data.areas.find((item) => item.id === office.areaId);
                const isHq = office.kind === "headquarters";
                const corporate = isCorporate(office);
                return (
                  <ListRow
                    key={office.id}
                    onEdit={() => setEditing({ kind: "office", item: office })}
                    marker={
                      <span
                        className={cn(
                          "grid size-9 place-items-center rounded-lg",
                          corporate
                            ? "bg-safety-red/10 text-safety-red"
                            : "bg-slate-100 text-slate-500",
                        )}
                      >
                        {corporate ? (
                          <Building2 className="size-4" />
                        ) : (
                          <MapPin className="size-4" />
                        )}
                      </span>
                    }
                    title={`${office.city}, ${office.state}`}
                    badges={
                      <>
                        {isHq ? <Pill tone="red">HQ</Pill> : null}
                        {office.kind === "corporate" ? <Pill tone="red">Corporate</Pill> : null}
                        {!office.published ? <Pill tone="amber">Hidden</Pill> : null}
                      </>
                    }
                    meta={
                      <>
                        {area ? (
                          <span
                            className="mr-1.5 inline-block size-2 rounded-full align-middle"
                            style={{ background: area.color }}
                          />
                        ) : null}
                        {[office.label, area?.short, directionsUrl(office) ? "Directions" : ""]
                          .filter(Boolean)
                          .join(" · ")}
                      </>
                    }
                    published={office.published}
                    lockPublished={isHq}
                    onPublish={(value) =>
                      publish("offices", office.id, value, `${office.city}, ${office.state}`)
                    }
                    onUp={index > 0 ? () => move("offices", office.id, -1) : undefined}
                    onDown={
                      index < data.offices.length - 1
                        ? () => move("offices", office.id, 1)
                        : undefined
                    }
                    onDelete={isHq ? undefined : () => removeOffice(office)}
                    busy={busy}
                  />
                );
              })}
              <AddRow
                label="Add an office"
                onClick={() => setEditing({ kind: "office", item: null })}
              />
            </ul>
          ) : tab === "areas" ? (
            <ul className="divide-y divide-slate-100">
              {data.areas.map((area, index) => {
                const inside = data.offices.filter((office) => office.areaId === area.id).length;
                return (
                  <ListRow
                    key={area.id}
                    onEdit={() => setEditing({ kind: "area", item: area })}
                    marker={
                      <span
                        className="grid size-9 place-items-center rounded-lg text-[0.7rem] font-bold uppercase text-navy-deep"
                        style={{ background: area.color }}
                      >
                        {area.short.slice(0, 2)}
                      </span>
                    }
                    title={area.name}
                    badges={!area.published ? <Pill tone="amber">Hidden</Pill> : null}
                    meta={`${area.states.length} state${area.states.length === 1 ? "" : "s"} · ${inside} office${inside === 1 ? "" : "s"} · ${area.states.slice(0, 6).join(", ")}${area.states.length > 6 ? "…" : ""}`}
                    published={area.published}
                    onPublish={(value) => publish("areas", area.id, value, area.name)}
                    onUp={index > 0 ? () => move("areas", area.id, -1) : undefined}
                    onDown={
                      index < data.areas.length - 1 ? () => move("areas", area.id, 1) : undefined
                    }
                    onDelete={() => removeArea(area)}
                    busy={busy}
                  />
                );
              })}
              <AddRow
                label="Add a service area"
                onClick={() => setEditing({ kind: "area", item: null })}
              />
            </ul>
          ) : data.history.length ? (
            <ol className="divide-y divide-slate-100">
              {data.history.map((entry) => (
                <li key={`${entry.at}-${entry.summary}`} className="flex gap-3 px-4 py-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand/60" />
                  <span className="min-w-0">
                    <span className="block text-[0.84rem] text-slate-800">{entry.summary}</span>
                    <span className="text-[0.74rem] text-slate-500">
                      {entry.by} ·{" "}
                      <time dateTime={entry.at} title={new Date(entry.at).toLocaleString()}>
                        {timeAgo(entry.at)}
                      </time>
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="p-4">
              <Empty title="No changes yet" icon={<Clock3 className="size-5" />}>
                Every add, edit, hide and delete is listed here with who made it.
              </Empty>
            </div>
          )}
        </Panel>
      </Fill>

      {editing?.kind === "office" ? (
        <OfficeEditor
          key={editing.item?.id ?? `new-office-${editing.draft?.pin.join(",") ?? ""}`}
          item={editing.item}
          draft={editing.draft}
          set={data}
          actions={actions}
          onClose={() => setEditing(null)}
          onSaved={say}
          onDelete={removeOffice}
        />
      ) : null}
      {editing?.kind === "area" ? (
        <AreaEditor
          key={editing.item?.id ?? "new-area"}
          item={editing.item}
          set={data}
          actions={actions}
          onClose={() => setEditing(null)}
          onSaved={say}
          onDelete={removeArea}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 bottom-20 z-[60] mx-auto flex max-w-lg items-center gap-3 rounded-xl bg-white px-4 py-3 text-[0.88rem] shadow-2xl ring-1 ring-slate-200 lg:bottom-6"
        >
          {toast.error ? (
            <AlertTriangle className="size-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          )}
          <span className="min-w-0 flex-1 font-medium text-slate-900">
            {toast.text}
            {!toast.error ? (
              <span className="block text-[0.76rem] font-normal text-slate-500">
                Live on the website now.
              </span>
            ) : null}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
            className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
    </Screen>
  );
}

/* ------------------------------------------------------------- Pieces -- */

function StorageNote({ data }: { data: AdminLocations }) {
  if (data.source === "seed")
    return (
      <p className="flex shrink-0 items-start gap-2 rounded-xl bg-sky-50 px-4 py-2.5 text-[0.82rem] text-sky-900 ring-1 ring-inset ring-sky-200">
        <Database className="mt-0.5 size-4 shrink-0" />
        These are the locations the site launched with. They’re live now; your first change saves
        the full set to the database.
      </p>
    );
  if (data.storage === "memory")
    return (
      <p className="flex shrink-0 items-start gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-[0.82rem] text-amber-900 ring-1 ring-inset ring-amber-200">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        No database is connected, so changes last only until the server restarts.
      </p>
    );
  return null;
}

function ListRow({
  marker,
  title,
  badges,
  meta,
  published,
  lockPublished = false,
  onPublish,
  onEdit,
  onUp,
  onDown,
  onDelete,
  busy,
}: {
  marker: React.ReactNode;
  title: string;
  badges?: React.ReactNode;
  meta: React.ReactNode;
  published: boolean;
  lockPublished?: boolean;
  onPublish: (value: boolean) => void;
  onEdit: () => void;
  onUp: (() => void) | undefined;
  onDown: (() => void) | undefined;
  onDelete: (() => void) | undefined;
  busy: boolean;
}) {
  return (
    <li className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-slate-50 sm:px-4">
      <button
        type="button"
        onClick={onEdit}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`Edit ${title}`}
      >
        <span className="shrink-0">{marker}</span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[0.88rem] font-semibold text-slate-900">{title}</span>
            {badges}
          </span>
          <span className="block truncate text-[0.76rem] text-slate-500">{meta}</span>
        </span>
      </button>
      <span className="flex shrink-0 items-center gap-0.5">
        <span className="hidden flex-col sm:flex">
          <IconAction label="Move up" onClick={onUp} disabled={busy || !onUp} small>
            <ArrowUp className="size-3.5" />
          </IconAction>
          <IconAction label="Move down" onClick={onDown} disabled={busy || !onDown} small>
            <ArrowDown className="size-3.5" />
          </IconAction>
        </span>
        <IconAction
          label={
            lockPublished
              ? "The headquarters always shows"
              : published
                ? "Hide from the website"
                : "Show on the website"
          }
          onClick={() => onPublish(!published)}
          disabled={busy || lockPublished}
        >
          {published ? <Eye className="size-4" /> : <EyeOff className="size-4 text-amber-600" />}
        </IconAction>
        <IconAction label={`Edit ${title}`} onClick={onEdit}>
          <Pencil className="size-4" />
        </IconAction>
        {onDelete ? (
          <IconAction label={`Delete ${title}`} onClick={onDelete} danger>
            <Trash2 className="size-4" />
          </IconAction>
        ) : (
          <span className="size-9" aria-hidden="true" />
        )}
      </span>
    </li>
  );
}

function IconAction({
  label,
  onClick,
  disabled = false,
  danger = false,
  small = false,
  children,
}: {
  label: string;
  onClick: (() => void) | undefined;
  disabled?: boolean;
  danger?: boolean;
  small?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "grid place-items-center rounded-lg text-slate-500 transition-colors disabled:pointer-events-none disabled:opacity-30",
        small ? "h-6 w-7" : "size-9",
        danger ? "hover:bg-rose-50 hover:text-rose-600" : "hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      {children}
    </button>
  );
}

function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <li className="p-3">
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 text-[0.84rem] font-medium text-slate-600 transition-colors hover:border-brand hover:bg-brand/[0.03] hover:text-brand"
      >
        <Plus className="size-4" /> {label}
      </button>
    </li>
  );
}

/* --------------------------------------------------------- Picker map -- */

/**
 * The site map in miniature for placing things: click to drop a pin or the
 * area label, or click states to add them to an area. Arrow keys nudge the
 * pin (Shift for bigger steps).
 */
function PickerMap({
  areas,
  offices,
  mode,
  selected = [],
  color,
  editingAreaId,
  pin,
  pinText,
  pinSide = "right",
  pinIsHq = false,
  areaLabel,
  onPoint,
  onState,
}: {
  areas: ServiceArea[];
  offices: SiteOffice[];
  mode: "point" | "state";
  selected?: string[];
  color?: string;
  editingAreaId?: string;
  pin?: MapPoint | null;
  pinText?: string;
  pinSide?: LabelSide;
  pinIsHq?: boolean;
  areaLabel?: { text: string; at: MapPoint; color: string };
  onPoint?: (point: MapPoint) => void;
  onState?: (code: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const owner = (code: string) =>
    areas.find((area) => area.id !== editingAreaId && area.states.includes(code));

  const pointAt = (event: MouseEvent<SVGSVGElement>) => {
    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return clampPoint([point.x, point.y]);
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (mode !== "point" || !pin || !onPoint) return;
    const step = event.shiftKey ? 10 : 2;
    const moves: Record<string, MapPoint> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = moves[event.key];
    if (!delta) return;
    event.preventDefault();
    onPoint(clampPoint([pin[0] + delta[0], pin[1] + delta[1]]));
  };

  const labelOffset = (
    side: LabelSide,
  ): { dx: number; dy: number; anchor: "start" | "end" | "middle" } =>
    side === "left"
      ? { dx: -14, dy: 5, anchor: "end" }
      : side === "right"
        ? { dx: 14, dy: 5, anchor: "start" }
        : side === "above"
          ? { dx: 0, dy: -14, anchor: "middle" }
          : { dx: 0, dy: 24, anchor: "middle" };
  const offset = labelOffset(pinSide);
  const hovered = hover ? usStates.find((state) => state.code === hover) : undefined;
  const hoveredOwner = hover ? owner(hover) : undefined;

  return (
    <div className="relative overflow-hidden rounded-xl bg-[#f4f6fa] ring-1 ring-slate-900/10">
      <svg
        viewBox={US_MAP_VIEWBOX}
        className={cn(
          "block h-auto w-full touch-manipulation outline-none focus-visible:ring-4 focus-visible:ring-brand/40",
          mode === "point" ? "cursor-crosshair" : "cursor-pointer",
        )}
        role="application"
        aria-label={
          mode === "point"
            ? "Map: click to place. Arrow keys nudge the pin."
            : "Map: click a state to add or remove it."
        }
        tabIndex={0}
        onKeyDown={onKey}
        onClick={(event) => {
          if (mode !== "point" || !onPoint) return;
          const point = pointAt(event);
          if (point) onPoint(point);
        }}
      >
        {usStates.map((state) => {
          const isSelected = selected.includes(state.code);
          const other = owner(state.code);
          const fill = isSelected ? (color ?? "#7aa7f7") : other ? other.color : LIGHT_MAP.base;
          return (
            <path
              key={state.code}
              d={state.d}
              onMouseEnter={() => setHover(state.code)}
              onMouseLeave={() => setHover(null)}
              onClick={(event) => {
                if (mode !== "state" || !onState) return;
                event.stopPropagation();
                onState(state.code);
              }}
              style={{
                fill,
                opacity: mode === "state" && !isSelected && other ? 0.55 : 1,
              }}
              className={cn(
                "stroke-white transition-[opacity,filter] duration-150 [stroke-width:1.2]",
                hover === state.code && "brightness-125",
              )}
            />
          );
        })}

        {/* Other offices, for reference */}
        {offices.map((office) => (
          <circle
            key={office.id}
            cx={office.pin[0]}
            cy={office.pin[1]}
            r={4}
            className="pointer-events-none fill-[var(--lux-accent)]/25 stroke-[var(--lux-accent)] [stroke-width:1.5]"
          />
        ))}

        {areaLabel ? (
          <g
            className="pointer-events-none"
            transform={`translate(${areaLabel.at[0]} ${areaLabel.at[1]})`}
          >
            <rect
              x={-(areaLabel.text.length * 6.4 + 26) / 2}
              y={-12}
              width={areaLabel.text.length * 6.4 + 26}
              height={24}
              rx={12}
              className="fill-white/95 stroke-[rgb(13_24_48/0.12)]"
            />
            <circle
              cx={-(areaLabel.text.length * 6.4) / 2 - 3}
              cy={0}
              r={4.5}
              fill={areaLabel.color}
            />
            <text
              x={6}
              y={4.5}
              textAnchor="middle"
              className="fill-[var(--lux-ink)] font-display text-[12px] font-semibold uppercase tracking-[0.1em]"
            >
              {areaLabel.text}
            </text>
          </g>
        ) : null}

        {pin ? (
          <g className="pointer-events-none">
            <circle cx={pin[0]} cy={pin[1]} r={14} className="fill-safety-red/30">
              <animate attributeName="r" values="9;17;9" dur="2s" repeatCount="indefinite" />
            </circle>
            {pinIsHq ? (
              <rect
                x={pin[0] - 6.5}
                y={pin[1] - 6.5}
                width={13}
                height={13}
                rx={2}
                className="fill-safety-red stroke-white [stroke-width:2.5]"
              />
            ) : (
              <circle
                cx={pin[0]}
                cy={pin[1]}
                r={6.5}
                className="fill-safety-red stroke-white [stroke-width:2.5]"
              />
            )}
            {pinText ? (
              <text
                x={pin[0] + offset.dx}
                y={pin[1] + offset.dy}
                textAnchor={offset.anchor}
                className="fill-[var(--lux-ink)] font-display text-[15px] font-semibold uppercase tracking-[0.06em] [paint-order:stroke] [stroke-linejoin:round] [stroke-width:4px] [stroke:#ffffff]"
              >
                {pinText}
              </text>
            ) : null}
          </g>
        ) : null}
      </svg>
      {hovered ? (
        <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-white/95 px-2 py-1 text-[0.72rem] font-semibold text-slate-800 shadow">
          {hovered.name}
          <span className="font-normal text-slate-500">
            {selected.includes(hovered.code)
              ? " · in this area"
              : hoveredOwner
                ? ` · ${hoveredOwner.short}`
                : " · nationwide"}
          </span>
        </span>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------- Office form -- */

const LABEL_SUGGESTIONS = [
  "Field office",
  "Regional office",
  "Southern field office",
  "Southeast field office",
];

type LocateState =
  | { status: "idle" | "looking" | "missed" | "manual" }
  | { status: "found" | "kept"; match: GeoMatch }
  | { status: "error" | "described"; text: string };

/** How close the pin map shows a spot that was found for you. */
function pinZoom(state: LocateState) {
  if (state.status !== "found") return undefined;
  return { address: 15, street: 13, zip: 11, city: 9.5, state: 5.5 }[state.match.precision];
}

/** What the automatic pin placement did, under the map. */
function LocateStatus({
  state,
  city,
  stateCode,
  street,
  manual,
  canLocate,
  onLocate,
}: {
  state: LocateState;
  city: string;
  stateCode: string;
  street: string;
  manual: boolean;
  canLocate: boolean;
  onLocate: () => void;
}) {
  const place = [city.trim(), stateCode].filter(Boolean).join(", ");
  let tone: "info" | "ok" | "warn" = "info";
  let icon = <MapPin className="size-4 shrink-0" />;
  let text: React.ReactNode;
  switch (state.status) {
    case "looking":
      icon = <Loader2 className="size-4 shrink-0 animate-spin" />;
      text = `Finding ${place || "the address"}…`;
      break;
    case "found": {
      tone = "ok";
      icon = <CheckCircle2 className="size-4 shrink-0" />;
      const { match } = state;
      text =
        match.precision === "address" ? (
          <>
            Pinned at the exact address: <strong className="font-semibold">{match.label}</strong>
          </>
        ) : street.trim() ? (
          <>
            Couldn&apos;t match the street address, so the pin is at the centre of{" "}
            {match.precision === "zip"
              ? `ZIP code ${match.label.split(",")[0]}`
              : place || match.label}
            . Check the street and ZIP, or drag the pin onto the building.
          </>
        ) : match.precision === "zip" ? (
          <>
            Pinned at the centre of ZIP code {match.label.split(",")[0]}. Add the street for the
            exact building.
          </>
        ) : (
          <>
            Pinned at the centre of {place || match.label}. Add the street address for the exact
            building.
          </>
        );
      break;
    }
    case "kept":
      tone = "ok";
      icon = <CheckCircle2 className="size-4 shrink-0" />;
      text = "Kept the spot you picked on the map. A street address will pin the exact building.";
      break;
    case "described":
      tone = "ok";
      icon = <CheckCircle2 className="size-4 shrink-0" />;
      text = `Pinned where you clicked${state.text ? `, in ${state.text}` : ""}. Add the street address to pin the exact building.`;
      break;
    case "missed":
      tone = "warn";
      icon = <AlertTriangle className="size-4 shrink-0" />;
      text = `Couldn’t find ${place || "that address"}. Check the spelling, or click the map for the exact spot.`;
      break;
    case "error":
      tone = "warn";
      icon = <AlertTriangle className="size-4 shrink-0" />;
      text = state.text;
      break;
    case "manual":
      text = "You placed this pin by hand, so typing won’t move it.";
      break;
    default:
      text = manual
        ? "You placed this pin by hand."
        : "Type the city and state, and the pin places itself. A street address pins the exact building.";
  }
  const showLocate =
    canLocate &&
    state.status !== "looking" &&
    (manual || state.status === "missed" || state.status === "error" || state.status === "kept");
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg px-3 py-2 text-[0.8rem] ring-1 ring-inset",
        tone === "ok"
          ? "bg-emerald-50 text-emerald-900 ring-emerald-200"
          : tone === "warn"
            ? "bg-amber-50 text-amber-900 ring-amber-200"
            : "bg-slate-50 text-slate-700 ring-slate-200",
      )}
    >
      <span className="flex min-w-0 flex-1 items-start gap-2">
        <span className="mt-px">{icon}</span>
        <span className="min-w-0">{text}</span>
      </span>
      {showLocate ? (
        <button
          type="button"
          onClick={onLocate}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[0.76rem] font-semibold text-brand ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
        >
          <Crosshair className="size-3.5" /> Move pin to the address
        </button>
      ) : null}
    </div>
  );
}

function OfficeEditor({
  item,
  draft,
  set,
  actions,
  onClose,
  onSaved,
  onDelete,
}: {
  item: SiteOffice | null;
  draft?: OfficeDraft | undefined;
  set: LocationSet;
  actions: Actions;
  onClose: () => void;
  onSaved: (text: string) => void;
  onDelete: (office: SiteOffice) => boolean;
}) {
  const isNew = !item;
  const hasHq = set.offices.some((office) => office.kind === "headquarters");
  const [start] = useState<SiteOffice>(
    () =>
      item ?? {
        ...blankOffice(),
        kind: hasHq ? "office" : "headquarters",
        label: hasHq ? "Satellite office" : "Corporate headquarters",
        ...(draft
          ? {
              pin: draft.pin,
              lngLat: draft.lngLat,
              state: draft.state,
              areaId: areaForState(set.areas, draft.state)?.id ?? "",
            }
          : {}),
      },
  );
  const [form, setForm] = useState<SiteOffice>(start);
  const [touched, setTouched] = useState({
    label: !isNew,
    area: !isNew,
    /** The pin was placed by hand (clicked, dragged or typed coordinates). */
    pin: false,
  });
  /** Dropped on the map editor: keep that spot unless an exact street address is found. */
  const [fromMap, setFromMap] = useState(Boolean(draft));
  const [locate, setLocate] = useState<LocateState>({ status: "idle" });
  const [tried, setTried] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [coords, setCoords] = useState("");
  const [coordsNote, setCoordsNote] = useState<{ text: string; error: boolean } | null>(null);
  const saving = actions.saveOffice.isPending;

  const others = set.offices.filter((office) => office.id !== item?.id);
  const local = officeProblems(form, others);
  const errors = { ...(tried ? local : {}), ...fields };
  const dirty = JSON.stringify(form) !== JSON.stringify(start);
  const isHq = form.kind === "headquarters";
  const wasHq = item?.kind === "headquarters";
  const otherHq = others.find((office) => office.kind === "headquarters");
  const pinPlaced = touched.pin || Boolean(form.state);

  const set1 = <K extends keyof SiteOffice>(key: K, value: SiteOffice[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (fields[key as string]) setFields(({ [key as string]: _, ...rest }) => rest);
  };

  const changeState = (code: string) => {
    const keep = touched.pin || fromMap || !code;
    setForm((current) => ({
      ...current,
      state: code,
      areaId: touched.area ? current.areaId : (areaForState(set.areas, code)?.id ?? ""),
      pin: keep ? current.pin : stateAnchor(code),
      lngLat: keep ? (current.lngLat ?? null) : null,
    }));
    if (fields["state"]) setFields(({ state: _, ...rest }) => rest);
  };

  const changeKind = (kind: SiteOffice["kind"]) =>
    setForm((current) => ({
      ...current,
      kind,
      published: kind === "headquarters" ? true : current.published,
      label: touched.label
        ? current.label
        : kind === "headquarters"
          ? "Corporate headquarters"
          : kind === "corporate"
            ? "Corporate office"
            : "Satellite office",
    }));

  /** From the SVG map: the exact spot is the drawing point converted back. */
  const placePin = (point: MapPoint) => {
    setTouched((value) => ({ ...value, pin: true }));
    setFromMap(false);
    setLocate({ status: "manual" });
    setForm((current) => ({ ...current, pin: point, lngLat: unprojectPoint(point) }));
  };

  /** From Mapbox or pasted coordinates: exact. */
  const placeAt = (lngLat: LngLat) => {
    setTouched((value) => ({ ...value, pin: true }));
    setFromMap(false);
    setLocate({ status: "manual" });
    setForm((current) => ({
      ...current,
      lngLat,
      pin: pointForLngLat(lngLat, current.state),
    }));
  };

  // Places the pin from the address as it's typed: the exact building when
  // there's a street address, otherwise the centre of the city.
  const query = {
    street: form.street.trim(),
    city: form.city.trim(),
    state: form.state,
    zip: form.postalCode.trim(),
  };
  const queryKey = JSON.stringify(query);
  const canLocate = Boolean(
    (query.city && query.state) || (query.street && (query.city || query.zip)) || query.zip,
  );
  const lastQuery = useRef(isNew ? "" : queryKey);
  const lookup = useRef(0);

  const runLocate = async (force: boolean) => {
    if (!canLocate) {
      if (force) setLocate({ status: "error", text: "Add the city and state first." });
      return;
    }
    lastQuery.current = queryKey;
    const id = ++lookup.current;
    const wanted = query;
    setLocate({ status: "looking" });
    try {
      const hit = await locateOffice({ data: wanted });
      if (id !== lookup.current) return;
      if (!hit) return setLocate({ status: "missed" });
      // A spot dropped on the map beats a city centre; only a street address moves it.
      if (fromMap && !force && hit.precision !== "address")
        return setLocate({ status: "kept", match: hit });
      setForm((current) => ({
        ...current,
        lngLat: hit.lngLat,
        pin: pointForLngLat(hit.lngLat, current.state),
      }));
      setTouched((value) => ({ ...value, pin: false }));
      setFromMap(false);
      setLocate({ status: "found", match: hit });
    } catch (cause) {
      if (id === lookup.current) setLocate({ status: "error", text: problemText(cause) });
    }
  };

  useEffect(() => {
    if (touched.pin || !canLocate || queryKey === lastQuery.current) return;
    const timer = window.setTimeout(() => void runLocate(false), 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, touched.pin, canLocate]);

  // Dropped on the map editor: fill in the city from that spot.
  useEffect(() => {
    if (!draft?.lngLat || item) return;
    let live = true;
    void describePoint({ data: { lngLat: draft.lngLat } })
      .then((place) => {
        if (!live || !place) return;
        setForm((current) => {
          const next = {
            ...current,
            city: current.city || place.city,
            state: current.state || place.state,
          };
          lastQuery.current = JSON.stringify({
            street: next.street.trim(),
            city: next.city.trim(),
            state: next.state,
            zip: next.postalCode.trim(),
          });
          return next;
        });
        setLocate({
          status: "described",
          text: [place.city, place.state].filter(Boolean).join(", "),
        });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyCoords = () => {
    const parsed = parseLatLng(coords);
    if (!parsed)
      return setCoordsNote({
        text: "Paste it as “latitude, longitude”, e.g. 32.7767, -96.7970.",
        error: true,
      });
    if (parsed.lat < 17 || parsed.lat > 72 || parsed.lng < -180 || parsed.lng > -64)
      return setCoordsNote({
        text: "Those coordinates are outside the United States.",
        error: true,
      });
    placeAt([parsed.lng, parsed.lat]);
    setCoordsNote({
      text: projectLatLng(parsed.lat, parsed.lng)
        ? "Pin placed from the coordinates."
        : "Placed. On the built-in map, Alaska and Hawaii pins sit at the state’s centre.",
      error: false,
    });
  };

  const close = () => {
    if (dirty && !window.confirm("Close without saving your changes?")) return;
    onClose();
  };

  const save = () => {
    setTried(true);
    setProblem("");
    const first = Object.values(local)[0];
    if (first) return setProblem(first);
    actions.saveOffice.mutate(
      { office: form, previousId: item?.id ?? null },
      {
        onSuccess: () => {
          onSaved(`${isNew ? "Added" : "Saved"} ${form.city}, ${form.state}`);
          onClose();
        },
        onError: (cause) => {
          setProblem(problemText(cause));
          if (cause instanceof SaveProblem) setFields(cause.fields);
        },
      },
    );
  };

  const needs = {
    city: Boolean(form.city.trim()),
    state: Boolean(form.state),
    label: Boolean(form.label.trim()),
    pin: pinPlaced,
  };
  const contact = {
    phone: form.phone.trim() || OFFICE_PHONE,
    email: form.email.trim() || CONTACT_EMAIL,
  };

  return (
    <Drawer
      label={isNew ? "Add an office" : `Edit ${item.city}`}
      title={isNew ? "Add an office" : `${form.city || item.city}, ${form.state || item.state}`}
      subtitle={
        isNew
          ? "It appears on every map on the website as soon as you save."
          : isHq
            ? "Headquarters"
            : form.label
      }
      icon={isHq ? <Building2 /> : <MapPin />}
      width="max-w-2xl"
      onClose={close}
      onSubmit={save}
      progress={{ done: Object.values(needs).filter(Boolean).length, total: 4 }}
      sections={[
        {
          id: "office-place",
          label: "Place",
          required: true,
          done: needs.city && needs.state && needs.label,
        },
        { id: "office-pin", label: "Map pin", required: true, done: needs.pin },
        {
          id: "office-contact",
          label: "Address & contact",
          done: Boolean(form.street || form.phone || form.email),
        },
        { id: "office-visibility", label: "Visibility" },
      ]}
      footer={
        <DrawerFooter
          shortcut
          error={Boolean(problem)}
          message={
            problem ? (
              <>
                <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {problem}
              </>
            ) : undefined
          }
          start={
            item && !wasHq ? (
              <Button
                variant="ghost"
                className="text-rose-700 hover:bg-rose-50"
                onClick={() => {
                  if (onDelete(item)) onClose();
                }}
              >
                <Trash2 className="size-4" /> Delete
              </Button>
            ) : undefined
          }
        >
          <Button variant="secondary" onClick={close} className="max-sm:hidden">
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            {saving ? "Saving…" : isNew ? "Add office" : "Save changes"}
          </Button>
        </DrawerFooter>
      }
    >
      <div className="space-y-4">
        <FormSection
          id="office-place"
          title="Place"
          required
          done={needs.city && needs.state && needs.label}
        >
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-[0.82rem] font-medium text-slate-700">Type</legend>
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Type">
              {(
                [
                  ["office", "Satellite office", "A round pin with its city", MapPin],
                  ["corporate", "Corporate office", "Highlighted square pin", Building2],
                  ["headquarters", "Headquarters", "Highlighted square, HQ badge", Building2],
                ] as const
              ).map(([kind, label, hint, Icon]) => {
                const locked = kind === "headquarters" ? Boolean(otherHq) : wasHq;
                const active = form.kind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={locked && !active}
                    onClick={() => changeKind(kind)}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                      active
                        ? "border-brand bg-brand/[0.05] ring-1 ring-brand"
                        : "border-slate-200 bg-white hover:bg-slate-50",
                    )}
                  >
                    <Icon
                      className={cn(
                        "mt-0.5 size-4 shrink-0",
                        active ? "text-brand" : "text-slate-400",
                      )}
                    />
                    <span>
                      <span className="block text-[0.85rem] font-semibold text-slate-900">
                        {label}
                      </span>
                      <span className="block text-[0.74rem] text-slate-500">{hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p
              className={cn(
                "mt-1.5 text-xs",
                errors["kind"] ? "font-medium text-rose-700" : "text-slate-500",
              )}
            >
              {errors["kind"] ??
                (wasHq
                  ? "This is the headquarters. To move it, change its city and address here."
                  : otherHq
                    ? `${otherHq.city}, ${otherHq.state} is the headquarters. There can be only one.`
                    : "The site has no headquarters yet.")}
            </p>
          </fieldset>

          <Field label="City" required error={errors["city"]}>
            <input
              className={inputClass}
              value={form.city}
              maxLength={80}
              autoFocus={isNew}
              autoComplete="address-level2"
              placeholder="e.g. Dallas"
              onChange={(event) => set1("city", event.target.value)}
            />
          </Field>
          <Field label="State" required error={errors["state"]}>
            <select
              className={inputClass}
              value={form.state}
              onChange={(event) => changeState(event.target.value)}
            >
              <option value="">Choose a state</option>
              {SORTED_STATES.map((code) => (
                <option key={code} value={code}>
                  {stateName(code)} ({code})
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="How it’s described"
            className="sm:col-span-2"
            required
            error={errors["label"]}
            hint="Shown on its card and in sentences like “the Southern field office in Dallas, TX”."
          >
            <input
              className={inputClass}
              value={form.label}
              maxLength={80}
              onChange={(event) => {
                setTouched((value) => ({ ...value, label: true }));
                set1("label", event.target.value);
              }}
            />
          </Field>
          {!isHq ? (
            <div className="-mt-2 flex flex-wrap gap-1.5 sm:col-span-2">
              {LABEL_SUGGESTIONS.filter((label) => label !== form.label).map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setTouched((value) => ({ ...value, label: true }));
                    set1("label", label);
                  }}
                  className="rounded-full bg-white px-2.5 py-1 text-[0.74rem] font-medium text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          <Field
            label="Service area"
            className="sm:col-span-2"
            hint={
              form.state && !touched.area
                ? "Picked from the state. Change it if this office belongs to another team."
                : "The regional team this office belongs to."
            }
          >
            <select
              className={inputClass}
              value={form.areaId}
              onChange={(event) => {
                setTouched((value) => ({ ...value, area: true }));
                set1("areaId", event.target.value);
              }}
            >
              <option value="">None (nationwide)</option>
              {set.areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                  {area.published ? "" : " (hidden)"}
                </option>
              ))}
            </select>
          </Field>
        </FormSection>

        <FormSection
          id="office-pin"
          title="Map pin"
          required
          done={needs.pin}
          description="Placed for you from the city, state and street address. Click or drag on the map to fine-tune it."
          columns={1}
        >
          <OfficePinPicker
            office={form}
            areas={set.areas}
            zoom={pinZoom(locate)}
            onPlace={({ lngLat }) => placeAt(lngLat)}
            fallback={
              <PickerMap
                mode="point"
                areas={set.areas}
                offices={others}
                pin={form.pin}
                pinText={form.city || "New office"}
                pinSide={form.labelSide}
                pinIsHq={isHq}
                onPoint={placePin}
              />
            }
          />
          <LocateStatus
            state={locate}
            city={form.city}
            stateCode={form.state}
            street={form.street}
            manual={touched.pin}
            canLocate={canLocate}
            onLocate={() => void runLocate(true)}
          />
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Field
              label="Exact spot from Google Maps (optional)"
              hint={
                coordsNote
                  ? undefined
                  : "Right-click the place in Google Maps and click the numbers to copy them."
              }
              error={coordsNote?.error ? coordsNote.text : undefined}
            >
              <div className="flex flex-wrap gap-2">
                <input
                  className={cn(inputClass, "min-w-[12rem] flex-1 font-mono")}
                  value={coords}
                  inputMode="decimal"
                  placeholder="32.7767, -96.7970"
                  onChange={(event) => {
                    setCoords(event.target.value);
                    setCoordsNote(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyCoords();
                    }
                  }}
                />
                <Button variant="secondary" onClick={applyCoords} disabled={!coords.trim()}>
                  <Crosshair className="size-4" /> Place
                </Button>
              </div>
              {coordsNote && !coordsNote.error ? (
                <span className="mt-1 block text-xs font-medium text-emerald-700">
                  {coordsNote.text}
                </span>
              ) : null}
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-[0.82rem] font-medium text-slate-700">
                City name sits
              </legend>
              <Segmented
                label="City name position"
                value={form.labelSide}
                onChange={(value) => set1("labelSide", value)}
                options={LABEL_SIDES.map((side) => ({ value: side.value, label: side.label }))}
              />
            </fieldset>
          </div>
          {form.state ? (
            <button
              type="button"
              onClick={() => placePin(stateAnchor(form.state))}
              className="justify-self-start text-[0.78rem] font-medium text-brand hover:underline"
            >
              Reset to the middle of {stateName(form.state)}
            </button>
          ) : null}
        </FormSection>

        <FormSection
          id="office-contact"
          title="Address & contact"
          optional
          defaultOpen={Boolean(form.street || form.phone || form.email) || isHq || isNew}
          done={Boolean(form.street || form.phone || form.email)}
          description="Leave blank to show the city only, with the main phone line and inbox."
        >
          <Field
            label="Street address"
            className="sm:col-span-2"
            error={errors["street"]}
            hint={
              form.street.trim()
                ? "The pin moves to this exact address. Visitors get a Directions button."
                : "Only add an address you want public. The pin moves to the exact building."
            }
          >
            <input
              className={inputClass}
              value={form.street}
              maxLength={160}
              autoComplete="street-address"
              placeholder="e.g. 3818 E Coronado Street, Suite 100"
              onChange={(event) => set1("street", event.target.value)}
            />
          </Field>
          <Field label="ZIP code" error={errors["postalCode"]}>
            <input
              className={inputClass}
              value={form.postalCode}
              maxLength={10}
              inputMode="numeric"
              autoComplete="postal-code"
              onChange={(event) => set1("postalCode", event.target.value)}
            />
          </Field>
          <div className="hidden sm:block" />
          <Field
            label="Phone"
            error={errors["phone"]}
            hint={form.phone ? undefined : `Blank uses ${OFFICE_PHONE}`}
          >
            <input
              className={inputClass}
              value={form.phone}
              type="tel"
              inputMode="tel"
              maxLength={30}
              placeholder={OFFICE_PHONE}
              onChange={(event) => set1("phone", event.target.value)}
            />
          </Field>
          <Field
            label="Email"
            error={errors["email"]}
            hint={form.email ? undefined : "Blank uses the main inbox"}
          >
            <input
              className={inputClass}
              value={form.email}
              type="email"
              inputMode="email"
              maxLength={160}
              placeholder={CONTACT_EMAIL}
              onChange={(event) => set1("email", event.target.value)}
            />
          </Field>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-[0.76rem] text-slate-600 ring-1 ring-inset ring-slate-200 sm:col-span-2">
            Visitors will see {contact.phone} and {contact.email}
            {form.street.trim()
              ? ", plus Directions."
              : ". No Directions button (no street address)."}
          </p>
        </FormSection>

        <FormSection id="office-visibility" title="Visibility" columns={1}>
          <SwitchRow
            label="Show on the website"
            hint={
              isHq
                ? "The headquarters always shows."
                : form.published
                  ? "Visitors see it on every map."
                  : "Hidden. Saved here, but not on the website."
            }
            checked={form.published}
            disabled={isHq}
            onChange={(value) => set1("published", value)}
          />
          <Field label="Private note" hint="Only visible here, never on the website.">
            <textarea
              className={cn(inputClass, "min-h-16")}
              value={form.note}
              maxLength={1000}
              placeholder="e.g. Client-provided location; no street address yet."
              onChange={(event) => set1("note", event.target.value)}
            />
          </Field>
        </FormSection>
      </div>
    </Drawer>
  );
}

/* ---------------------------------------------------------- Area form -- */

function AreaEditor({
  item,
  set,
  actions,
  onClose,
  onSaved,
  onDelete,
}: {
  item: ServiceArea | null;
  set: LocationSet;
  actions: Actions;
  onClose: () => void;
  onSaved: (text: string) => void;
  onDelete: (area: ServiceArea) => boolean;
}) {
  const isNew = !item;
  const [start] = useState<ServiceArea>(
    () => item ?? blankArea(set.areas.map((area) => area.color)),
  );
  const [form, setForm] = useState<ServiceArea>(start);
  const [shortTouched, setShortTouched] = useState(!isNew);
  const [tool, setTool] = useState<"states" | "label">("states");
  const [mapNote, setMapNote] = useState("");
  const [tried, setTried] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const saving = actions.saveArea.isPending;

  const others = set.areas.filter((area) => area.id !== item?.id);
  const local = areaProblems(form, others);
  const errors = { ...(tried ? local : {}), ...fields };
  const dirty = JSON.stringify(form) !== JSON.stringify(start);
  const ownerOf = (code: string) => others.find((area) => area.states.includes(code));
  const free = SORTED_STATES.filter((code) => !ownerOf(code) && !form.states.includes(code));
  const inside = set.offices.filter((office) => office.areaId === item?.id);

  const set1 = <K extends keyof ServiceArea>(key: K, value: ServiceArea[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (fields[key as string]) setFields(({ [key as string]: _, ...rest }) => rest);
  };

  const toggleState = (code: string) => {
    const owner = ownerOf(code);
    if (owner) {
      setMapNote(`${stateName(code)} is in the ${owner.name}. Remove it there first.`);
      return;
    }
    setMapNote("");
    set1(
      "states",
      form.states.includes(code)
        ? form.states.filter((value) => value !== code)
        : [...form.states, code].sort(),
    );
  };

  const changeName = (name: string) => {
    set1("name", name);
    if (!shortTouched) set1("short", name.trim().split(/\s+/)[0]?.slice(0, 24) ?? "");
  };

  const close = () => {
    if (dirty && !window.confirm("Close without saving your changes?")) return;
    onClose();
  };

  const save = () => {
    setTried(true);
    setProblem("");
    const first = Object.values(local)[0];
    if (first) return setProblem(first);
    actions.saveArea.mutate(
      { area: form, previousId: item?.id ?? null },
      {
        onSuccess: () => {
          onSaved(`${isNew ? "Added" : "Saved"} the ${form.name}`);
          onClose();
        },
        onError: (cause) => {
          setProblem(problemText(cause));
          if (cause instanceof SaveProblem) setFields(cause.fields);
        },
      },
    );
  };

  const needs = {
    name: Boolean(form.name.trim()),
    short: Boolean(form.short.trim()),
    states: form.states.length > 0,
  };
  const labelAt = areaLabelAt(form);

  return (
    <Drawer
      label={isNew ? "Add a service area" : `Edit ${item.name}`}
      title={isNew ? "Add a service area" : form.name || item.name}
      subtitle={
        isNew
          ? "A regional team and the states it covers, coloured on every map."
          : `${form.states.length} state${form.states.length === 1 ? "" : "s"} · ${inside.length} office${inside.length === 1 ? "" : "s"}`
      }
      icon={<MapPinned />}
      width="max-w-2xl"
      onClose={close}
      onSubmit={save}
      progress={{ done: Object.values(needs).filter(Boolean).length, total: 3 }}
      sections={[
        { id: "area-name", label: "Name", required: true, done: needs.name && needs.short },
        { id: "area-states", label: "States", required: true, done: needs.states },
        { id: "area-look", label: "Colour & label", done: true },
        { id: "area-contact", label: "Contact", done: Boolean(form.phone || form.email) },
        { id: "area-visibility", label: "Visibility" },
      ]}
      footer={
        <DrawerFooter
          shortcut
          error={Boolean(problem)}
          message={
            problem ? (
              <>
                <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {problem}
              </>
            ) : undefined
          }
          start={
            item ? (
              <Button
                variant="ghost"
                className="text-rose-700 hover:bg-rose-50"
                onClick={() => {
                  if (onDelete(item)) onClose();
                }}
              >
                <Trash2 className="size-4" /> Delete
              </Button>
            ) : undefined
          }
        >
          <Button variant="secondary" onClick={close} className="max-sm:hidden">
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            {saving ? "Saving…" : isNew ? "Add service area" : "Save changes"}
          </Button>
        </DrawerFooter>
      }
    >
      <div className="space-y-4">
        <FormSection id="area-name" title="Name" required done={needs.name && needs.short}>
          <Field label="Name" required error={errors["name"]} hint="e.g. “West Regional Office”.">
            <input
              className={inputClass}
              value={form.name}
              maxLength={80}
              autoFocus={isNew}
              onChange={(event) => changeName(event.target.value)}
            />
          </Field>
          <Field
            label="Map label"
            required
            error={errors["short"]}
            hint="One or two words on the map, e.g. “West”."
          >
            <input
              className={inputClass}
              value={form.short}
              maxLength={24}
              onChange={(event) => {
                setShortTouched(true);
                set1("short", event.target.value);
              }}
            />
          </Field>
        </FormSection>

        <FormSection
          id="area-states"
          title="States"
          required
          done={needs.states}
          columns={1}
          description="Click states on the map to add or remove them. Faded states belong to other areas."
        >
          {form.labelAt ? (
            <Segmented
              label="Map tool"
              value={tool}
              onChange={setTool}
              options={[
                { value: "states", label: "Pick states" },
                { value: "label", label: "Move the label" },
              ]}
            />
          ) : null}
          <PickerMap
            mode={tool === "label" && form.labelAt ? "point" : "state"}
            areas={set.areas}
            offices={set.offices}
            selected={form.states}
            color={form.color}
            {...(item ? { editingAreaId: item.id } : { editingAreaId: "__new__" })}
            areaLabel={{ text: form.short || "Label", at: labelAt, color: form.color }}
            onState={toggleState}
            onPoint={(point) => set1("labelAt", point)}
          />
          {mapNote || errors["states"] ? (
            <p className="flex items-start gap-1.5 text-xs font-medium text-rose-700">
              <AlertTriangle className="mt-px size-3.5 shrink-0" /> {mapNote || errors["states"]}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-1.5">
            {form.states.map((code) => (
              <span
                key={code}
                className="inline-flex items-center gap-1 rounded-full bg-white py-0.5 pl-2.5 pr-1 text-[0.78rem] font-medium text-slate-700 ring-1 ring-inset ring-slate-200"
              >
                <span className="size-2 rounded-full" style={{ background: form.color }} />
                {stateName(code)}
                <button
                  type="button"
                  onClick={() => toggleState(code)}
                  aria-label={`Remove ${stateName(code)}`}
                  className="grid size-6 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <select
              className="h-8 rounded-full border border-dashed border-slate-300 bg-white px-3 text-[0.78rem] text-slate-600"
              value=""
              aria-label="Add a state"
              onChange={(event) => event.target.value && toggleState(event.target.value)}
            >
              <option value="">+ Add a state</option>
              {free.map((code) => (
                <option key={code} value={code}>
                  {stateName(code)}
                </option>
              ))}
            </select>
          </div>
        </FormSection>

        <FormSection id="area-look" title="Colour & label" columns={1}>
          <fieldset>
            <legend className="mb-1.5 text-[0.82rem] font-medium text-slate-700">Colour</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
              {AREA_COLORS.map((color) => {
                const usedBy = others.find((area) => area.color === color);
                return (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    aria-checked={form.color === color}
                    aria-label={`${color}${usedBy ? `, also used by ${usedBy.short}` : ""}`}
                    title={usedBy ? `Also used by ${usedBy.short}` : color}
                    onClick={() => set1("color", color)}
                    className={cn(
                      "relative grid size-10 place-items-center rounded-full ring-offset-2 transition-transform hover:scale-105",
                      form.color === color && "ring-2 ring-brand",
                    )}
                    style={{ background: color }}
                  >
                    {form.color === color ? (
                      <CheckCircle2 className="size-4 text-navy-deep" />
                    ) : null}
                    {usedBy ? (
                      <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-slate-400" />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              A grey dot means another area already uses that colour.
            </p>
          </fieldset>
          <SwitchRow
            label="Place the map label myself"
            hint={
              form.labelAt
                ? "Use “Move the label” above the map, then click where it should sit."
                : "Off: the label sits in the middle of the area’s states."
            }
            checked={Boolean(form.labelAt)}
            onChange={(value) => {
              set1("labelAt", value ? areaLabelAt({ ...form, labelAt: null }) : null);
              setTool(value ? "label" : "states");
            }}
          />
        </FormSection>

        <FormSection
          id="area-contact"
          title="Contact"
          optional
          defaultOpen={Boolean(form.phone || form.email)}
          done={Boolean(form.phone || form.email)}
          description="Blank uses the main phone line and inbox."
        >
          <Field label="Phone" error={errors["phone"]}>
            <input
              className={inputClass}
              value={form.phone}
              type="tel"
              inputMode="tel"
              maxLength={30}
              placeholder={OFFICE_PHONE}
              onChange={(event) => set1("phone", event.target.value)}
            />
          </Field>
          <Field label="Email" error={errors["email"]}>
            <input
              className={inputClass}
              value={form.email}
              type="email"
              inputMode="email"
              maxLength={160}
              placeholder={CONTACT_EMAIL}
              onChange={(event) => set1("email", event.target.value)}
            />
          </Field>
        </FormSection>

        <FormSection id="area-visibility" title="Visibility" columns={1}>
          <SwitchRow
            label="Show on the website"
            hint={
              form.published
                ? "Its states are coloured on every map."
                : "Hidden. Its states show as nationwide deployment."
            }
            checked={form.published}
            onChange={(value) => set1("published", value)}
          />
          <Field label="Private note" hint="Only visible here, never on the website.">
            <textarea
              className={cn(inputClass, "min-h-16")}
              value={form.note}
              maxLength={1000}
              onChange={(event) => set1("note", event.target.value)}
            />
          </Field>
        </FormSection>
      </div>
    </Drawer>
  );
}
