/**
 * /admin › Analytics: privacy-friendly visitor analytics in five tabs that
 * each fit on one screen: Overview, Audience, Behavior, Phone calls, Content.
 */
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Clock3,
  Eye,
  Globe2,
  MousePointerClick,
  Percent,
  Radio,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { usStates } from "@/data/us-map";
import {
  EVENTS,
  INTERACTIONS,
  LEAD_EVENTS,
  type EventName,
  type InteractionName,
} from "@/data/admin";
import {
  Empty,
  Fill,
  Kpi,
  KpiRow,
  Loading,
  PageHeader,
  Panel,
  RankList,
  Screen,
  Segmented,
  Tabs,
  mergeCounts,
  pageLabel,
  sumBy,
  timeAgo,
  useAdminData,
  useAnalytics,
  type Analytics,
  EmptyNote,
} from "./kit";
import { CallsPanel } from "./CallsPanel";
import { CoverageMap, SectionPerformance } from "./InsightPanels";

type Rows = Analytics["current"];

const BRAND = "#334a76";
const MIST = "#b9c0d8";
const PALETTE = [BRAND, "#6b7fb0", MIST, "#94a3b8"];

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  MX: "Mexico",
  GB: "United Kingdom",
  UNKNOWN: "Unknown",
};
const flag = (code: string) =>
  /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)))
    : "🌐";
const STATE_NAMES: Record<string, string> = Object.fromEntries(
  usStates.map((state) => [state.code, state.name]),
);
const DEPTH_LABELS = ["Under 25%", "25–49%", "50–74%", "75–100%"];

/** Actions that turn visitors into customers (EVENTS only, not interactions like searches). */
/** Leads in a period (see LEAD_EVENTS: real contact, not button clicks). */
export const leadsOf = (rows: Rows) =>
  sumBy(rows, (day) => sumBy([...LEAD_EVENTS], (name) => day.events[name] ?? 0));

/**
 * Visits (sessions) in a period. Older days predate visit tracking, so fall
 * back to daily visitors for those.
 */
export const visitsOf = (rows: Rows) =>
  sumBy(rows, (day) => (day.sessions ? day.sessions : day.visitorCount));

/** Share of visits with a lead action, capped at 100% (one visit can call twice). */
export const leadRate = (rows: Rows) => {
  const visits = visitsOf(rows);
  return visits ? Math.min(100, (leadsOf(rows) / visits) * 100) : 0;
};

const shortDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

const time = (s: number) =>
  s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`;

export function TrafficChart({
  rows,
  className = "h-64",
}: {
  rows: Analytics["current"];
  className?: string;
}) {
  const data = rows.map((day) => ({
    date: shortDate(day.date),
    Visitors: day.visitorCount,
    "Page views": day.views,
  }));
  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="fillViews" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={MIST} stopOpacity={0.55} />
              <stop offset="100%" stopColor={MIST} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="fillVisitors" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BRAND} stopOpacity={0.28} />
              <stop offset="100%" stopColor={BRAND} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#eef0f4" vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#94a3b8" }}
          />
          <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }} />
          <Area
            type="monotone"
            dataKey="Page views"
            stroke={MIST}
            strokeWidth={2}
            fill="url(#fillViews)"
          />
          <Area
            type="monotone"
            dataKey="Visitors"
            stroke={BRAND}
            strokeWidth={2.5}
            fill="url(#fillVisitors)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

type Tab = "overview" | "audience" | "behavior" | "calls" | "content";

export function AnalyticsScreen() {
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const [tab, setTab] = useState<Tab>("overview");
  const { data, isLoading } = useAnalytics(Number(days));
  const admin = useAdminData();
  if (isLoading || !data) return <Loading label="Loading analytics…" />;
  const { current, previous } = data;

  return (
    <Screen>
      <PageHeader
        title="Analytics"
        description="Privacy-friendly visitor analytics for the website. No cookies, no personal data, bots excluded."
        actions={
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
        }
      />
      <Tabs
        label="Analytics view"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "audience", label: "Audience" },
          { value: "behavior", label: "Behavior" },
          { value: "calls", label: "Phone calls" },
          { value: "content", label: "Site sections" },
        ]}
      />
      <Fill className="flex flex-col">
        {tab === "overview" ? (
          <Overview current={current} previous={previous} />
        ) : tab === "audience" ? (
          <Audience current={current} />
        ) : tab === "behavior" ? (
          <Behavior current={current} />
        ) : tab === "calls" ? (
          <CallsPanel current={current} previous={previous} />
        ) : (
          <Content
            current={current}
            interests={(admin.data?.submissions ?? [])
              .filter((s) => !s.spam)
              .map((s) => s.fields.interest)}
          />
        )}
      </Fill>
    </Screen>
  );
}

/** Desktop grid that fills the remaining height; stacks naturally on phones. */
function Grid({
  children,
  rows = "lg:grid-rows-[minmax(0,1.15fr)_minmax(0,1fr)]",
}: {
  children: React.ReactNode;
  rows?: string;
}) {
  return (
    <div className={`grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12 ${rows}`}>{children}</div>
  );
}

function Stack({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-4 lg:h-full lg:min-h-0">{children}</div>;
}

/* ------------------------------------------------------------ Overview -- */

function Overview({ current, previous }: { current: Rows; previous: Rows }) {
  const visitors = sumBy(current, (d) => d.visitorCount);
  const views = sumBy(current, (d) => d.views);
  const visits = visitsOf(current);
  const conversions = leadsOf(current);
  const rate = leadRate(current);
  const prevRate = leadRate(previous);

  const pages = mergeCounts(current.map((d) => d.pages)).map((row) => ({
    ...row,
    label: pageLabel(row.key),
  }));
  const sources = mergeCounts(current.map((d) => d.referrers));
  // Leads first, then actions that only show interest (opens, directions, hiring).
  const actionLabel = (name: string) =>
    (EVENTS as Record<string, string>)[name] ??
    (INTERACTIONS as Record<string, string>)[name] ??
    name;
  const isLead = (name: string) => (LEAD_EVENTS as readonly string[]).includes(name);
  const events = [
    ...LEAD_EVENTS,
    ...(Object.keys(EVENTS) as EventName[]).filter((name) => !isLead(name)),
  ]
    .map((name) => ({
      key: name,
      label: actionLabel(name),
      lead: isLead(name),
      value: sumBy(current, (d) => d.events[name] ?? 0),
    }))
    .sort((a, b) => Number(b.lead) - Number(a.lead) || b.value - a.value);
  const live = current
    .flatMap((d) => d.recent)
    .filter((entry) => Date.now() - new Date(entry.t).getTime() < 30 * 60_000);
  const recent = current
    .flatMap((d) => d.recent)
    .sort((a, b) => b.t.localeCompare(a.t))
    .slice(0, 20);

  return (
    <Stack>
      <KpiRow className="md:grid-cols-3 xl:grid-cols-5">
        <Kpi
          label="Visitors"
          value={visitors.toLocaleString()}
          current={visitors}
          previous={sumBy(previous, (d) => d.visitorCount)}
          hint="Counted once per day"
          icon={<Users />}
          spark={current.map((d) => d.visitorCount)}
        />
        <Kpi
          label="Visits"
          value={visits.toLocaleString()}
          current={visits}
          previous={visitsOf(previous)}
          hint={visits ? `${(views / visits).toFixed(1)} pages per visit` : "Started on the site"}
          icon={<Activity />}
          spark={current.map((d) => d.sessions ?? d.visitorCount)}
        />
        <Kpi
          label="Page views"
          value={views.toLocaleString()}
          current={views}
          previous={sumBy(previous, (d) => d.views)}
          hint="vs previous period"
          icon={<Eye />}
          spark={current.map((d) => d.views)}
        />
        <Kpi
          label="Leads"
          value={conversions.toLocaleString()}
          current={conversions}
          previous={leadsOf(previous)}
          hint="Calls, emails, forms & requests sent"
          icon={<MousePointerClick />}
        />
        <Kpi
          label="Lead rate"
          value={`${rate.toFixed(1)}%`}
          current={Math.round(rate * 10)}
          previous={Math.round(prevRate * 10)}
          hint="Leads per 100 visits"
          icon={<Percent />}
        />
      </KpiRow>

      <Grid>
        <Panel
          fill
          className="lg:col-span-8"
          title="Traffic"
          subtitle="Daily visitors and page views (Pacific time)"
          bodyClassName="lg:overflow-hidden"
          action={
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: BRAND }} /> Visitors
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: MIST }} /> Page views
              </span>
            </div>
          }
        >
          {views ? (
            <TrafficChart rows={current} className="h-56 lg:h-full" />
          ) : (
            <Empty title="No traffic recorded yet" icon={<Activity className="size-5" />}>
              Visits to the public website appear here within seconds.
            </Empty>
          )}
        </Panel>
        <Panel
          fill
          className="lg:col-span-4"
          title="Visitor actions"
          subtitle="Leads first; opens and clicks show interest"
        >
          <ul className="-my-1 divide-y divide-slate-100">
            {events.map((event) => (
              <li key={event.key} className="flex items-center justify-between py-2 text-sm">
                <span className="text-slate-700">
                  {event.key === "request_service" ? (
                    <Link
                      to="/admin/service-requests"
                      className="inline-flex items-center gap-1 hover:text-brand hover:underline"
                    >
                      {event.label} <ArrowRight className="size-3" />
                    </Link>
                  ) : (
                    event.label
                  )}
                  {event.lead ? (
                    <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-px text-[0.68rem] font-medium text-emerald-700">
                      Lead
                    </span>
                  ) : null}
                </span>
                <span className="font-semibold tabular-nums text-brand-ink">{event.value}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel fill className="lg:col-span-4" title="Top pages">
          <RankList rows={pages} empty="No page views yet." max={20} />
        </Panel>
        <Panel
          fill
          className="lg:col-span-4"
          title="Traffic sources"
          subtitle="Where visitors came from"
        >
          <RankList rows={sources} empty="No visits yet." max={20} />
        </Panel>
        <Panel
          fill
          className="lg:col-span-4"
          title={
            <span className="flex items-center gap-2">
              Live
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
            </span>
          }
          subtitle={`${live.length} page view${live.length === 1 ? "" : "s"} in the last 30 minutes`}
        >
          {recent.length ? (
            <ul className="space-y-2">
              {recent.map((entry, index) => (
                <li
                  key={`${entry.t}-${index}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Radio className="size-3.5 shrink-0 text-slate-400" />
                    <span className="truncate text-slate-700">{pageLabel(entry.path)}</span>
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {flag(entry.country)} {entry.device} · {timeAgo(entry.t)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote icon={<Radio aria-hidden="true" />}>
              Waiting for visitors. Anyone on the website shows here within seconds.
            </EmptyNote>
          )}
        </Panel>
      </Grid>
    </Stack>
  );
}

/* ------------------------------------------------------------ Audience -- */

function Audience({ current }: { current: Rows }) {
  const [where, setWhere] = useState<"states" | "cities" | "countries" | "orgs">("states");
  const devices = mergeCounts(current.map((d) => d.devices));
  const browsers = mergeCounts(current.map((d) => d.browsers));
  const deviceTotal = Math.max(
    1,
    sumBy(devices, (d) => d.value),
  );
  const places = {
    states: mergeCounts(current.map((d) => d.regions ?? {})).map((row) => ({
      ...row,
      label: row.key.startsWith("US-")
        ? (STATE_NAMES[row.key.slice(3)] ?? row.key.slice(3))
        : row.key,
    })),
    cities: mergeCounts(current.map((d) => d.cities ?? {})),
    countries: mergeCounts(current.map((d) => d.countries)).map((row) => ({
      ...row,
      label: `${flag(row.key.toUpperCase())}  ${COUNTRY_NAMES[row.key.toUpperCase()] ?? row.key}`,
    })),
    orgs: mergeCounts(current.map((d) => d.orgs ?? {})),
  };

  return (
    <Grid rows="lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="lg:col-span-8 lg:row-span-2 lg:min-h-0">
        <CoverageMap days={current} fill />
      </div>
      <Panel
        fill
        className="lg:col-span-4"
        title="Locations"
        action={
          <Segmented
            label="Location type"
            value={where}
            onChange={setWhere}
            options={[
              { value: "states", label: "States" },
              { value: "cities", label: "Cities" },
              { value: "countries", label: "Countries" },
              { value: "orgs", label: "Orgs" },
            ]}
          />
        }
      >
        <RankList
          rows={places[where]}
          empty={
            where === "orgs"
              ? "No organizations yet. Companies and agencies appear here once IPINFO_TOKEN is set (home internet providers are left out)."
              : "No location data yet."
          }
          max={25}
        />
      </Panel>
      <Panel fill className="lg:col-span-4" title="Devices & browsers">
        {devices.length ? (
          <div className="flex items-center gap-4">
            <div className="size-28 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={devices}
                    dataKey="value"
                    nameKey="key"
                    innerRadius={32}
                    outerRadius={52}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {devices.map((entry, index) => (
                      <Cell key={entry.key} fill={PALETTE[index % PALETTE.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full space-y-2 text-sm">
              {devices.map((entry, index) => (
                <li key={entry.key} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: PALETTE[index % PALETTE.length] }}
                    />
                    {entry.key}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {Math.round((entry.value / deviceTotal) * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <EmptyNote icon={<Globe2 aria-hidden="true" />}>No visits yet.</EmptyNote>
        )}
        <div className="mt-3 border-t border-slate-100 pt-3">
          <RankList rows={browsers} empty="No browser data yet." max={5} />
        </div>
      </Panel>
    </Grid>
  );
}

/* ------------------------------------------------------------ Behavior -- */

function Behavior({ current }: { current: Rows }) {
  const [flow, setFlow] = useState<"engaging" | "start" | "end">("engaging");
  const engagement: Record<string, { n: number; seconds: number; scroll: number }> = {};
  for (const day of current)
    for (const [path, value] of Object.entries(day.engagement ?? {})) {
      const row = (engagement[path] ??= { n: 0, seconds: 0, scroll: 0 });
      row.n += value.n;
      row.seconds += value.seconds;
      row.scroll += value.scroll;
    }
  const measured = Object.values(engagement);
  const totalN = sumBy(measured, (row) => row.n);
  const avgSeconds = totalN ? Math.round(sumBy(measured, (row) => row.seconds) / totalN) : 0;
  const avgScroll = totalN ? Math.round(sumBy(measured, (row) => row.scroll) / totalN) : 0;
  const sessions = sumBy(current, (d) => d.sessions ?? 0);
  // Only days that recorded visits (older days predate visit tracking).
  const sessionViews = sumBy(
    current.filter((d) => d.sessions),
    (d) => d.views,
  );
  const depth = [0, 1, 2, 3].map((index) => sumBy(current, (d) => d.depth?.[index] ?? 0));
  const depthTotal = Math.max(
    1,
    sumBy(depth, (n) => n),
  );
  const labelled = (rows: { key: string; value: number }[]) =>
    rows.map((row) => ({ ...row, label: pageLabel(row.key) }));
  const flows = {
    engaging: Object.entries(engagement)
      .filter(([, row]) => row.n >= 2)
      .map(([path, row]) => ({
        key: path,
        value: Math.round(row.seconds / row.n),
        label: (
          <span className="flex items-center gap-2">
            <span className="truncate">{pageLabel(path)}</span>
            <span className="shrink-0 text-xs text-slate-400">
              {Math.round(row.scroll / row.n)}% scrolled
            </span>
          </span>
        ),
      }))
      .sort((a, b) => b.value - a.value),
    start: labelled(mergeCounts(current.map((d) => d.entries ?? {}))),
    end: labelled(mergeCounts(current.map((d) => d.exits ?? {}))),
  };
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour: hour === 0 ? "12a" : hour < 12 ? `${hour}a` : hour === 12 ? "12p" : `${hour - 12}p`,
    Views: sumBy(current, (d) => d.hours[hour] ?? 0),
  }));

  return (
    <Stack>
      <KpiRow>
        <Kpi
          label="Visits"
          value={sessions.toLocaleString()}
          hint="Started on the site"
          icon={<Users />}
          spark={current.map((d) => d.sessions ?? 0)}
        />
        <Kpi
          label="Pages per visit"
          value={sessions ? (sessionViews / sessions).toFixed(1) : "—"}
          hint="Page views ÷ visits"
          icon={<Activity />}
        />
        <Kpi
          label="Avg. time on page"
          value={totalN ? time(avgSeconds) : "—"}
          hint="Active reading time"
          icon={<Clock3 />}
        />
        <Kpi
          label="Avg. scroll depth"
          value={totalN ? `${avgScroll}%` : "—"}
          hint="How far down pages people read"
          icon={<Percent />}
        />
      </KpiRow>
      <Grid rows="lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel
          fill
          className="lg:col-span-5 lg:row-span-2"
          title="Page journeys"
          subtitle={
            flow === "engaging"
              ? "Average seconds on page (2+ readings)"
              : flow === "start"
                ? "First page of each visit"
                : "Last page before leaving"
          }
          action={
            <Segmented
              label="Journey view"
              value={flow}
              onChange={setFlow}
              options={[
                { value: "engaging", label: "Most read" },
                { value: "start", label: "Entry" },
                { value: "end", label: "Exit" },
              ]}
            />
          }
        >
          <RankList rows={flows[flow]} empty="Measuring. Check back soon." max={25} />
        </Panel>
        <Panel
          fill
          className="lg:col-span-7"
          title="Busiest hours"
          subtitle="Page views by hour, Pacific time"
          bodyClassName="lg:overflow-hidden"
        >
          <div className="h-44 lg:h-full">
            <ResponsiveContainer width="100%" height="100%">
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
                <Bar dataKey="Views" fill={BRAND} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel
          fill
          className="lg:col-span-7"
          title="How far people scroll"
          subtitle="Share of page views by deepest point reached"
        >
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {DEPTH_LABELS.map((label, index) => (
              <li key={label}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700">{label}</span>
                  <span className="font-semibold tabular-nums text-brand-ink">
                    {Math.round(((depth[index] ?? 0) / depthTotal) * 100)}%
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${((depth[index] ?? 0) / depthTotal) * 100}%`,
                      background: PALETTE[3 - index],
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </Grid>
    </Stack>
  );
}

/* ------------------------------------------------------------- Content -- */

function Content({ current, interests }: { current: Rows; interests: string[] }) {
  const [signal, setSignal] = useState<
    "downloads" | "outbound" | "campaigns" | "missing" | "interactions"
  >("downloads");
  const searches = mergeCounts(current.map((d) => d.searches ?? {})).map((row) => ({
    ...row,
    label: `“${row.key}”`,
  }));
  const signals = {
    downloads: {
      label: "Files downloaded",
      rows: mergeCounts(current.map((d) => d.downloads ?? {})),
      empty: "No downloads yet.",
    },
    outbound: {
      label: "Outbound links",
      rows: mergeCounts(current.map((d) => d.outbound ?? {})),
      empty: "No outbound clicks yet.",
    },
    campaigns: {
      label: "Campaigns (utm)",
      rows: mergeCounts(current.map((d) => d.campaigns ?? {})),
      empty: "No campaign visits yet.",
    },
    missing: {
      label: "Missing pages (404)",
      rows: mergeCounts(current.map((d) => d.missing ?? {})),
      empty: "No missing pages visited.",
    },
    interactions: {
      label: "Other interactions",
      rows: (Object.keys(INTERACTIONS) as InteractionName[])
        .map((name) => ({
          key: name,
          label: INTERACTIONS[name],
          value: sumBy(current, (d) => d.events[name] ?? 0),
        }))
        .sort((a, b) => b.value - a.value),
      empty: "No interactions yet.",
    },
  };
  const active = signals[signal];

  return (
    <Grid rows="lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="lg:col-span-8 lg:row-span-2 lg:min-h-0">
        <SectionPerformance days={current} interests={interests} fill />
      </div>
      <Panel
        fill
        className="lg:col-span-4"
        title="What people search for"
        subtitle="Typed into the site search"
      >
        <RankList rows={searches} empty="No searches yet." max={25} />
      </Panel>
      <Panel
        fill
        className="lg:col-span-4"
        title="More signals"
        action={
          <select
            value={signal}
            onChange={(event) => setSignal(event.target.value as typeof signal)}
            aria-label="Signal"
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            {Object.entries(signals).map(([key, value]) => (
              <option key={key} value={key}>
                {value.label}
              </option>
            ))}
          </select>
        }
      >
        <RankList rows={active.rows} empty={active.empty} max={25} />
        {signal === "missing" && active.rows.length ? (
          <p className="mt-2 text-xs text-slate-500">
            Broken links or old URLs people tried. Send any that matter to Cardinal Consulting to
            redirect.
          </p>
        ) : null}
      </Panel>
    </Grid>
  );
}
