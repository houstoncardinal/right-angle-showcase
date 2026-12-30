/**
 * Larger analytics panels: the visitor map (where people are versus where RAS
 * works) and how each section of the site performs.
 */
import { Clock3, MapPin, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { capabilities } from "@/data/capabilities";
import { markets } from "@/data/markets";
import { divisions } from "@/data/site";
import { usStates, US_MAP_VIEWBOX } from "@/data/us-map";
import { isCorporate, servedStates } from "@/lib/locations/model";
import { useLocations } from "@/components/site/locations/context";
import { cn } from "@/lib/utils";
import { Panel, Segmented, Sparkline, mergeCounts, type Analytics } from "./kit";

type Days = Analytics["current"];

const STATE_NAMES = Object.fromEntries(usStates.map((state) => [state.code, state.name]));

/** Visitors by US state, with RAS offices and the states RAS serves. */
export function CoverageMap({ days, fill = false }: { days: Days; fill?: boolean }) {
  const regions = mergeCounts(days.map((d) => d.regions ?? {}));
  const byState: Record<string, number> = {};
  for (const row of regions) if (row.key.startsWith("US-")) byState[row.key.slice(3)] = row.value;
  const peak = Math.max(1, ...Object.values(byState));
  const { offices, areas } = useLocations();
  const served = new Set(servedStates(areas));
  const cities = mergeCounts(days.map((d) => d.cities ?? {})).slice(0, 6);
  const top = Object.entries(byState)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const [hover, setHover] = useState<string | null>(null);
  const shade = (code: string) => {
    const value = byState[code] ?? 0;
    if (!value) return served.has(code) ? "#e4e7f0" : "#f1f3f7";
    const t = Math.sqrt(value / peak);
    // mist-soft → brand
    const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
    return `rgb(${mix(200, 51)},${mix(208, 74)},${mix(228, 118)})`;
  };
  const hovered = hover ? `${STATE_NAMES[hover] ?? hover}: ${byState[hover] ?? 0} views` : null;

  return (
    <Panel
      title="Where visitors are"
      subtitle="Page views by state, with RAS offices"
      fill={fill}
      action={
        <span className="hidden text-xs text-slate-500 sm:block" aria-live="polite">
          {hovered ?? "Hover a state"}
        </span>
      }
    >
      <div className={cn("grid gap-5 lg:grid-cols-[minmax(0,1fr)_13rem]", fill && "lg:h-full")}>
        <div className={cn(fill && "flex min-h-0 flex-col")}>
          <svg
            viewBox={US_MAP_VIEWBOX}
            className={cn("h-auto w-full", fill && "lg:h-auto lg:min-h-0 lg:flex-1")}
            role="img"
            aria-label="Map of visitors by state"
          >
            {usStates.map((state) => (
              <path
                key={state.code}
                d={state.d}
                fill={shade(state.code)}
                stroke={hover === state.code ? "#0f1a33" : "#ffffff"}
                strokeWidth={hover === state.code ? 1.5 : 0.8}
                onMouseEnter={() => setHover(state.code)}
                onMouseLeave={() => setHover(null)}
                className="transition-[fill] duration-300"
              >
                <title>{`${state.name}: ${byState[state.code] ?? 0} views${served.has(state.code) ? " · served by RAS" : ""}`}</title>
              </path>
            ))}
            {offices.map((office) => {
              const pin = office.pin;
              const hq = isCorporate(office);
              return (
                <g key={office.id} transform={`translate(${pin[0]},${pin[1]})`}>
                  <circle r={hq ? 13 : 10} fill="#c8102e" opacity={0.18} />
                  <circle r={hq ? 6.5 : 5} fill="#c8102e" stroke="white" strokeWidth={2} />
                  <title>{`${office.city}, ${office.state} · ${office.label}`}</title>
                </g>
              );
            })}
          </svg>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-16 rounded-full bg-[linear-gradient(90deg,#c8d0e4,#334a76)]" />
              Fewer → more views
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-[#e4e7f0] ring-1 ring-slate-200" /> States RAS
              serves
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-safety-red" /> Offices
            </span>
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Top states
            </p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {top.length ? (
                top.map(([code, value]) => (
                  <li key={code} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 truncate text-slate-700">
                      {STATE_NAMES[code] ?? code}
                      {served.has(code) ? (
                        <ShieldCheck
                          className="size-3.5 shrink-0 text-brand"
                          aria-label="Served by RAS"
                        />
                      ) : null}
                    </span>
                    <span className="font-semibold tabular-nums text-brand-ink">{value}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-500">No location data yet.</li>
              )}
            </ul>
          </div>
          {cities.length ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Top cities
              </p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {cities.map((row) => (
                  <li key={row.key} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate text-slate-700">
                      <MapPin className="size-3 shrink-0 text-slate-400" />
                      {row.key}
                    </span>
                    <span className="font-semibold tabular-nums text-brand-ink">{row.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}

type SectionKey = "divisions" | "markets" | "capabilities" | "company";

const COMPANY_PAGES = [
  { path: "/", title: "Home" },
  { path: "/about-us", title: "About us" },
  { path: "/why-choose-us", title: "Why choose us" },
  { path: "/divisions", title: "Divisions overview" },
  { path: "/markets", title: "Markets overview" },
  { path: "/capabilities", title: "Capabilities overview" },
  { path: "/contact", title: "Contact" },
  { path: "/careers", title: "Careers" },
];

/** Views, time on page, scroll and Request Service opens for each site section. */
export function SectionPerformance({
  days,
  interests,
  fill = false,
}: {
  days: Days;
  interests: string[];
  fill?: boolean;
}) {
  const [section, setSection] = useState<SectionKey>("divisions");
  const pages = Object.fromEntries(
    mergeCounts(days.map((d) => d.pages)).map((r) => [r.key, r.value]),
  );
  const engagement: Record<string, { n: number; seconds: number; scroll: number }> = {};
  for (const day of days)
    for (const [path, value] of Object.entries(day.engagement ?? {})) {
      const row = (engagement[path] ??= { n: 0, seconds: 0, scroll: 0 });
      row.n += value.n;
      row.seconds += value.seconds;
      row.scroll += value.scroll;
    }
  const opens: Record<string, number> = {};
  for (const item of days.flatMap((d) => d.requests ?? []))
    if (item.event === "request_service") opens[item.path] = (opens[item.path] ?? 0) + 1;
  const trend = (path: string) => days.slice(-14).map((d) => d.pages[path] ?? 0);

  const sets: Record<SectionKey, { path: string; title: string; leads?: number }[]> = {
    divisions: divisions.map((d) => ({
      path: d.path,
      title: d.title,
      leads: interests.filter((value) => value.includes(d.title)).length,
    })),
    markets: markets.map((m) => ({ path: m.path, title: m.title })),
    capabilities: capabilities.map((c) => ({ path: c.path, title: c.title })),
    company: COMPANY_PAGES,
  };
  const rows = sets[section]
    .map((row) => {
      const e = engagement[row.path];
      return {
        ...row,
        views: pages[row.path] ?? 0,
        seconds: e?.n ? Math.round(e.seconds / e.n) : null,
        scroll: e?.n ? Math.round(e.scroll / e.n) : null,
        opens: opens[row.path] ?? 0,
      };
    })
    .sort((a, b) => b.views - a.views);
  const peak = Math.max(1, ...rows.map((row) => row.views));
  const time = (s: number | null) =>
    s === null
      ? "—"
      : s >= 60
        ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`
        : `${s}s`;

  return (
    <Panel
      title="How each part of the site performs"
      subtitle="Views, time spent, scroll depth and Request Service opens for each page"
      flush
      fill={fill}
      action={
        <Segmented
          label="Section"
          value={section}
          onChange={setSection}
          options={[
            { value: "divisions", label: "Divisions" },
            { value: "markets", label: "Markets" },
            { value: "capabilities", label: "Capabilities" },
            { value: "company", label: "Company" },
          ]}
        />
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
              <th className="px-5 py-2.5 font-medium">Page</th>
              <th className="px-3 py-2.5 font-medium">Views</th>
              <th className="hidden px-3 py-2.5 font-medium md:table-cell">Trend (14 days)</th>
              <th className="px-3 py-2.5 text-right font-medium">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="size-3" /> Avg. time
                </span>
              </th>
              <th className="px-3 py-2.5 text-right font-medium">Scrolled</th>
              <th className="px-3 py-2.5 text-right font-medium">Request opens</th>
              {section === "divisions" ? (
                <th className="px-5 py-2.5 text-right font-medium">Form interest</th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.path} className="hover:bg-slate-50/70">
                <td className="px-5 py-2.5">
                  <a
                    href={row.path}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-brand-ink hover:underline"
                  >
                    {row.title}
                  </a>
                </td>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <span className="w-10 font-semibold tabular-nums text-brand-ink">
                      {row.views.toLocaleString()}
                    </span>
                    <span className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                      <span
                        className="block h-full rounded-full bg-brand"
                        style={{ width: `${(row.views / peak) * 100}%` }}
                      />
                    </span>
                  </span>
                </td>
                <td className="hidden px-3 py-1.5 md:table-cell">
                  <Sparkline values={trend(row.path)} className="h-7 w-28" />
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {time(row.seconds)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {row.scroll === null ? "—" : `${row.scroll}%`}
                </td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-brand-ink">
                  {row.opens}
                </td>
                {section === "divisions" ? (
                  <td className="px-5 py-2.5 text-right tabular-nums text-slate-700">
                    {row.leads ?? 0}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
