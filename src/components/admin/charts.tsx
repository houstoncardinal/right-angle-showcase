/**
 * The admin's chart kit: hand-built SVG/HTML charts in one palette, with a
 * hover/focus tooltip on every mark and an accessible name on every figure.
 *
 * Palette (validated for colour-blind separation and 3:1 contrast on white):
 *   brand (logo navy) #3f5c9e · teal #14a08f · brass #b5822f · violet #7c5cd6 · coral #e07254
 * Slate is context (gray, never a series). Status colours (good / warning /
 * critical) are reserved for state and always travel with a label.
 */
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";
import { RAMP, VIZ } from "./chart-utils";

const compact = (value: number) =>
  value >= 10_000
    ? `${Math.round(value / 1000)}K`
    : value >= 1000
      ? `${(value / 1000).toFixed(1).replace(/\.0$/, "")}K`
      : value.toLocaleString();

/* ------------------------------------------------------------ Tooltip -- */

type TipRow = { label: string; value: string; color?: string | undefined };
type Tip = { x: number; y: number; title: string; rows: TipRow[] };

/** One floating readout per chart, fed by pointer and keyboard focus. */
function useTooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const show = (
    event: PointerEvent<Element> | FocusEvent<Element>,
    title: string,
    rows: TipRow[],
  ) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const mark = (event.currentTarget as Element).getBoundingClientRect();
    const x =
      "clientX" in event && event.pointerType !== "touch"
        ? event.clientX - box.left
        : mark.left + mark.width / 2 - box.left;
    setTip({ x, y: mark.top - box.top, title, rows });
  };
  const hide = () => setTip(null);
  const width = ref.current?.clientWidth ?? 0;
  const node = tip ? (
    <div
      role="status"
      className="pointer-events-none absolute z-20 min-w-[8.5rem] rounded-lg bg-white/95 px-3 py-2 text-[var(--lux-ink)] shadow-[0_0_0_1px_rgb(13_24_48/0.08),0_2px_4px_rgb(13_24_48/0.06),0_16px_32px_-14px_rgb(13_24_48/0.3),inset_0_1px_0_#fff] backdrop-blur"
      style={{
        left: Math.min(Math.max(tip.x, 70), Math.max(70, width - 70)),
        top: tip.y,
        transform: "translate(-50%, calc(-100% - 10px))",
      }}
    >
      <p className="text-[0.68rem] font-medium text-slate-500">{tip.title}</p>
      {tip.rows.map((row) => (
        <p key={row.label} className="mt-0.5 flex items-center gap-2 text-[0.78rem]">
          {row.color ? (
            <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: row.color }} />
          ) : null}
          <span className="font-semibold tabular-nums">{row.value}</span>
          <span className="text-slate-500">{row.label}</span>
        </p>
      ))}
    </div>
  ) : null;
  return { ref, show, hide, node };
}

/** Width of an element, kept current, so SVG draws at true pixels (crisp radii). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Whether a fill is light enough to need dark text on it. */
/** WCAG relative luminance of a #rrggbb colour. */
const luminance = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16);
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * linear((value >> 16) & 255) +
    0.7152 * linear((value >> 8) & 255) +
    0.0722 * linear(value & 255)
  );
};
/** Ink for labels on light segments: deep enough for 4.5:1 on every mid-tone. */
const LABEL_INK = "#0d1424";
/** True when dark ink reads better than white on this colour (higher WCAG contrast). */
const isLight = (hex: string) => {
  const l = luminance(hex);
  const dark = luminance(LABEL_INK);
  return (l + 0.05) / (dark + 0.05) > 1.05 / (l + 0.05);
};

/** Two decimals: server and browser then draw identical markup. */
const round = (value: number) => Math.round(value * 100) / 100;

/** A column with a 4px rounded top and a square base. */
const columnPath = (x: number, y: number, w: number, h: number) => {
  if (h <= 0) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

/** Round, readable axis ticks. */
const niceMax = (value: number) => {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const unit = [1, 2, 2.5, 5, 10].find((step) => step * power * 4 >= value) ?? 10;
  return unit * power * 4;
};

/* -------------------------------------------------------------- Legend -- */

export function Legend({
  items,
  className,
}: {
  items: { label: string; color: string; value?: ReactNode }[];
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-[0.76rem] text-slate-600", className)}>
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: item.color }} />
          {item.value !== undefined ? (
            <span className="font-semibold text-slate-900 tabular-nums">{item.value}</span>
          ) : null}
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------------------------------------- Gauge -- */

/**
 * A single ratio against its whole: an engraved ring with a graduated scale.
 * The value sits in the middle; the label and detail beneath it.
 */
export function Gauge({
  value,
  label,
  detail,
  size = 132,
  color = VIZ.brand,
}: {
  /** 0 to 1. */
  value: number;
  label: string;
  detail?: ReactNode;
  size?: number;
  color?: string;
}) {
  const id = useId();
  const ratio = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const stroke = Math.round(size * 0.085);
  const radius = size / 2 - stroke - 7;
  const circumference = 2 * Math.PI * radius;
  // A 300° dial, open at the bottom.
  const sweep = 300 / 360;
  const ticks = 30;
  const percent = Math.round(ratio * 100);
  return (
    <figure className="flex flex-col items-center" aria-label={`${label}: ${percent}%`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-arc`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor={color} stopOpacity={0.55} />
              <stop offset="100%" stopColor={color} />
            </linearGradient>
          </defs>
          <g transform={`rotate(120 ${size / 2} ${size / 2})`}>
            {Array.from({ length: ticks + 1 }, (_, index) => {
              const angle = (index / ticks) * 300 * (Math.PI / 180);
              const outer = size / 2 - 1.5;
              const inner = outer - (index % 5 === 0 ? 5 : 3);
              const on = index / ticks <= ratio && ratio > 0;
              return (
                <line
                  key={index}
                  x1={round(size / 2 + Math.cos(angle) * inner)}
                  y1={round(size / 2 + Math.sin(angle) * inner)}
                  x2={round(size / 2 + Math.cos(angle) * outer)}
                  y2={round(size / 2 + Math.sin(angle) * outer)}
                  stroke={on ? color : "#d5dbe5"}
                  strokeOpacity={on ? 0.75 : 1}
                  strokeWidth={index % 5 === 0 ? 1.4 : 1}
                  strokeLinecap="round"
                />
              );
            })}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={VIZ.track}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${circumference * sweep} ${circumference}`}
            />
            {ratio > 0 ? (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={`url(#${id}-arc)`}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={`${Math.max(0.001, circumference * sweep * ratio)} ${circumference}`}
                className="transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none"
              />
            ) : null}
          </g>
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <p
            className="lux-figure text-center font-semibold leading-none"
            style={{ fontSize: size * 0.24 }}
          >
            {percent}
            <span className="ml-0.5 align-top text-[0.45em] font-medium text-slate-400">%</span>
          </p>
        </div>
      </div>
      <figcaption className="-mt-3 text-center">
        <span className="block text-[0.78rem] font-semibold text-slate-800">{label}</span>
        {detail ? <span className="block text-[0.72rem] text-slate-500">{detail}</span> : null}
      </figcaption>
    </figure>
  );
}

/* --------------------------------------------------------- SegmentBar -- */

/** One whole split into parts (at most six): a tall bar with a legend beneath. */
export function SegmentBar({
  parts,
  label,
  className,
  legend = true,
  format = String,
}: {
  parts: { label: string; value: number; color: string }[];
  label: string;
  className?: string;
  legend?: boolean;
  /** How values read in the legend and tooltip (counts by default). */
  format?: (value: number) => string;
}) {
  const tip = useTooltip();
  const [measure, width] = useWidth<HTMLDivElement>();
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const shown = parts.filter((part) => part.value > 0);
  return (
    <div className={cn("relative", className)} ref={tip.ref}>
      <div
        ref={measure}
        role="img"
        aria-label={`${label}: ${parts.map((part) => `${format(part.value)} ${part.label}`).join(", ")}`}
        className="flex h-7 gap-[2px] overflow-hidden rounded-[5px]"
      >
        {total ? (
          shown.map((part) => {
            const share = part.value / total;
            const text = `${Math.round(share * 100)}%`;
            const fits = width * share > text.length * 7.5 + 14;
            return (
              <span
                key={part.label}
                tabIndex={0}
                onPointerMove={(event) =>
                  tip.show(event, part.label, [
                    {
                      label: `of ${format(total)}`,
                      value: `${format(part.value)} (${text})`,
                      color: part.color,
                    },
                  ])
                }
                onPointerLeave={tip.hide}
                onFocus={(event) =>
                  tip.show(event, part.label, [
                    {
                      label: `of ${format(total)}`,
                      value: `${format(part.value)} (${text})`,
                      color: part.color,
                    },
                  ])
                }
                onBlur={tip.hide}
                className="flex h-full items-center rounded-[4px] px-2 text-[0.7rem] font-semibold outline-none transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1"
                style={{
                  flexGrow: part.value,
                  flexBasis: 0,
                  background: part.color,
                  color: isLight(part.color) ? LABEL_INK : "#ffffff",
                }}
              >
                {fits ? text : null}
              </span>
            );
          })
        ) : (
          <span className="h-full flex-1 rounded-[4px] bg-[#edf0f5]" />
        )}
      </div>
      {legend ? (
        <Legend
          className="mt-2.5"
          items={parts.map((part) => ({
            label: part.label,
            color: part.color,
            value: format(part.value),
          }))}
        />
      ) : null}
      {tip.node}
    </div>
  );
}

/* ------------------------------------------------------------ Columns -- */

export type ColumnDatum = { label: string; title?: string; values: number[] };

/**
 * Columns over time for one or two series side by side (never two scales).
 * Hairline grid, round ticks, sparse date labels, a tooltip per column.
 */
export function Columns({
  data,
  series,
  height = 180,
  className,
  label,
  format,
  axisFormat = compact,
}: {
  data: ColumnDatum[];
  series: { name: string; color: string }[];
  height?: number;
  className?: string;
  label: string;
  /** Tooltip values (default: 1,234). */
  format?: (value: number) => string;
  /** Axis ticks (default: 1.2K). */
  axisFormat?: (value: number) => string;
}) {
  const tip = useTooltip();
  const [measure, width] = useWidth<HTMLDivElement>();
  const axis = axisFormat === compact ? 30 : 42;
  const bottom = 20;
  const plotW = Math.max(0, width - axis);
  const plotH = height - bottom - 8;
  const peak = niceMax(Math.max(0, ...data.flatMap((datum) => datum.values)));
  const band = data.length ? plotW / data.length : 0;
  const groupW = Math.min(band * 0.68, series.length * 22 + (series.length - 1) * 2);
  const barW = series.length ? (groupW - (series.length - 1) * 2) / series.length : 0;
  const every = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor(plotW / 64))));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((step) => step * peak);
  return (
    <div ref={tip.ref} className={cn("relative", className)}>
      <div ref={measure} className="w-full">
        {width ? (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`${label}. ${series.map((entry, index) => `${entry.name}: ${data.reduce((sum, datum) => sum + (datum.values[index] ?? 0), 0)} total`).join("; ")}`}
          >
            {ticks.map((tick) => {
              const y = 8 + plotH - (tick / peak) * plotH;
              return (
                <g key={tick}>
                  <line x1={axis} x2={width} y1={y} y2={y} stroke={VIZ.grid} strokeWidth={1} />
                  <text
                    x={axis - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] tabular-nums"
                  >
                    {axisFormat(tick)}
                  </text>
                </g>
              );
            })}
            {data.map((datum, index) => {
              const x0 = axis + index * band + (band - groupW) / 2;
              const rows = series.map((entry, s) => ({
                label: entry.name,
                value: format
                  ? format(datum.values[s] ?? 0)
                  : (datum.values[s] ?? 0).toLocaleString(),
                color: entry.color,
              }));
              return (
                <g
                  key={`${datum.label}-${index}`}
                  tabIndex={0}
                  className="outline-none [&:focus-visible>rect]:fill-slate-100 [&:hover>rect]:fill-slate-50"
                  onPointerMove={(event) => tip.show(event, datum.title ?? datum.label, rows)}
                  onPointerLeave={tip.hide}
                  onFocus={(event) => tip.show(event, datum.title ?? datum.label, rows)}
                  onBlur={tip.hide}
                >
                  <rect
                    x={axis + index * band}
                    y={0}
                    width={band}
                    height={height - bottom}
                    fill="transparent"
                    rx={4}
                  />
                  {series.map((entry, s) => {
                    const value = datum.values[s] ?? 0;
                    const h = (value / peak) * plotH;
                    return (
                      <path
                        key={entry.name}
                        d={columnPath(x0 + s * (barW + 2), 8 + plotH - h, barW, h)}
                        fill={entry.color}
                      />
                    );
                  })}
                  {index % every === 0 ? (
                    <text
                      x={axis + index * band + band / 2}
                      y={height - 5}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px]"
                    >
                      {datum.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
            <line
              x1={axis}
              x2={width}
              y1={8 + plotH}
              y2={8 + plotH}
              stroke="#d5dbe5"
              strokeWidth={1}
            />
          </svg>
        ) : (
          <div style={{ height }} />
        )}
      </div>
      {series.length > 1 ? (
        <Legend
          className="mt-1.5"
          items={series.map((entry) => ({ label: entry.name, color: entry.color }))}
        />
      ) : null}
      {tip.node}
    </div>
  );
}

/* ------------------------------------------------------------ BarList -- */

/** Ranked rows: a name, a thin meter and a figure; rows can open something. */
export function BarList({
  rows,
  color = VIZ.brand,
  max,
  className,
  empty = "Nothing yet",
}: {
  rows: {
    key: string;
    label: ReactNode;
    value: number;
    display?: string;
    hint?: string;
    color?: string;
    onClick?: () => void;
  }[];
  color?: string;
  max?: number;
  className?: string;
  empty?: string;
}) {
  const peak = max ?? Math.max(1, ...rows.map((row) => row.value));
  if (!rows.length) return <p className="py-3 text-center text-[0.8rem] text-slate-400">{empty}</p>;
  return (
    <ul className={cn("space-y-2.5", className)}>
      {rows.map((row) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-[0.8rem]">
              <span className="min-w-0 truncate font-medium text-slate-700">{row.label}</span>
              <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                {row.display ?? row.value.toLocaleString()}
                {row.hint ? (
                  <span className="ml-1.5 font-normal text-slate-400">{row.hint}</span>
                ) : null}
              </span>
            </span>
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#edf0f5]">
              <span
                className="block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                style={{
                  width: `${Math.max(row.value ? 2 : 0, (row.value / peak) * 100)}%`,
                  background: row.color ?? color,
                }}
              />
            </span>
          </>
        );
        return (
          <li key={row.key}>
            {row.onClick ? (
              <button
                type="button"
                onClick={row.onClick}
                className="-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-1 text-left transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand"
              >
                {body}
              </button>
            ) : (
              <div className="py-1">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------ Heatmap -- */

/**
 * A calendar of daily activity: one column per week, one row per weekday,
 * one hue from light (none) to dark (most).
 */
export function Heatmap({
  days,
  label,
  unit = "events",
  className,
}: {
  /** Oldest first; `date` is YYYY-MM-DD. */
  days: { date: string; value: number }[];
  label: string;
  unit?: string;
  className?: string;
}) {
  const tip = useTooltip();
  const peak = Math.max(1, ...days.map((day) => day.value));
  const first = days[0] ? new Date(`${days[0].date}T12:00:00`).getDay() : 0;
  const cells = [...Array.from({ length: first }, () => null), ...days];
  const weeks = Math.ceil(cells.length / 7);
  const step = (value: number) =>
    value <= 0
      ? 0
      : Math.min(RAMP.length - 1, 1 + Math.floor((value / peak) * (RAMP.length - 1.01)));
  const total = days.reduce((sum, day) => sum + day.value, 0);
  const names = ["Sun", "", "Tue", "", "Thu", "", "Sat"];
  return (
    <div ref={tip.ref} className={cn("relative", className)}>
      <div className="flex gap-2">
        <div className="grid shrink-0 grid-rows-7 gap-[3px] text-[9px] leading-none text-slate-400">
          {names.map((name, index) => (
            <span key={index} className="flex h-full items-center">
              {name}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={`${label}: ${total} ${unit} over ${days.length} days`}
          className="grid min-w-0 flex-1 grid-flow-col grid-rows-7 gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 18px))` }}
        >
          {cells.map((cell, index) =>
            cell ? (
              <span
                key={cell.date}
                tabIndex={-1}
                onPointerMove={(event) =>
                  tip.show(
                    event,
                    new Date(`${cell.date}T12:00:00`).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    }),
                    [{ label: unit, value: cell.value.toLocaleString(), color: RAMP[4] }],
                  )
                }
                onPointerLeave={tip.hide}
                className="aspect-square rounded-[3px] ring-inset transition hover:ring-2 hover:ring-[#121d36]/40"
                style={{ background: step(cell.value) ? RAMP[step(cell.value)] : "#f0f2f6" }}
              />
            ) : (
              <span key={`pad-${index}`} />
            ),
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-[0.68rem] text-slate-400">
        Less
        {[0, 1, 2, 3, 4, 5].map((level) => (
          <span
            key={level}
            className="size-2.5 rounded-[2px]"
            style={{ background: level ? RAMP[level] : "#f0f2f6" }}
          />
        ))}
        More
      </div>
      {tip.node}
    </div>
  );
}

/* ------------------------------------------------------------ TileMap -- */

/**
 * Every item as a small tile coloured by its state: a whole collection at a
 * glance (60 pages, 55 credentials). Tiles open the item on click.
 */
export function TileMap({
  tiles,
  label,
  legend,
  className,
}: {
  tiles: {
    key: string;
    title: string;
    state: string;
    color: string;
    detail?: string;
    onClick?: () => void;
  }[];
  label: string;
  legend?: { label: string; color: string; value?: ReactNode }[];
  className?: string;
}) {
  const tip = useTooltip();
  return (
    <div ref={tip.ref} className={cn("relative", className)}>
      <ul aria-label={label} className="flex flex-wrap gap-[5px]">
        {tiles.map((tile) => (
          <li key={tile.key}>
            <button
              type="button"
              aria-label={`${tile.title}: ${tile.state}`}
              onClick={tile.onClick}
              onPointerMove={(event) =>
                tip.show(event, tile.title, [
                  { label: tile.detail ?? "", value: tile.state, color: tile.color },
                ])
              }
              onPointerLeave={tip.hide}
              onFocus={(event) =>
                tip.show(event, tile.title, [
                  { label: tile.detail ?? "", value: tile.state, color: tile.color },
                ])
              }
              onBlur={tip.hide}
              className="block size-6 rounded-[5px] shadow-[inset_0_-1px_0_rgb(0_0_0/0.12),inset_0_1px_0_rgb(255_255_255/0.35)] transition hover:scale-[1.18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none sm:size-5"
              style={{ background: tile.color }}
            />
          </li>
        ))}
      </ul>
      {legend ? <Legend className="mt-3" items={legend} /> : null}
      {tip.node}
    </div>
  );
}

/* ------------------------------------------------------------- Funnel -- */

/** Ordered stages, each a share of the first, with the step-to-step rate. */
export function Funnel({
  stages,
  className,
}: {
  stages: { label: string; value: number; hint?: string }[];
  className?: string;
}) {
  const first = Math.max(1, stages[0]?.value ?? 0);
  const ramp = [RAMP[5], RAMP[4], RAMP[3], RAMP[2]];
  return (
    <ol className={cn("space-y-2", className)}>
      {stages.map((stage, index) => {
        const previous = index ? stages[index - 1]!.value : 0;
        const rate = index && previous ? Math.round((stage.value / previous) * 100) : null;
        return (
          <li key={stage.label}>
            <div className="flex items-baseline justify-between gap-3 text-[0.78rem]">
              <span className="font-medium text-slate-700">{stage.label}</span>
              <span className="tabular-nums">
                <span className="font-semibold text-slate-900">{stage.value.toLocaleString()}</span>
                {rate !== null ? (
                  <span className="ml-1.5 text-slate-400">{rate}% of previous</span>
                ) : null}
              </span>
            </div>
            <div className="mt-1 h-3 rounded-[4px] bg-[#edf0f5]">
              <div
                className="h-full rounded-[4px] transition-[width] duration-500 motion-reduce:transition-none"
                style={{
                  width: `${stage.value ? Math.max(1.5, (stage.value / first) * 100) : 0}%`,
                  background: ramp[Math.min(index, ramp.length - 1)],
                }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
