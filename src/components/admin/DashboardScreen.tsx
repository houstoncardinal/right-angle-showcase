/**
 * Command center: the platform at a glance on one screen. Leads this week,
 * traffic, what needs attention, recent submissions and applicants, and how
 * leads come in.
 */
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Inbox,
  Rocket,
  PenLine,
  Phone,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { EVENTS, type Submission } from "@/data/admin";
import { applicationRef, isLive, type Application } from "@/data/careers";
import { cn } from "@/lib/utils";
import { TrafficChart } from "./AnalyticsScreen";
import {
  Empty,
  Fill,
  Kpi,
  KpiRow,
  Loading,
  Panel,
  Pill,
  Screen,
  Tabs,
  pageLabel,
  sumBy,
  timeAgo,
  useAdminData,
  useAnalytics,
  useCareers,
  type Analytics,
} from "./kit";
import { seoIssues, sitePages } from "./seo-pages";
import { credentialAlerts, useAdminCredentials } from "./credentials-data";
import { useLaunchReview } from "./LaunchReviewScreen";

type Days = Analytics["current"];

const ev = (rows: Days, name: string) => sumBy(rows, (d) => d.events[name] ?? 0);
const callsOf = (rows: Days) => ev(rows, "call_emergency") + ev(rows, "call_office");

export function DashboardScreen() {
  const { data, isLoading } = useAdminData();
  const launch = useLaunchReview();
  const month = useAnalytics(30);
  const careers = useCareers();
  const credentialsQuery = useAdminCredentials();
  if (isLoading || !data || month.isLoading || !month.data)
    return <Loading label="Loading your command center…" />;

  const days = month.data.current;
  // Compare the last 7 complete days with the 7 before them (today is still in progress).
  const week = days.slice(-8, -1);
  const lastWeek = days.slice(-15, -8);
  const spark = (pick: (d: Days[number]) => number) => days.slice(-15).map(pick);

  const visitors = sumBy(week, (d) => d.visitorCount);
  const requestOpens = ev(week, "request_service");
  const calls = callsOf(week);
  const real = data.submissions.filter((s) => !s.spam);
  const age = (iso: string) => Date.now() - new Date(iso).getTime();
  const formsWeek = real.filter((s) => age(s.createdAt) < 7 * 86_400_000).length;
  const formsPrev = real.filter(
    (s) => age(s.createdAt) >= 7 * 86_400_000 && age(s.createdAt) < 14 * 86_400_000,
  ).length;
  const formSpark = Array.from({ length: 15 }, (_, index) => {
    const day = new Date(Date.now() - (14 - index) * 86_400_000).toISOString().slice(0, 10);
    return real.filter((s) => s.createdAt.slice(0, 10) === day).length;
  });

  const unread = real.filter((s) => !s.read);
  const emergencies = unread.filter((s) => s.tags?.includes("emergency"));
  const pendingEdits = (launch.data?.feedback ?? []).filter(
    (item) => item.status === "open" || item.status === "in_progress",
  );
  const seoProblems = sitePages.filter((page) => seoIssues(page).length).length;
  const credentialAlert = credentialAlerts(credentialsQuery.data?.items ?? []);
  const lapsing = [...credentialAlert.expired, ...credentialAlert.expiring];
  const jobs = careers.data?.jobs ?? [];
  const applicants = (careers.data?.applications ?? []).filter((a) => !a.spam);
  const newApplicants = applicants.filter((a) => !a.read);
  const liveJobs = jobs.filter((job) => isLive(job));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const leads = requestOpens + calls + formsWeek;

  return (
    <Screen>
      <header className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[1.35rem] font-semibold tracking-tight text-slate-900">{greeting}</h1>
          <p className="text-[0.85rem] text-slate-500 lg:truncate">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            . Last 7 days: {visitors.toLocaleString()} visitor{visitors === 1 ? "" : "s"} and{" "}
            {leads.toLocaleString()} lead{leads === 1 ? "" : "s"}.
            {emergencies.length ? (
              <strong className="ml-1 font-semibold text-red-600">
                {emergencies.length} emergency request{emergencies.length === 1 ? "" : "s"} waiting.
              </strong>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <QuickLink to="/admin/blog" icon={<PenLine className="size-4" />}>
            Write an article
          </QuickLink>
          <QuickLink to="/admin/careers" icon={<Plus className="size-4" />}>
            Post a job
          </QuickLink>
          <QuickLink to="/admin/requests" icon={<Inbox className="size-4" />} primary>
            {unread.length ? `${unread.length} unread` : "Form submissions"}
          </QuickLink>
        </div>
      </header>

      <KpiRow>
        <Kpi
          label="Visitors"
          value={visitors.toLocaleString()}
          current={visitors}
          previous={sumBy(lastWeek, (d) => d.visitorCount)}
          hint="Last 7 days vs prior 7"
          icon={<Users />}
          spark={spark((d) => d.visitorCount)}
        />
        <Kpi
          label="Request Service opens"
          value={requestOpens.toLocaleString()}
          current={requestOpens}
          previous={ev(lastWeek, "request_service")}
          hint={`${ev(week, "request_sent")} sent in Jobber`}
          icon={<ClipboardCheck />}
          spark={spark((d) => d.events["request_service"] ?? 0)}
        />
        <Kpi
          label="Phone calls"
          value={calls.toLocaleString()}
          current={calls}
          previous={callsOf(lastWeek)}
          hint={`${ev(week, "call_emergency")} to the 24/7 line`}
          icon={<Phone />}
          spark={spark((d) => callsOf([d]))}
        />
        <Kpi
          label="Form submissions"
          value={formsWeek}
          current={formsWeek}
          previous={formsPrev}
          hint={`${unread.length} unread`}
          icon={<Inbox />}
          spark={formSpark}
          tone={emergencies.length ? "alert" : "default"}
        />
      </KpiRow>

      <Fill className="grid gap-4 lg:grid-cols-12 lg:grid-rows-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel
          fill
          className="lg:col-span-8"
          title="Website traffic"
          subtitle="Visitors and page views, last 30 days"
          action={<MoreLink to="/admin/analytics">Analytics</MoreLink>}
          bodyClassName="lg:overflow-hidden"
        >
          {sumBy(days, (d) => d.views) ? (
            <TrafficChart rows={days} className="h-56 lg:h-full" />
          ) : (
            <Empty title="Collecting your first visitors" icon={<Eye className="size-5" />}>
              Traffic appears here as soon as people visit the website.
            </Empty>
          )}
        </Panel>

        <Panel fill flush className="lg:col-span-4" title="Needs attention">
          <ul className="divide-y divide-slate-100">
            <Task
              done={!unread.length}
              urgent={emergencies.length > 0}
              to="/admin/requests"
              icon={<Inbox className="size-4" />}
              title={
                unread.length
                  ? `${unread.length} unread form submission${unread.length === 1 ? "" : "s"}`
                  : "All form submissions read"
              }
              body={
                emergencies.length
                  ? `${emergencies.length} marked emergency. Call them back first.`
                  : unread.length
                    ? "Potential customers are waiting for a reply."
                    : "Nothing waiting."
              }
            />
            <Task
              done={!newApplicants.length}
              to="/admin/careers"
              icon={<BriefcaseBusiness className="size-4" />}
              title={
                newApplicants.length
                  ? `${newApplicants.length} new applicant${newApplicants.length === 1 ? "" : "s"}`
                  : liveJobs.length
                    ? `${liveJobs.length} job${liveJobs.length === 1 ? "" : "s"} live`
                    : "No live job listings"
              }
              body={
                newApplicants.length
                  ? "Review resumes and move them along."
                  : liveJobs.length
                    ? "No applicants waiting for review."
                    : "The careers page shows “no current openings.”"
              }
            />
            <Task
              done={!pendingEdits.length}
              to="/admin/launch-review"
              icon={<Rocket className="size-4" />}
              title={
                pendingEdits.length
                  ? `${pendingEdits.length} suggested edit${pendingEdits.length === 1 ? "" : "s"} to address`
                  : "No suggested edits waiting"
              }
              body={
                pendingEdits.length
                  ? "Open Launch readiness to work through them."
                  : "New edits from the review link appear in Launch readiness."
              }
            />
            <Task
              done={!lapsing.length}
              urgent={credentialAlert.expired.length > 0}
              to="/admin/credentials"
              icon={<BadgeCheck className="size-4" />}
              title={
                credentialAlert.expired.length
                  ? `${credentialAlert.expired.length} credential${credentialAlert.expired.length === 1 ? "" : "s"} expired`
                  : credentialAlert.expiring.length
                    ? `${credentialAlert.expiring.length} credential${credentialAlert.expiring.length === 1 ? "" : "s"} expiring soon`
                    : "All credentials current"
              }
              body={
                lapsing.length
                  ? `${lapsing[0]!.name}${lapsing.length > 1 ? ` and ${lapsing.length - 1} more` : ""}. Renew, then update the date.`
                  : "Nothing expires in the next 90 days."
              }
            />
            <Task
              done={!seoProblems}
              to="/admin/website"
              icon={<Search className="size-4" />}
              title={
                seoProblems
                  ? `${seoProblems} page${seoProblems === 1 ? "" : "s"} need search-snippet fixes`
                  : "Every search snippet is healthy"
              }
              body={
                seoProblems
                  ? "Titles or descriptions are longer than Google displays."
                  : "Titles and descriptions fit Google’s limits."
              }
            />
          </ul>
        </Panel>

        <RecentPanel
          className="lg:col-span-8"
          days={days}
          submissions={real}
          applicants={applicants}
          liveJobs={liveJobs.length}
        />

        <LeadMix week={week} formsWeek={formsWeek} className="lg:col-span-4" />
      </Fill>
    </Screen>
  );
}

/* ------------------------------------------------------------- Pieces -- */

type Submissions = Submission[];
type Applicants = Application[];

/** Recent form submissions, applicants and visitor activity, one tab at a time. */
function RecentPanel({
  className,
  days,
  submissions,
  applicants,
  liveJobs,
}: {
  className?: string;
  days: Days;
  submissions: Submissions;
  applicants: Applicants;
  liveJobs: number;
}) {
  const [tab, setTab] = useState<"forms" | "applicants" | "activity">("forms");
  return (
    <Panel fill flush className={className} bodyClassName="flex flex-col lg:overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 pl-2 pr-4">
        <div className="min-w-0 flex-1">
          <Tabs
            className="border-b-0"
            label="Recent"
            value={tab}
            onChange={setTab}
            tabs={[
              {
                value: "forms",
                label: "Form submissions",
                count: submissions.filter((s) => !s.read).length,
              },
              {
                value: "applicants",
                label: "Applicants",
                count: applicants.filter((a) => !a.read).length,
              },
              { value: "activity", label: "Live activity" },
            ]}
          />
        </div>
        <MoreLink
          to={
            tab === "forms"
              ? "/admin/requests"
              : tab === "applicants"
                ? "/admin/careers"
                : "/admin/analytics"
          }
        >
          View all
        </MoreLink>
      </div>
      <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        {tab === "forms" ? (
          submissions.length ? (
            <ul className="divide-y divide-slate-100">
              {submissions.slice(0, 12).map((item) => (
                <li key={item.id}>
                  <Link
                    to="/admin/requests"
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50"
                  >
                    <Initials
                      text={(item.fields.firstName[0] ?? "") + (item.fields.lastName[0] ?? "")}
                      strong={!item.read}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "truncate text-sm text-brand-ink",
                            !item.read && "font-semibold",
                          )}
                        >
                          {item.fields.firstName} {item.fields.lastName}
                        </span>
                        {item.tags?.includes("emergency") ? (
                          <Pill tone="red">Emergency</Pill>
                        ) : !item.read ? (
                          <Pill tone="blue">New</Pill>
                        ) : null}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {item.fields.interest || "General inquiry"}
                        {item.fields.business ? ` · ${item.fields.business}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-slate-400">
                      {timeAgo(item.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <Empty title="No form submissions yet" icon={<Inbox className="size-5" />}>
                Messages from the Contact page appear here the moment they're sent.
              </Empty>
            </div>
          )
        ) : tab === "applicants" ? (
          applicants.length ? (
            <ul className="divide-y divide-slate-100">
              {applicants.slice(0, 12).map((item) => (
                <li key={item.id}>
                  <Link
                    to="/admin/careers"
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50"
                  >
                    <Initials
                      text={(item.firstName[0] ?? "") + (item.lastName[0] ?? "")}
                      strong={!item.read}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-sm text-brand-ink",
                          !item.read && "font-semibold",
                        )}
                      >
                        {item.firstName} {item.lastName}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {item.jobTitle} · {applicationRef(item.number)}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-slate-400">
                      {timeAgo(item.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <Empty title="No applicants yet" icon={<BriefcaseBusiness className="size-5" />}>
                {liveJobs
                  ? "Applications from the careers page appear here."
                  : "Post a job and it goes live on the careers page immediately."}
              </Empty>
            </div>
          )
        ) : (
          <ActivityFeed days={days} />
        )}
      </div>
    </Panel>
  );
}

function QuickLink({
  to,
  icon,
  children,
  primary,
}: {
  to: "/admin/requests" | "/admin/careers" | "/admin/blog";
  icon: ReactNode;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      to={to}
      {...(to === "/admin/requests" ? {} : { search: { new: 1 } })}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[0.85rem] font-medium transition-colors",
        primary
          ? "bg-brand text-white hover:bg-primary-hover"
          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      {icon} {children}
    </Link>
  );
}

function MoreLink({
  to,
  children,
}: {
  to: "/admin/analytics" | "/admin/requests" | "/admin/careers" | "/admin/service-requests";
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline"
    >
      {children} <ArrowRight className="size-3.5" />
    </Link>
  );
}

function Initials({ text, strong }: { text: string; strong: boolean }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold uppercase",
        strong ? "bg-brand text-white" : "bg-mist-soft text-brand",
      )}
    >
      {text}
    </span>
  );
}

function Task({
  done,
  urgent,
  to,
  icon,
  title,
  body,
}: {
  done: boolean;
  urgent?: boolean;
  to:
    | "/admin/requests"
    | "/admin/launch-review"
    | "/admin/website"
    | "/admin/careers"
    | "/admin/credentials";
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <li>
      <Link
        to={to}
        className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
      >
        <span
          className={cn(
            "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full",
            done
              ? "bg-emerald-50 text-emerald-600"
              : urgent
                ? "bg-red-50 text-red-600"
                : "bg-amber-50 text-amber-600",
          )}
        >
          {done ? <CheckCircle2 className="size-4" /> : icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-brand-ink">{title}</span>
          <span className="block truncate text-xs text-slate-500">{body}</span>
        </span>
        <ArrowRight className="mt-1 size-4 shrink-0 text-slate-300" />
      </Link>
    </li>
  );
}

/** How leads arrive: calls, Request Service (Jobber), forms, email, directions. */
function LeadMix({
  week,
  formsWeek,
  className,
}: {
  week: Days;
  formsWeek: number;
  className?: string;
}) {
  const rows = [
    { label: "Request Service opened", value: ev(week, "request_service"), color: "#334a76" },
    { label: "Office calls", value: ev(week, "call_office"), color: "#5a74a8" },
    { label: "24/7 emergency calls", value: ev(week, "call_emergency"), color: "#c8102e" },
    { label: "Form submissions", value: formsWeek, color: "#8ea0c8" },
    { label: "Email clicks", value: ev(week, "email"), color: "#b9c0d8" },
    { label: "Directions", value: ev(week, "directions"), color: "#d7dcea" },
  ];
  const total = Math.max(
    1,
    sumBy(rows, (row) => row.value),
  );
  const sent = ev(week, "request_sent");
  const opens = ev(week, "request_service");
  return (
    <Panel
      title="How leads come in"
      subtitle="Last 7 full days"
      fill
      className={className}
      action={<MoreLink to="/admin/service-requests">Requests</MoreLink>}
    >
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        {rows.map((row) =>
          row.value ? (
            <span
              key={row.label}
              style={{ width: `${(row.value / total) * 100}%`, background: row.color }}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-3 space-y-1.5">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2.5 text-slate-700">
              <span className="size-2.5 rounded-full" style={{ background: row.color }} />
              {row.label}
            </span>
            <span className="tabular-nums">
              <span className="font-semibold text-brand-ink">{row.value}</span>
              <span className="ml-2 inline-block w-9 text-right text-xs text-slate-400">
                {Math.round((row.value / total) * 100)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">Jobber requests completed</span>
          <span className="font-semibold text-brand-ink">
            {sent} of {opens}
            <span className="ml-1.5 text-xs font-medium text-slate-400">
              {opens ? Math.round((sent / opens) * 100) : 0}%
            </span>
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-emerald-600"
            style={{ width: `${opens ? Math.min(100, (sent / opens) * 100) : 0}%` }}
          />
        </div>
      </div>
    </Panel>
  );
}

/** Live feed of what visitors are doing right now. */
function ActivityFeed({ days }: { days: Days }) {
  const requests = days
    .flatMap((d) => d.requests ?? [])
    .map((item) => ({
      t: item.t,
      icon: <ClipboardCheck className="size-3.5" />,
      tone:
        item.event === "request_sent"
          ? "text-emerald-600 bg-emerald-50"
          : "text-brand bg-mist-soft",
      text: item.event === "request_sent" ? "Sent a service request" : "Opened Request Service",
      where: `${pageLabel(item.path)}${item.city ? ` · ${item.city}` : ""}`,
    }));
  const contacts = days
    .flatMap((d) => d.contacts ?? [])
    .map((item) => ({
      t: item.t,
      icon: <Phone className="size-3.5" />,
      tone: item.event === "call_emergency" ? "text-red-600 bg-red-50" : "text-brand bg-mist-soft",
      text: EVENTS[item.event as keyof typeof EVENTS] ?? item.event,
      where: `${pageLabel(item.path)}${item.city ? ` · ${item.city}` : ""}`,
    }));
  const views = days
    .flatMap((d) => d.recent)
    .map((item) => ({
      t: item.t,
      icon: <Eye className="size-3.5" />,
      tone: "text-slate-500 bg-slate-100",
      text: `Viewed ${pageLabel(item.path)}`,
      where: [item.device, item.place ?? item.country].filter(Boolean).join(" · "),
    }));
  const feed = [...requests, ...contacts, ...views]
    .sort((a, b) => b.t.localeCompare(a.t))
    .slice(0, 14);
  return (
    <>
      {feed.length ? (
        <ol className="relative space-y-0 px-4 py-3">
          {feed.map((item, index) => (
            <li key={`${item.t}-${index}`} className="relative flex gap-3 pb-3.5 last:pb-0">
              {index < feed.length - 1 ? (
                <span
                  className="absolute left-[0.81rem] top-7 h-[calc(100%-1.25rem)] w-px bg-slate-200"
                  aria-hidden="true"
                />
              ) : null}
              <span
                className={cn(
                  "relative grid size-[1.65rem] shrink-0 place-items-center rounded-full",
                  item.tone,
                )}
              >
                {item.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-slate-800">{item.text}</span>
                <span className="block truncate text-xs text-slate-500">
                  {item.where} · {timeAgo(item.t)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="p-4">
          <Empty title="Waiting for visitors" icon={<Eye className="size-5" />}>
            Page views, calls and service requests stream in here.
          </Empty>
        </div>
      )}
    </>
  );
}
