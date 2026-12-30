/**
 * Phone-call analytics for /admin/analytics: every click on a phone number
 * across the public site, with where it happened and the visit around it.
 */
import { Download, MapPin, Phone, PhoneCall, Siren } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { csvEscape, type ContactClick } from "@/data/admin";
import { EMERGENCY_PHONE, OFFICE_PHONE } from "@/data/contact";
import {
  Button,
  Kpi,
  KpiRow,
  Panel,
  RankList,
  Segmented,
  pageLabel,
  sumBy,
  type Analytics,
  EmptyNote,
} from "./kit";

const RED = "#c8102e";
const BRAND = "#334a76";

type Rows = Analytics["current"];

const callsOf = (day: Rows[number]) =>
  (day.events["call_emergency"] ?? 0) + (day.events["call_office"] ?? 0);

function rank(items: ContactClick[], keyOf: (item: ContactClick) => string) {
  const totals = new Map<string, number>();
  for (const item of items) {
    const key = keyOf(item) || "Unknown";
    totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, label: key, value }));
}

const place = (item: ContactClick) =>
  [item.city, item.region].filter(Boolean).join(", ") || item.country || "Unknown";

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const duration = (seconds: number) =>
  seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;

const hourLabel = (hour: number) =>
  hour === 0 ? "12a" : hour < 12 ? `${hour}a` : hour === 12 ? "12p" : `${hour - 12}p`;

function downloadCsv(items: ContactClick[]) {
  const columns: [string, (item: ContactClick) => unknown][] = [
    ["Time", (item) => item.t],
    ["Type", (item) => item.kind],
    ["Line / address", (item) => item.line],
    ["Number / target", (item) => item.target],
    ["Page", (item) => item.path],
    ["Page title", (item) => item.title],
    ["Where on page", (item) => item.placement],
    ["Section", (item) => item.section],
    ["Link text", (item) => item.label],
    ["Device", (item) => item.device],
    ["OS", (item) => item.os],
    ["Browser", (item) => item.browser],
    ["Input", (item) => item.input],
    ["Viewport", (item) => item.viewport],
    ["City", (item) => item.city],
    ["Region", (item) => item.region],
    ["Country", (item) => item.country],
    ["Scroll %", (item) => item.scroll],
    ["Seconds on page", (item) => item.seconds],
    ["Pages in visit", (item) => item.pages],
    ["Landing page", (item) => item.landing],
    ["Visit source", (item) => item.source],
    ["Campaign", (item) => item.campaign],
    ["Language", (item) => item.language],
    ["Hour (Pacific)", (item) => item.hour],
    ["Visitor (daily id)", (item) => item.visitor],
  ];
  const csv = [
    columns.map(([name]) => name).join(","),
    ...items.map((item) => columns.map(([, value]) => csvEscape(value(item))).join(",")),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `ras-contact-clicks-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function CallsPanel({ current, previous }: { current: Rows; previous: Rows }) {
  const [line, setLine] = useState<"all" | "emergency" | "office">("all");
  const [chart, setChart] = useState<"day" | "hour">("day");
  const [breakdown, setBreakdown] = useState<"page" | "placement" | "place" | "device" | "source">(
    "page",
  );

  const contacts = useMemo(
    () => current.flatMap((day) => day.contacts ?? []).sort((a, b) => b.t.localeCompare(a.t)),
    [current],
  );
  const calls = contacts.filter(
    (item) =>
      item.kind === "call" &&
      (line === "all" ||
        (line === "emergency" ? item.event === "call_emergency" : item.event === "call_office")),
  );

  const total = sumBy(current, callsOf);
  const prevTotal = sumBy(previous, callsOf);
  const emergency = sumBy(current, (day) => day.events["call_emergency"] ?? 0);
  const office = sumBy(current, (day) => day.events["call_office"] ?? 0);
  const sessions = sumBy(current, (day) => day.sessions ?? 0);
  const visits = sessions || sumBy(current, (day) => day.visitorCount);
  const mobileShare = calls.length
    ? Math.round((calls.filter((item) => item.device !== "Desktop").length / calls.length) * 100)
    : 0;

  const daily = current.map((day) => ({
    date: new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    "24/7 Emergency": day.events["call_emergency"] ?? 0,
    Office: day.events["call_office"] ?? 0,
  }));
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour: hourLabel(hour),
    Calls: calls.filter((item) => item.hour === hour).length,
  }));
  const breakdowns = {
    page: { label: "Page", rows: rank(calls, (item) => pageLabel(item.path)) },
    placement: { label: "Spot", rows: rank(calls, (item) => item.placement) },
    place: { label: "Location", rows: rank(calls, place) },
    device: { label: "Device", rows: rank(calls, (item) => `${item.device} · ${item.os}`) },
    source: { label: "Source", rows: rank(calls, (item) => item.source || "Direct") },
  } as const;

  return (
    <div className="flex flex-col gap-4 lg:h-full lg:min-h-0">
      <KpiRow>
        <Kpi
          label="Phone clicks"
          value={total.toLocaleString()}
          current={total}
          previous={prevTotal}
          hint={calls.length ? `${mobileShare}% from phones & tablets` : "vs previous period"}
          icon={<Phone />}
          spark={current.map(callsOf)}
        />
        <Kpi
          label="24/7 Emergency line"
          value={emergency.toLocaleString()}
          hint={EMERGENCY_PHONE}
          icon={<Siren />}
        />
        <Kpi
          label="Office line"
          value={office.toLocaleString()}
          hint={OFFICE_PHONE}
          icon={<Phone />}
        />
        <Kpi
          label="Calls per 100 visits"
          value={visits ? ((total / visits) * 100).toFixed(1) : "—"}
          hint="Phone clicks ÷ visits"
          icon={<PhoneCall />}
        />
      </KpiRow>

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Panel
          fill
          className="lg:col-span-8"
          title={chart === "day" ? "Calls by day" : "Calls by hour (Pacific)"}
          bodyClassName="lg:overflow-hidden"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label="Phone line"
                value={line}
                onChange={setLine}
                options={[
                  { value: "all", label: "All" },
                  { value: "emergency", label: "24/7" },
                  { value: "office", label: "Office" },
                ]}
              />
              <Segmented
                label="Chart"
                value={chart}
                onChange={setChart}
                options={[
                  { value: "day", label: "By day" },
                  { value: "hour", label: "By hour" },
                ]}
              />
            </div>
          }
        >
          <div className="h-52 lg:h-full">
            <ResponsiveContainer width="100%" height="100%">
              {chart === "day" ? (
                <BarChart data={daily} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid stroke="#eef0f4" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    minTickGap={20}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                  />
                  <Tooltip
                    cursor={{ fill: "#f1f5f9" }}
                    contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  {line !== "office" ? (
                    <Bar dataKey="24/7 Emergency" stackId="calls" fill={RED} />
                  ) : null}
                  {line !== "emergency" ? (
                    <Bar dataKey="Office" stackId="calls" fill={BRAND} radius={[4, 4, 0, 0]} />
                  ) : null}
                </BarChart>
              ) : (
                <BarChart data={hours} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid stroke="#eef0f4" vertical={false} />
                  <XAxis
                    dataKey="hour"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    interval={1}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                  />
                  <Tooltip
                    cursor={{ fill: "#f1f5f9" }}
                    contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  />
                  <Bar dataKey="Calls" fill={BRAND} radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          fill
          className="lg:col-span-4"
          title="Where calls come from"
          action={
            <select
              value={breakdown}
              onChange={(event) => setBreakdown(event.target.value as typeof breakdown)}
              aria-label="Break calls down by"
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
            >
              {Object.entries(breakdowns).map(([key, value]) => (
                <option key={key} value={key}>
                  By {value.label.toLowerCase()}
                </option>
              ))}
            </select>
          }
        >
          <RankList rows={[...breakdowns[breakdown].rows]} empty="No calls logged yet." max={12} />
        </Panel>

        <Panel
          fill
          flush
          className="lg:col-span-12"
          title="Call log"
          subtitle={`${calls.length.toLocaleString()} logged call${calls.length === 1 ? "" : "s"} in this period, newest first`}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => downloadCsv(contacts)}
              disabled={!contacts.length}
            >
              <Download className="size-4" /> Export CSV
            </Button>
          }
        >
          {calls.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="sticky top-0 bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">When</th>
                    <th className="px-3 py-2 font-medium">Line</th>
                    <th className="px-3 py-2 font-medium">Page &amp; spot</th>
                    <th className="px-3 py-2 font-medium">Device</th>
                    <th className="px-3 py-2 font-medium">Location</th>
                    <th className="px-4 py-2 font-medium">Visit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calls.slice(0, 200).map((item, index) => (
                    <tr key={`${item.t}-${index}`} className="align-top">
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-700">
                        {when(item.t)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={
                            item.event === "call_emergency"
                              ? "inline-flex whitespace-nowrap rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700"
                              : "inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-brand-ink"
                          }
                        >
                          {item.line}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-brand-ink">{pageLabel(item.path)}</p>
                        <p className="text-xs text-slate-500">
                          {item.placement}
                          {item.section && !item.placement.includes(item.section)
                            ? ` · ${item.section}`
                            : ""}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        {item.device} · {item.os}
                        <p className="text-xs text-slate-500">{item.browser}</p>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-slate-400" />
                          {place(item)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs leading-relaxed text-slate-500">
                        <span className="text-slate-700">{item.source || "Direct"}</span> → landed
                        on {pageLabel(item.landing || item.path)}
                        <p>
                          Page {item.pages} of visit · {duration(item.seconds)} on page ·{" "}
                          {item.scroll}% scrolled
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyNote icon={<PhoneCall aria-hidden="true" />}>
              No phone clicks logged in this period yet. They appear here within seconds of a
              visitor tapping a number.
            </EmptyNote>
          )}
        </Panel>
      </div>
    </div>
  );
}
