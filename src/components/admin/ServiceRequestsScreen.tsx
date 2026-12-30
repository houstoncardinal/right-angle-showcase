/**
 * Service requests: every time someone opens Request Service (the Jobber
 * form in a pop-up) from anywhere on the site — which page, which button,
 * device, location and how they found RAS — and what happened next: the form
 * loaded, the request was sent, or the pop-up was closed without sending.
 */
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  MousePointerClick,
  Percent,
  Search,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { csvEscape, type ContactClick } from "@/data/admin";
import { SERVICE_REQUEST_URL } from "@/data/site";
import { cn } from "@/lib/utils";
import {
  Button,
  Empty,
  Fill,
  Kpi,
  KpiRow,
  Loading,
  PageHeader,
  Panel,
  Pill,
  RankList,
  Screen,
  Segmented,
  inputClass,
  pageLabel,
  sumBy,
  timeAgo,
  useAnalytics,
} from "./kit";

const BRAND = "#334a76";
const SENT = "#059669";

const shortDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

function rank(
  items: ContactClick[],
  keyOf: (item: ContactClick) => string,
  label?: (key: string) => string,
) {
  const totals = new Map<string, number>();
  for (const item of items) {
    const key = keyOf(item) || "Unknown";
    totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, value, label: label ? label(key) : key }));
}

const place = (item: ContactClick) =>
  item.city ? `${item.city}${item.region ? `, ${item.region}` : ""}` : item.country || "Unknown";

export function ServiceRequestsScreen() {
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const [view, setView] = useState<"all" | "request_service" | "request_sent">("all");
  const [query, setQuery] = useState("");
  const [breakdown, setBreakdown] = useState<
    "page" | "placement" | "button" | "source" | "place" | "device"
  >("page");
  const { data, isLoading } = useAnalytics(Number(days));

  const log = useMemo(
    () =>
      (data?.current ?? [])
        .flatMap((day) => day.requests ?? [])
        .sort((a, b) => b.t.localeCompare(a.t)),
    [data],
  );

  if (isLoading || !data) return <Loading label="Loading service requests…" />;
  const { current, previous } = data;
  const count = (rows: typeof current, name: string) => sumBy(rows, (d) => d.events[name] ?? 0);
  const opens = count(current, "request_service");
  const loaded = count(current, "request_loaded");
  const sent = count(current, "request_sent");
  const abandoned = count(current, "request_abandoned");
  const newTab = count(current, "request_new_tab");
  const failed = count(current, "request_failed");
  const backup = count(current, "request_backup");
  const rate = opens ? Math.min(100, (sent / opens) * 100) : 0;
  const prevOpens = count(previous, "request_service");
  const prevSent = count(previous, "request_sent");
  const prevRate = prevOpens ? Math.min(100, (prevSent / prevOpens) * 100) : 0;

  const openLog = log.filter((item) => item.event === "request_service");
  const sentLog = log.filter((item) => item.event === "request_sent");
  const sentByPage = new Map<string, number>();
  for (const item of sentLog) sentByPage.set(item.path, (sentByPage.get(item.path) ?? 0) + 1);

  const pages = rank(openLog, (item) => item.path).map((row) => ({
    ...row,
    label: (
      <span className="flex items-center gap-2">
        <span className="truncate">{pageLabel(row.key)}</span>
        {sentByPage.get(row.key) ? (
          <span className="shrink-0 rounded-full bg-emerald-50 px-1.5 text-[0.68rem] font-semibold text-emerald-700">
            {sentByPage.get(row.key)} sent
          </span>
        ) : null}
      </span>
    ),
  }));
  const breakdowns = {
    page: { label: "Page", rows: pages },
    placement: { label: "Spot on the page", rows: rank(openLog, (item) => item.placement) },
    button: { label: "Button text", rows: rank(openLog, (item) => item.label || "—") },
    source: { label: "How they found RAS", rows: rank(openLog, (item) => item.source || "Direct") },
    place: { label: "Location", rows: rank(openLog, place) },
    device: { label: "Device", rows: rank(openLog, (item) => item.device) },
  };

  const chart = current.map((day) => ({
    date: shortDate(day.date),
    Opened: day.events["request_service"] ?? 0,
    Sent: day.events["request_sent"] ?? 0,
  }));

  const filtered = log.filter((item) => {
    if (view !== "all" && item.event !== view) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [item.path, item.placement, item.label, item.device, place(item), item.source]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const exportCsv = () => {
    const header = [
      "Time",
      "What happened",
      "Page",
      "Where on the page",
      "Button",
      "Device",
      "Browser",
      "OS",
      "Location",
      "Visit source",
      "Campaign",
      "First page of visit",
      "Pages viewed",
      "Seconds on page",
      "Scroll %",
    ];
    const rows = filtered.map((item) => [
      new Date(item.t).toLocaleString(),
      item.event === "request_sent" ? "Request sent" : "Opened Request Service",
      item.path,
      item.placement,
      item.label,
      item.device,
      item.browser,
      item.os,
      place(item),
      item.source,
      item.campaign,
      item.landing,
      item.pages,
      item.seconds,
      item.scroll,
    ]);
    const csv = [header, ...rows].map((line) => line.map(csvEscape).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    Object.assign(document.createElement("a"), {
      href: url,
      download: `ras-service-requests-${new Date().toISOString().slice(0, 10)}.csv`,
    }).click();
    URL.revokeObjectURL(url);
  };

  const funnel = [
    { label: "Opened Request Service", value: opens, tone: "bg-brand" },
    { label: "Jobber form loaded", value: loaded, tone: "bg-[#5a74a8]" },
    { label: "Request sent", value: sent, tone: "bg-emerald-600" },
  ];
  const peak = Math.max(1, opens, loaded);

  return (
    <Screen>
      <PageHeader
        title="Service requests"
        description="Every “Request Service” open on the website: where it was clicked and whether a request was sent. Jobber requests arrive in Jobber; backup-form requests arrive in Leads. Log Jobber requests in Leads to track them to a won job."
        actions={
          <>
            <Segmented
              label="Date range"
              value={days}
              onChange={setDays}
              options={[
                { value: "7", label: "7 days" },
                { value: "30", label: "30 days" },
                { value: "90", label: "90 days" },
              ]}
            />
            <a
              href={SERVICE_REQUEST_URL}
              target="_blank"
              rel="noreferrer"
              data-ras-direct=""
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Open Jobber <ExternalLink className="size-3.5" />
            </a>
          </>
        }
      />

      <KpiRow>
        <Kpi
          label="Request Service opens"
          value={opens.toLocaleString()}
          current={opens}
          previous={prevOpens}
          hint="vs previous period"
          icon={<MousePointerClick />}
          spark={current.map((d) => d.events["request_service"] ?? 0)}
        />
        <Kpi
          label="Requests sent"
          value={sent.toLocaleString()}
          current={sent}
          previous={prevSent}
          hint={backup ? `${backup} via the backup form` : "Jobber or the backup form"}
          icon={<CheckCircle2 />}
          spark={current.map((d) => d.events["request_sent"] ?? 0)}
        />
        <Kpi
          label="Completion rate"
          value={`${rate.toFixed(0)}%`}
          current={Math.round(rate)}
          previous={Math.round(prevRate)}
          hint="Sent ÷ opened"
          icon={<Percent />}
        />
        <Kpi
          label="Closed without sending"
          value={abandoned.toLocaleString()}
          hint={`${newTab} opened in a new tab${failed ? ` · ${failed} failed to load` : ""}`}
          icon={<XCircle />}
          tone={failed ? "alert" : "default"}
        />
      </KpiRow>

      <Fill className="grid gap-4 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel
          fill
          className="lg:col-span-4"
          title="Request funnel"
          subtitle="From the click to a request sent"
        >
          <ol className="space-y-3">
            {funnel.map((step, index) => (
              <li key={step.label}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-slate-700">{step.label}</span>
                  <span className="font-semibold tabular-nums text-brand-ink">
                    {step.value.toLocaleString()}
                    {index > 0 && opens ? (
                      <span className="ml-1.5 text-xs font-medium text-slate-400">
                        {Math.round((step.value / opens) * 100)}%
                      </span>
                    ) : null}
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-700", step.tone)}
                    style={{ width: `${(step.value / peak) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            “Sent” is counted when Jobber’s form confirms a submission inside the pop-up, or when
            the built-in backup form is sent (shown when Jobber is slow or blocked; those requests
            land in Leads).
          </p>
        </Panel>

        <Panel
          fill
          className="lg:col-span-8"
          title="Opens and requests sent"
          subtitle="Per day (Pacific time)"
          bodyClassName="lg:overflow-hidden"
          action={
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: BRAND }} /> Opened
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: SENT }} /> Sent
              </span>
            </div>
          }
        >
          {opens ? (
            <div className="h-52 lg:h-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chart}
                  margin={{ top: 8, right: 4, left: -22, bottom: 0 }}
                  barGap={2}
                >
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
                  <Bar dataKey="Opened" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="Sent" fill={SENT} radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty
              title="No Request Service opens yet"
              icon={<ClipboardCheck className="size-5" />}
            >
              Every click on Request Service anywhere on the website shows up here within seconds.
            </Empty>
          )}
        </Panel>

        <Panel
          fill
          className="lg:col-span-4"
          title="What drives requests"
          action={
            <select
              value={breakdown}
              onChange={(event) => setBreakdown(event.target.value as typeof breakdown)}
              aria-label="Break requests down by"
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
            >
              {Object.entries(breakdowns).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </select>
          }
        >
          <RankList rows={breakdowns[breakdown].rows} empty="No opens yet." max={20} />
        </Panel>

        <Panel
          fill
          flush
          className="lg:col-span-8"
          title="Activity log"
          subtitle={`${filtered.length.toLocaleString()} of ${log.length.toLocaleString()} events`}
          bodyClassName="flex flex-col lg:overflow-hidden"
          action={
            <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!filtered.length}>
              <Download className="size-3.5" /> CSV
            </Button>
          }
        >
          <div className="flex shrink-0 flex-col gap-2 border-b border-slate-100 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <Segmented
              label="Show"
              value={view}
              onChange={setView}
              options={[
                { value: "all", label: "All" },
                { value: "request_service", label: `Opened (${openLog.length})` },
                { value: "request_sent", label: `Sent (${sentLog.length})` },
              ]}
            />
            <label className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                className={cn(inputClass, "py-1.5 pl-9")}
                placeholder="Search page, button, city…"
                aria-label="Search activity"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>
          {filtered.length ? (
            <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1">
              {filtered.slice(0, 300).map((item, index) => (
                <li
                  key={`${item.t}-${index}`}
                  className="grid gap-1 px-4 py-2.5 text-sm sm:grid-cols-[8.5rem_minmax(0,1fr)_minmax(0,14rem)] sm:items-center sm:gap-4"
                >
                  <span className="flex items-center gap-2">
                    {item.event === "request_sent" ? (
                      <Pill tone="green" dot>
                        Sent
                      </Pill>
                    ) : (
                      <Pill tone="blue" dot>
                        Opened
                      </Pill>
                    )}
                    <span className="text-xs text-slate-500">{timeAgo(item.t)}</span>
                  </span>
                  <span className="min-w-0">
                    <a
                      href={item.path}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex max-w-full items-center gap-1 truncate font-medium text-brand-ink hover:underline"
                    >
                      {pageLabel(item.path)}{" "}
                      <ArrowUpRight className="size-3 shrink-0 text-slate-400" />
                    </a>
                    <span className="block truncate text-xs text-slate-500">
                      {item.placement}
                      {item.label ? ` · “${item.label}”` : ""}
                    </span>
                  </span>
                  <span className="truncate text-xs text-slate-500 sm:text-right">
                    {item.device} · {place(item)} · {item.source || "Direct"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <Empty title="Nothing here yet" icon={<ClipboardCheck className="size-5" />}>
                Opens and sent requests appear here as they happen.
              </Empty>
            </div>
          )}
        </Panel>
      </Fill>
    </Screen>
  );
}
