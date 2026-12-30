/**
 * Command center: the platform at a glance on one screen. Leads this week,
 * what the website earns (jobs won from website leads), traffic, what needs
 * attention, and recent leads and applicants.
 */
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Eye,
  FileText,
  Trophy,
  Inbox,
  Rocket,
  PenLine,
  Phone,
  Plus,
  Search,
  Users,
  Activity,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { EVENTS, pacificDate, type Submission } from "@/data/admin";
import {
  isWebsiteLead,
  leadStage,
  leadStageLabel,
  leadSummary,
  waitingText,
  type LeadSummary,
} from "@/data/leads";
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
  PanelExpandButton,
  Pill,
  Screen,
  Sparkline,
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
import { Funnel, Gauge } from "./charts";
import { money, moneyFull } from "./contract-fit";
import { leadName, stageTone } from "./lead-ui";
import { VIZ } from "./chart-utils";
import { isExpired } from "@/lib/credentials/model";
import { daysLeft, dueSoon, isOpenStage, pipelineSummary } from "@/data/pipeline";
import { usePipeline } from "./BidPipeline";

type Days = Analytics["current"];

const ev = (rows: Days, name: string) => sumBy(rows, (d) => d.events[name] ?? 0);
const callsOf = (rows: Days) => ev(rows, "call_emergency") + ev(rows, "call_office");

export function DashboardScreen() {
  const { data, isLoading } = useAdminData();
  const launch = useLaunchReview();
  const month = useAnalytics(30);
  const careers = useCareers();
  const credentialsQuery = useAdminCredentials();
  const pipeline = usePipeline();
  if (isLoading || !data || month.isLoading || !month.data)
    return <Loading label="Loading your command center…" />;

  const days = month.data.current;
  // Compare the last 7 complete days with the 7 before them (today is still in progress).
  const week = days.slice(-8, -1);
  const lastWeek = days.slice(-15, -8);
  const spark = (pick: (d: Days[number]) => number) => days.slice(-15).map(pick);

  const visitors = sumBy(week, (d) => d.visitorCount);
  const calls = callsOf(week);
  const real = data.submissions.filter((s) => !s.spam);
  // Forms counted on the same Pacific-time days as the traffic numbers.
  const formsOn = (dates: string[]) =>
    real.filter((s) => dates.includes(pacificDate(new Date(s.createdAt)))).length;
  const formsWeek = formsOn(week.map((d) => d.date));
  const formsPrev = formsOn(lastWeek.map((d) => d.date));
  // Real contact only (see LEAD_EVENTS). Backup-form requests are already form submissions.
  const leadsOn = (rows: Days, forms: number) =>
    callsOf(rows) + ev(rows, "email") + ev(rows, "request_sent") + forms;
  const leads = leadsOn(week, formsWeek);
  const leadSpark = days.slice(-15).map((d) => leadsOn([d], formsOn([d.date])));
  // The sales pipeline: every lead for follow-ups, website leads for revenue.
  const pipelineAll = leadSummary(real);
  const earned = leadSummary(real.filter(isWebsiteLead));
  const waiting = pipelineAll.followUps;

  const unread = real.filter((s) => !s.read);
  const emergencies = unread.filter((s) => s.tags?.includes("emergency"));
  const pendingEdits = (launch.data?.feedback ?? []).filter(
    (item) => item.status === "open" || item.status === "in_progress",
  );
  const seoProblems = sitePages.filter((page) => seoIssues(page).length).length;
  const credentialAlert = credentialAlerts(credentialsQuery.data?.items ?? []);
  // Health dials: page sign-off, verified credentials, healthy search snippets.
  const reviewPages = launch.data?.inventory?.pages ?? [];
  const signedOff = reviewPages.filter(
    (page) => launch.data?.decisions.pages[page.path]?.status === "approved",
  ).length;
  const today = new Date().toLocaleDateString("en-CA");
  const published = (credentialsQuery.data?.items ?? []).filter(
    (item) => !item.deletedAt && item.isPublished,
  );
  const verified = published.filter(
    (item) => item.private.verificationStatus === "verified" && !isExpired(item, today),
  ).length;
  const lapsing = [...credentialAlert.expired, ...credentialAlert.expiring];
  const jobs = careers.data?.jobs ?? [];
  const applicants = (careers.data?.applications ?? []).filter((a) => !a.spam);
  const newApplicants = applicants.filter((a) => !a.read);
  const liveJobs = jobs.filter((job) => isLive(job));

  // Federal bids: tracked, unsubmitted and due within a week, soonest first.
  const bids = pipeline.data?.bids ?? [];
  const bidSummary = pipelineSummary(bids);
  const bidsDue = bids
    .filter((bid) => dueSoon(bid))
    .sort((a, b) => (a.notice.due ?? "").localeCompare(b.notice.due ?? ""));
  const nextBid = bidsDue[0];
  const nextBidDays = nextBid ? daysLeft(nextBid.notice.due) : null;
  const pursuing = bids.filter((bid) => isOpenStage(bid.stage)).length;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <Screen>
      <header className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[1.9rem] font-semibold uppercase leading-none tracking-[0.04em] text-[var(--lux-ink)] [text-shadow:0_1px_0_rgb(255_255_255/0.9)]">
            {greeting}
          </h1>
          <p className="mt-1.5 text-[0.88rem] text-slate-500 lg:truncate">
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
            {unread.length ? `${unread.length} unread` : "Leads"}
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
          to="/admin/analytics"
        />
        <Kpi
          label="Leads"
          value={leads.toLocaleString()}
          current={leads}
          previous={leadsOn(lastWeek, formsPrev)}
          hint={
            emergencies.length
              ? `${emergencies.length} emergenc${emergencies.length === 1 ? "y" : "ies"} waiting for a reply`
              : `${calls} call${calls === 1 ? "" : "s"} · ${formsWeek} form${formsWeek === 1 ? "" : "s"} · ${ev(week, "request_sent")} Jobber`
          }
          icon={<Inbox />}
          spark={leadSpark}
          tone={emergencies.length ? "alert" : "default"}
          to="/admin/requests"
        />
        <Kpi
          label="Won from the website"
          value={money(earned.wonValue)}
          current={earned.wonValue}
          previous={earned.wonValueLastYear}
          hint={
            earned.wonCount
              ? `${earned.wonCount} job${earned.wonCount === 1 ? "" : "s"} in ${earned.year} · vs same date last year`
              : `Mark leads Won to track ${earned.year} revenue`
          }
          icon={<Trophy />}
          spark={earned.wonByMonth.map((month) => month.value)}
          to="/admin/requests"
          search={{ layout: "board" }}
        />
        <Kpi
          label="Open quotes"
          value={money(earned.quotedValue)}
          hint={`${earned.quotedCount} quote${earned.quotedCount === 1 ? "" : "s"} waiting · ${waiting.length} need${waiting.length === 1 ? "s" : ""} a follow-up`}
          icon={<FileText />}
          to="/admin/requests"
          search={{ layout: "board" }}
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

        <Panel
          fill
          flush
          className="order-first lg:order-none lg:col-span-4"
          title="Health & attention"
        >
          <div
            aria-label="Platform health"
            className="grid grid-cols-3 gap-1 border-b border-slate-100 px-2 pb-3 pt-3.5"
          >
            <Gauge
              size={80}
              value={reviewPages.length ? signedOff / reviewPages.length : 0}
              label="Pages signed off"
              detail={`${signedOff} of ${reviewPages.length || "—"}`}
              color={VIZ.good}
            />
            <Gauge
              size={80}
              value={published.length ? verified / published.length : 0}
              label="Credentials verified"
              detail={`${verified} of ${published.length || "—"}`}
              color={VIZ.brand}
            />
            <Gauge
              size={80}
              value={sitePages.length ? (sitePages.length - seoProblems) / sitePages.length : 0}
              label="Search snippets"
              detail={`${sitePages.length - seoProblems} of ${sitePages.length} healthy`}
              color={VIZ.teal}
            />
          </div>
          <ul className="divide-y divide-slate-100">
            <Task
              done={!unread.length && !waiting.length}
              urgent={emergencies.length > 0}
              to="/admin/requests"
              icon={<Inbox className="size-4" />}
              title={
                unread.length
                  ? `${unread.length} unread lead${unread.length === 1 ? "" : "s"}`
                  : waiting.length
                    ? `${waiting.length} lead${waiting.length === 1 ? "" : "s"} need${waiting.length === 1 ? "s" : ""} a follow-up`
                    : "Every lead has heard back"
              }
              body={
                emergencies.length
                  ? `${emergencies.length} marked emergency. Call them back first.`
                  : unread.length
                    ? "Potential customers are waiting for a reply."
                    : waiting[0]
                      ? `${leadName(waiting[0].item)}: ${waiting[0].followUp.reason.toLowerCase()} (${waitingText(waiting[0].followUp.waitingMs)}).`
                      : "Nothing waiting."
              }
            />
            <Task
              done={!bidsDue.length}
              urgent={bidSummary.overdue > 0 || (nextBidDays !== null && nextBidDays <= 2)}
              to="/admin/contracts"
              icon={<ClipboardList className="size-4" />}
              title={
                bidsDue.length
                  ? `${bidsDue.length} federal bid${bidsDue.length === 1 ? "" : "s"} due this week`
                  : pursuing
                    ? `${pursuing} bid${pursuing === 1 ? "" : "s"} in the pipeline`
                    : "No bids in the pipeline"
              }
              body={
                nextBid
                  ? `${nextBid.notice.title}: ${
                      nextBidDays !== null && nextBidDays < 0
                        ? "deadline passed. Update its status."
                        : nextBidDays === 0
                          ? "due today."
                          : `due in ${nextBidDays} day${nextBidDays === 1 ? "" : "s"}.`
                    }`
                  : pursuing
                    ? "Nothing due in the next 7 days."
                    : "Track open bids from Gov contracts to see deadlines here."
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

        <EarningsPanel summary={earned} className="lg:col-span-4" />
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
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[rgb(13_24_48/0.06)] bg-gradient-to-b from-[#fbfcfd] to-white pl-2 pr-3 sm:pl-3">
        <div className="min-w-0 flex-1">
          <Tabs
            variant="underline"
            label="Recent"
            value={tab}
            onChange={setTab}
            tabs={[
              {
                value: "forms",
                label: (
                  <>
                    <span>Leads</span>
                  </>
                ),
                icon: <Inbox />,
                count: submissions.filter((s) => !s.read).length,
                alert: submissions.some((s) => !s.read && s.tags?.includes("emergency")),
              },
              {
                value: "applicants",
                label: "Applicants",
                icon: <Users />,
                count: applicants.filter((a) => !a.read).length,
              },
              {
                value: "activity",
                label: (
                  <>
                    <span className="sm:hidden">Live</span>
                    <span className="hidden sm:inline">Live activity</span>
                  </>
                ),
                icon: <Activity />,
              },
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
        <PanelExpandButton />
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
                          {leadName(item)}
                        </span>
                        {item.tags?.includes("emergency") && leadStage(item) === "new" ? (
                          <Pill tone="red">Emergency</Pill>
                        ) : (
                          <Pill tone={stageTone[leadStage(item)]}>
                            {leadStageLabel(leadStage(item))}
                          </Pill>
                        )}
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
              <Empty title="No leads yet" icon={<Inbox className="size-5" />}>
                Messages from the Contact page appear here the moment they’re sent.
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
        "inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[0.86rem] font-medium",
        primary ? "lux-press" : "lux-press-light",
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
        strong ? "lux-press" : "lux-key text-brand",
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
    | "/admin/credentials"
    | "/admin/contracts";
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

/**
 * What the website earns: jobs won from website leads this year, quotes still
 * open, how leads move through the pipeline and who's waiting on a reply.
 * Fed by the stages and job values set in Leads.
 */
function EarningsPanel({ summary, className }: { summary: LeadSummary; className?: string }) {
  const pipelineLink = (
    <Link
      to="/admin/requests"
      search={{ layout: "board" }}
      className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline"
    >
      Pipeline <ArrowRight className="size-3.5" />
    </Link>
  );
  if (!summary.total)
    return (
      <Panel title="What the website earns" fill className={className} action={pipelineLink}>
        <Empty title="No website leads yet" icon={<Trophy className="size-5" />}>
          Contact form leads land in Leads on their own. Log calls and Jobber requests there too,
          then mark jobs Won with their value to see revenue here.
        </Empty>
      </Panel>
    );
  const months = summary.wonByMonth.map((month) => month.value);
  const reply = summary.medianReplyHours;
  return (
    <Panel
      title="What the website earns"
      subtitle={`Jobs won from website leads in ${summary.year}`}
      fill
      className={className}
      action={pipelineLink}
    >
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="lux-figure text-[2rem] font-semibold leading-none">
            {moneyFull(summary.wonValue)}
          </p>
          <p className="mt-1.5 text-[0.76rem] text-slate-500">
            {summary.wonCount} job{summary.wonCount === 1 ? "" : "s"} won
            {summary.wonValueAllTime > summary.wonValue
              ? ` · ${money(summary.wonValueAllTime)} all time`
              : ""}
          </p>
        </div>
        {months.some(Boolean) ? (
          <span className="shrink-0" title="Won per month, last 12 months">
            <Sparkline values={months} className="h-9 w-28" tone="brand" />
          </span>
        ) : null}
      </div>
      {summary.wonWithoutValue ? (
        <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[0.74rem] text-amber-900 ring-1 ring-inset ring-amber-200">
          {summary.wonWithoutValue} won job{summary.wonWithoutValue === 1 ? " has" : "s have"} no
          amount yet, so {summary.wonWithoutValue === 1 ? "it isn’t" : "they aren’t"} in this total.
        </p>
      ) : null}

      <dl className="mt-3.5 grid grid-cols-3 gap-2 border-y border-slate-100 py-3">
        {(
          [
            ["Open quotes", money(summary.quotedValue)],
            ["Win rate", summary.winRate === null ? "—" : `${Math.round(summary.winRate * 100)}%`],
            [
              "First reply",
              reply === null
                ? "—"
                : reply < 1
                  ? "< 1 hr"
                  : reply < 48
                    ? `${Math.round(reply)} hr`
                    : `${Math.round(reply / 24)} days`,
            ],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="truncate text-[0.7rem] text-slate-500">{label}</dt>
            <dd className="mt-0.5 truncate text-[0.95rem] font-semibold tabular-nums text-[var(--lux-ink)]">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-3.5">
        <p className="mb-2 text-[0.72rem] font-semibold text-slate-500">From lead to booked job</p>
        <Funnel
          stages={[
            { label: "Leads", value: summary.reached[0] },
            { label: "Contacted", value: summary.reached[1] },
            { label: "Quoted", value: summary.reached[2] },
            { label: "Won", value: summary.reached[3] },
          ]}
        />
      </div>

      {summary.followUps.length ? (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="mb-1.5 text-[0.72rem] font-semibold text-slate-500">Waiting on you</p>
          <ul className="space-y-1">
            {summary.followUps.slice(0, 3).map(({ item, followUp }) => (
              <li key={item.id}>
                <Link
                  to="/admin/requests"
                  className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[0.8rem] transition-colors hover:bg-slate-50"
                >
                  <Pill tone={stageTone[leadStage(item)]}>{leadStageLabel(leadStage(item))}</Pill>
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-800">
                    {leadName(item)}
                  </span>
                  <span className="shrink-0 text-[0.72rem] font-medium text-amber-700">
                    {waitingText(followUp.waitingMs)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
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
