/**
 * Careers: post and manage job listings (they publish to /careers the moment
 * they're saved as Live) and work through applicants — stage, rating, notes,
 * resume download.
 */
import { getRouteApi } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileText,
  Flame,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  APPLICATION_STAGES,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  INTERVIEW_TYPES,
  JOB_STATUSES,
  PIPELINE_STEPS,
  WORKPLACES,
  stageInfo,
  applicationRef,
  emptyJob,
  isLive,
  jobLocation,
  payProblem,
  payRange,
  postedAgo,
  type Application,
  type ApplicationStage,
  type Job,
  type JobInput,
  type JobStatus,
  type Interview,
} from "@/data/careers";
import { csvEscape } from "@/data/admin";
import { divisions, INDEED_URL } from "@/data/site";
import { getResume } from "@/lib/careers-api";
import { cn } from "@/lib/utils";
import { CareersInsights } from "./CareersInsights";
import {
  Button,
  Drawer,
  DrawerFooter,
  Empty,
  Field,
  Fill,
  FormSection,
  SwitchRow,
  Kpi,
  KpiRow,
  Loading,
  Screen,
  PageHeader,
  Panel,
  Pill,
  Segmented,
  Tabs,
  inputClass,
  timeAgo,
  useAnalytics,
  useCareers,
  useDeleteApplication,
  useDeleteJob,
  useDuplicateJob,
  useSaveJob,
  useSetJobStatus,
  useUpdateApplication,
  type PillTone,
  EmptyNote,
} from "./kit";

const route = getRouteApi("/admin/careers");

const STATUS_TONE: Record<JobStatus, PillTone> = {
  open: "green",
  draft: "slate",
  paused: "amber",
  closed: "red",
};
const STAGE_TONE: Record<ApplicationStage, PillTone> = {
  new: "blue",
  reviewing: "brand",
  screen: "brand",
  interview: "amber",
  offer: "green",
  hired: "green",
  declined: "slate",
  withdrawn: "slate",
};
const statusLabel = (status: JobStatus) =>
  JOB_STATUSES.find((item) => item.id === status)?.label ?? status;
const stageLabel = (stage: ApplicationStage) =>
  APPLICATION_STAGES.find((item) => item.id === stage)?.label ?? stage;
const divisionTitle = (slug: string) =>
  divisions.find((division) => division.slug === slug)?.title ?? "Company-wide";

export function CareersScreen() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { data, isLoading, error } = useCareers();
  const analytics = useAnalytics(30);
  const [tab, setTab] = useState<"jobs" | "applicants" | "insights">("jobs");
  const [editing, setEditing] = useState<Job | "new" | null>(null);
  const [applicant, setApplicant] = useState<string | null>(null);
  const [jobFilter, setJobFilter] = useState<string>("all");

  // ?new=1 (from the command palette) opens a blank job.
  useEffect(() => {
    if (search.new) {
      setEditing("new");
      void navigate({ search: {}, replace: true });
    }
  }, [search.new, navigate]);

  const views = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const day of analytics.data?.current ?? [])
      for (const [path, count] of Object.entries(day.pages))
        if (path.startsWith("/careers")) totals[path] = (totals[path] ?? 0) + count;
    return totals;
  }, [analytics.data]);

  if (isLoading) return <Loading label="Loading careers…" />;
  if (error || !data)
    return (
      <Empty title="Careers couldn’t load" icon={<BriefcaseBusiness className="size-5" />}>
        Refresh the page to try again.
      </Empty>
    );

  const { jobs, applications } = data;
  const real = applications.filter((item) => !item.spam);
  const live = jobs.filter((job) => isLive(job));
  const unread = real.filter((item) => !item.read).length;
  const weekAgo = Date.now() - 7 * 86_400_000;
  const thisWeek = real.filter((item) => new Date(item.createdAt).getTime() > weekAgo).length;
  const inInterview = real.filter((item) =>
    ["screen", "interview", "offer"].includes(item.stage),
  ).length;
  const upcomingInterviews = real.filter(
    (item) => item.interview && new Date(item.interview.at).getTime() > Date.now(),
  ).length;
  const hired = real.filter((item) => item.stage === "hired").length;
  const perJob = (id: string) => real.filter((item) => item.jobId === id).length;
  const spark = Array.from({ length: 14 }, (_, index) => {
    const day = new Date(Date.now() - (13 - index) * 86_400_000).toISOString().slice(0, 10);
    return real.filter((item) => item.createdAt.slice(0, 10) === day).length;
  });

  const current = applicant ? applications.find((item) => item.id === applicant) : undefined;

  return (
    <Screen>
      <PageHeader
        title="Careers"
        description="Post jobs and manage applicants. Live jobs appear on the careers page instantly."
        actions={
          <>
            <a
              href="/careers"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye className="size-4 text-slate-500" /> Careers page
            </a>
            <Button onClick={() => setEditing("new")}>
              <Plus className="size-4" /> Post a job
            </Button>
          </>
        }
      />

      <KpiRow>
        <Kpi
          label="Live jobs"
          value={live.length}
          hint={`${jobs.length} total · ${jobs.filter((j) => j.status === "draft").length} drafts`}
          icon={<BriefcaseBusiness className="size-4" />}
        />
        <Kpi
          label="Applicants this week"
          value={thisWeek}
          hint={`${real.length} all time`}
          icon={<Users className="size-4" />}
          spark={spark}
        />
        <Kpi
          label="Waiting for review"
          value={unread}
          hint="New, not opened yet"
          icon={<UserRound className="size-4" />}
          tone={unread ? "alert" : "default"}
        />
        <Kpi
          label="In interviews & offers"
          value={inInterview}
          hint={`${upcomingInterviews} booked · ${hired} hired`}
          icon={<CheckCircle2 className="size-4" />}
        />
      </KpiRow>

      <Tabs
        label="Careers views"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "jobs", label: "Job listings", count: jobs.length },
          { value: "applicants", label: "Applicants", count: real.length },
          { value: "insights", label: "Hiring insights" },
        ]}
      />

      <Fill className="flex flex-col">
        {tab === "jobs" ? (
          <JobList
            jobs={jobs}
            perJob={perJob}
            views={views}
            onEdit={setEditing}
            onApplicants={(id) => {
              setJobFilter(id);
              setTab("applicants");
            }}
            onNew={() => setEditing("new")}
          />
        ) : tab === "insights" ? (
          <div className="lg:h-full lg:overflow-y-auto">
            <CareersInsights
              jobs={jobs}
              applications={applications}
              views={views}
              onApplicants={(id) => {
                setJobFilter(id);
                setTab("applicants");
              }}
            />
          </div>
        ) : (
          <ApplicantList
            applications={applications}
            jobs={jobs}
            jobFilter={jobFilter}
            setJobFilter={setJobFilter}
            onOpen={setApplicant}
          />
        )}
      </Fill>

      {editing ? (
        <JobEditor job={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
      {current ? (
        <ApplicantDrawer application={current} onClose={() => setApplicant(null)} />
      ) : null}
    </Screen>
  );
}

/* ------------------------------------------------------------ Listings -- */

function JobList({
  jobs,
  perJob,
  views,
  onEdit,
  onApplicants,
  onNew,
}: {
  jobs: Job[];
  perJob: (id: string) => number;
  views: Record<string, number>;
  onEdit: (job: Job) => void;
  onApplicants: (id: string) => void;
  onNew: () => void;
}) {
  const [status, setStatus] = useState<"all" | JobStatus>("all");
  const [query, setQuery] = useState("");
  const setJobStatus = useSetJobStatus();
  const duplicate = useDuplicateJob();
  const remove = useDeleteJob();

  const shown = jobs.filter((job) => {
    if (status !== "all" && job.status !== status) return false;
    const q = query.trim().toLowerCase();
    return (
      !q ||
      [job.title, job.department, job.city, divisionTitle(job.division), job.type]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  });
  const count = (id: JobStatus) => jobs.filter((job) => job.status === id).length;

  if (!jobs.length)
    return (
      <Panel fill>
        <div className="mx-auto max-w-md py-10 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-mist-soft text-brand">
            <BriefcaseBusiness className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-brand-ink">Post your first job</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Jobs you set to <strong>Live</strong> appear on the careers page right away. Until then,
            it tells visitors there are no current openings, links to RAS on Indeed and invites them
            to join the talent network.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={onNew}>
              <Plus className="size-4" /> Post a job
            </Button>
            <a
              href={INDEED_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              RAS on Indeed
            </a>
          </div>
        </div>
      </Panel>
    );

  return (
    <Panel fill flush bodyClassName="flex flex-col lg:overflow-hidden">
      <div className="flex shrink-0 flex-col gap-3 border-b border-slate-100 px-4 py-2.5 md:flex-row md:items-center md:justify-between">
        <Segmented
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: `All (${jobs.length})` },
            ...JOB_STATUSES.map((item) => ({
              value: item.id,
              label: `${item.label} (${count(item.id)})`,
            })),
          ]}
        />
        <label className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            className={cn(inputClass, "pl-9")}
            placeholder="Search jobs…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {shown.length ? (
        <ul className="divide-y divide-slate-100 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {shown.map((job) => {
            const applicants = perJob(job.id);
            const seen = views[`/careers/${job.slug}`] ?? 0;
            const expired = job.status === "open" && !isLive(job);
            return (
              <li
                key={job.id}
                className="grid gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1fr)_9.5rem_7rem_7rem_2.5rem] lg:items-center lg:gap-5"
              >
                <button
                  type="button"
                  onClick={() => onEdit(job)}
                  className="group min-w-0 text-left"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-brand-ink group-hover:underline">
                      {job.title}
                    </span>
                    {job.featured ? (
                      <Pill tone="brand">
                        <Star className="size-3" /> Featured
                      </Pill>
                    ) : null}
                    {job.urgent ? (
                      <Pill tone="red">
                        <Flame className="size-3" /> Hiring now
                      </Pill>
                    ) : null}
                    {expired ? <Pill tone="amber">Past closing date</Pill> : null}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[0.82rem] text-slate-500">
                    <span>{divisionTitle(job.division)}</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" /> {jobLocation(job)}
                    </span>
                    <span>{job.type}</span>
                    {payRange(job) ? <span>{payRange(job)}</span> : null}
                    <span>
                      {job.postedAt ? postedAgo(job.postedAt) : `Edited ${timeAgo(job.updatedAt)}`}
                    </span>
                  </span>
                </button>

                <label className="flex items-center gap-2 text-sm lg:block">
                  <span className="text-slate-500 lg:sr-only">Status</span>
                  <select
                    value={job.status}
                    onChange={(event) =>
                      setJobStatus.mutate({ id: job.id, status: event.target.value as JobStatus })
                    }
                    className={cn(
                      "w-full max-w-[11rem] rounded-lg border px-2.5 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                      job.status === "open"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : job.status === "paused"
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : job.status === "closed"
                            ? "border-rose-200 bg-rose-50 text-rose-800"
                            : "border-slate-200 bg-white text-slate-700",
                    )}
                    aria-label={`Status of ${job.title}`}
                  >
                    {JOB_STATUSES.map((item) => {
                      // Going live needs a pay range (California pay transparency).
                      const blocked =
                        item.id === "open" && job.status !== "open" && Boolean(payProblem(job));
                      return (
                        <option key={item.id} value={item.id} disabled={blocked}>
                          {blocked ? `${item.label} (add pay range first)` : item.label}
                        </option>
                      );
                    })}
                  </select>
                </label>

                <div className="flex gap-6 lg:contents">
                  <button
                    type="button"
                    onClick={() => onApplicants(job.id)}
                    className="text-left text-sm hover:underline"
                  >
                    <span className="block font-semibold tabular-nums text-brand-ink">
                      {applicants}
                    </span>
                    <span className="text-xs text-slate-500">applicants</span>
                  </button>
                  <span className="text-sm">
                    <span className="block font-semibold tabular-nums text-brand-ink">{seen}</span>
                    <span className="text-xs text-slate-500">views (30 days)</span>
                  </span>
                </div>

                <RowMenu
                  label={`Actions for ${job.title}`}
                  items={[
                    { label: "Edit", icon: Pencil, run: () => onEdit(job) },
                    {
                      label: isLive(job) ? "View on site" : "Preview",
                      icon: Eye,
                      run: () => window.open(`/careers/${job.slug}`, "_blank", "noreferrer"),
                    },
                    {
                      label: "Duplicate as draft",
                      icon: Copy,
                      run: () => duplicate.mutate(job.id),
                    },
                    {
                      label: "Delete",
                      icon: Trash2,
                      danger: true,
                      run: () => {
                        if (
                          window.confirm(
                            `Delete “${job.title}”? It disappears from the site. Applications for it are kept.`,
                          )
                        )
                          remove.mutate(job.id);
                      },
                    },
                  ]}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyNote icon={<Search aria-hidden="true" />} className="py-12">
          No jobs match. Try another search or filter.
        </EmptyNote>
      )}
    </Panel>
  );
}

function RowMenu({
  label,
  items,
}: {
  label: string;
  items: { label: string; icon: typeof Pencil; run: () => void; danger?: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !box.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div
      ref={box}
      className="relative justify-self-end max-lg:absolute max-lg:right-3 max-lg:top-3 lg:static"
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={label}
        aria-expanded={open}
        className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
      >
        <MoreHorizontal className="size-5" />
      </button>
      {open ? (
        <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setOpen(false);
                item.run();
              }}
              className={cn(
                "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm",
                item.danger ? "text-rose-700 hover:bg-rose-50" : "text-slate-700 hover:bg-slate-50",
              )}
            >
              <item.icon className="size-4 opacity-70" /> {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------- Job editor -- */

type Draft = Omit<
  JobInput,
  | "responsibilities"
  | "requirements"
  | "preferred"
  | "certifications"
  | "benefits"
  | "payMin"
  | "payMax"
  | "closesAt"
> & {
  responsibilities: string;
  requirements: string;
  preferred: string;
  certifications: string;
  benefits: string;
  payMin: string;
  payMax: string;
  closesAt: string;
};

function toDraft(job: JobInput): Draft {
  return {
    ...job,
    responsibilities: job.responsibilities.join("\n"),
    requirements: job.requirements.join("\n"),
    preferred: job.preferred.join("\n"),
    certifications: job.certifications.join("\n"),
    benefits: job.benefits.join("\n"),
    payMin: job.payMin === null ? "" : String(job.payMin),
    payMax: job.payMax === null ? "" : String(job.payMax),
    closesAt: job.closesAt ?? "",
  };
}

const toLines = (value: string) =>
  value
    .split("\n")
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);
const toMoney = (value: string) => {
  const number = Number(value.replace(/[$,\s]/g, ""));
  return value.trim() && Number.isFinite(number) ? number : null;
};

function JobEditor({ job, onClose }: { job: Job | null; onClose: () => void }) {
  const save = useSaveJob();
  const [start] = useState<Draft>(() => toDraft(job ?? emptyJob()));
  const [draft, setDraft] = useState<Draft>(start);
  const [problem, setProblem] = useState("");
  const [tried, setTried] = useState(false);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const dirty = JSON.stringify(draft) !== JSON.stringify(start);

  // What a live posting can't go without (drafts only need a title).
  const remote = draft.workplace === "Remote";
  const payMinValue = toMoney(draft.payMin);
  const payMaxValue = toMoney(draft.payMax);
  const payError =
    payMinValue !== null && payMaxValue !== null && payMaxValue < payMinValue
      ? "The top of the range is lower than the bottom."
      : undefined;
  // California pay transparency: a live posting needs a shown pay range.
  const payIssue = payProblem({ payMin: payMinValue, payMax: payMaxValue, showPay: true });
  const needs = {
    title: draft.title.trim().length >= 2,
    location: remote || (draft.city.trim().length > 0 && draft.state.trim().length === 2),
    summary: draft.summary.trim().length >= 30,
    about: draft.about.trim().length >= 40,
    duties: toLines(draft.responsibilities).length > 0,
    requirements: toLines(draft.requirements).length > 0,
    pay: !payIssue,
  };
  const missing = [
    !needs.title && "a job title",
    !needs.location && "a city and state",
    !needs.summary && "a summary (30+ characters)",
    !needs.about && "an “About the role” paragraph",
    !needs.duties && "at least one duty",
    !needs.requirements && "at least one requirement",
    !needs.pay && "a pay range (California requires one on every posting)",
  ].filter((value): value is string => Boolean(value));
  const doneCount = Object.values(needs).filter(Boolean).length;
  const linkError =
    draft.externalUrl && !/^https?:\/\//.test(draft.externalUrl)
      ? "Links must start with https://"
      : undefined;
  const show = (ok: boolean, message: string) => (tried && !ok ? message : undefined);

  const close = () => {
    if (dirty && !window.confirm("Close without saving your changes?")) return;
    onClose();
  };

  const submit = (status?: JobStatus) => {
    setProblem("");
    setTried(true);
    const target = status ?? draft.status;
    if (!needs.title) return setProblem("Give the job a title.");
    if (payError) return setProblem(payError);
    if (linkError) return setProblem("The Indeed link must start with https://");
    if (target === "open" && missing.length)
      return setProblem(`To publish, add ${joinList(missing)}. Or save it as a draft.`);
    if (target === "open" && payIssue) return setProblem(`${payIssue} Or save it as a draft.`);
    const input: JobInput & { id?: string } = {
      ...draft,
      responsibilities: toLines(draft.responsibilities),
      requirements: toLines(draft.requirements),
      preferred: toLines(draft.preferred),
      certifications: toLines(draft.certifications),
      benefits: toLines(draft.benefits),
      payMin: payMinValue,
      payMax: payMaxValue,
      // Pay always shows: California requires the range on every posting.
      showPay: true,
      closesAt: draft.closesAt,
      openings: Math.max(1, Math.round(Number(draft.openings) || 1)),
      status: target,
      ...(job ? { id: job.id } : {}),
    };
    save.mutate(input, {
      onSuccess: onClose,
      onError: (error) => setProblem(error instanceof Error ? error.message : "Couldn’t save."),
    });
  };

  const preview = payRange({
    payMin: payMinValue,
    payMax: payMaxValue,
    payPeriod: draft.payPeriod,
    showPay: true,
  });
  const hasDetails = Boolean(draft.schedule || draft.travel || draft.closesAt || draft.externalUrl);

  return (
    <Drawer
      label={job ? `Edit ${job.title}` : "Post a job"}
      title={job ? draft.title || "Edit job" : "Post a job"}
      icon={<BriefcaseBusiness />}
      subtitle={
        job ? (
          <span className="flex flex-wrap items-center gap-1.5">
            /careers/{job.slug}
            <Pill tone={STATUS_TONE[job.status]}>{statusLabel(job.status)}</Pill>
          </span>
        ) : (
          "Save a draft to finish later, or publish to go live on the careers page now."
        )
      }
      onClose={close}
      width="max-w-3xl"
      progress={{ done: doneCount, total: Object.keys(needs).length }}
      sections={[
        { id: "job-role", label: "Role", required: true, done: needs.title },
        { id: "job-location", label: "Location", required: true, done: needs.location },
        { id: "job-pay", label: "Pay", required: true, done: needs.pay },
        {
          id: "job-description",
          label: "Description",
          required: true,
          done: needs.summary && needs.about && needs.duties && needs.requirements,
        },
        { id: "job-details", label: "Details", done: hasDetails },
        { id: "job-visibility", label: "Visibility" },
      ]}
      onSubmit={() => submit()}
      footer={
        <DrawerFooter
          shortcut
          error={Boolean(problem)}
          message={
            problem ? (
              problem
            ) : draft.status !== "open" && missing.length && tried ? (
              <>Still needed to publish: {joinList(missing)}.</>
            ) : undefined
          }
        >
          <Button variant="ghost" onClick={close} className="max-sm:hidden">
            Cancel
          </Button>
          {draft.status === "open" ? (
            <Button onClick={() => submit()} disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => submit()} disabled={save.isPending}>
                Save {statusLabel(draft.status).toLowerCase()}
              </Button>
              <Button onClick={() => submit("open")} disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Publish live"}
              </Button>
            </>
          )}
        </DrawerFooter>
      }
    >
      <div className="space-y-4">
        <FormSection id="job-role" title="The role" required done={needs.title}>
          <Field
            label="Job title"
            className="sm:col-span-2"
            required
            error={show(needs.title, "Give the job a title.")}
          >
            <input
              className={inputClass}
              value={draft.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="e.g. Confined Space Rescue Technician"
              maxLength={120}
              autoFocus={!job}
            />
          </Field>
          <Field label="Division" hint="Optional—leave company-wide if it spans divisions">
            <select
              className={inputClass}
              value={draft.division}
              onChange={(event) => set("division", event.target.value)}
            >
              <option value="">Company-wide</option>
              {divisions.map((division) => (
                <option key={division.slug} value={division.slug}>
                  {division.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Team / department" hint="Optional">
            <input
              className={inputClass}
              value={draft.department}
              onChange={(event) => set("department", event.target.value)}
              placeholder="e.g. Field Operations"
              maxLength={80}
            />
          </Field>
          <Field label="Job type">
            <select
              className={inputClass}
              value={draft.type}
              onChange={(event) => set("type", event.target.value as Draft["type"])}
            >
              {EMPLOYMENT_TYPES.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Field>
          <Field label="Experience level">
            <select
              className={inputClass}
              value={draft.level}
              onChange={(event) => set("level", event.target.value as Draft["level"])}
            >
              {EXPERIENCE_LEVELS.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Field>
          <Field label="Openings">
            <input
              className={inputClass}
              type="number"
              min={1}
              max={999}
              inputMode="numeric"
              value={draft.openings}
              onChange={(event) => set("openings", Number(event.target.value))}
            />
          </Field>
        </FormSection>

        <FormSection
          id="job-location"
          title="Location"
          required
          done={needs.location}
          description="Where the work happens. Remote jobs don’t need a city."
        >
          <Field label="Work setting">
            <select
              className={inputClass}
              value={draft.workplace}
              onChange={(event) => set("workplace", event.target.value as Draft["workplace"])}
            >
              {WORKPLACES.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3">
            <Field
              label="City"
              required={!remote}
              error={show(needs.location || Boolean(draft.city.trim()), "Add a city.")}
            >
              <input
                className={inputClass}
                value={draft.city}
                onChange={(event) => set("city", event.target.value)}
                placeholder="Anaheim"
                maxLength={80}
              />
            </Field>
            <Field
              label="State"
              required={!remote}
              error={show(needs.location || draft.state.length === 2, "2 letters")}
            >
              <input
                className={cn(inputClass, "uppercase")}
                value={draft.state}
                onChange={(event) => set("state", event.target.value.toUpperCase().slice(0, 2))}
                placeholder="CA"
                maxLength={2}
              />
            </Field>
          </div>
          <Field
            label="Location note"
            hint="Optional, e.g. “Job sites across Southern California”"
            className="sm:col-span-2"
          >
            <input
              className={inputClass}
              value={draft.locationNote}
              onChange={(event) => set("locationNote", event.target.value)}
              maxLength={160}
            />
          </Field>
        </FormSection>

        <FormSection
          id="job-pay"
          title="Pay"
          required
          done={needs.pay}
          description={
            !payIssue
              ? `Shows as ${preview}`
              : "Required to publish: California requires a pay range on every job posting. For a fixed rate, enter the same number twice."
          }
        >
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-[1fr_1fr_9rem]">
            <Field label="From">
              <input
                className={inputClass}
                inputMode="decimal"
                value={draft.payMin}
                onChange={(event) => set("payMin", event.target.value)}
                placeholder="28"
              />
            </Field>
            <Field label="To" error={payError}>
              <input
                className={inputClass}
                inputMode="decimal"
                value={draft.payMax}
                onChange={(event) => set("payMax", event.target.value)}
                placeholder="36"
              />
            </Field>
            <Field label="Per" className="col-span-2 sm:col-span-1">
              <select
                className={inputClass}
                value={draft.payPeriod}
                onChange={(event) => set("payPeriod", event.target.value as Draft["payPeriod"])}
              >
                <option value="hour">Hour</option>
                <option value="year">Year</option>
              </select>
            </Field>
          </div>
        </FormSection>

        <FormSection
          id="job-description"
          title="Description"
          required
          done={needs.summary && needs.about && needs.duties && needs.requirements}
          description="Lists take one item per line. Pasted bullets are cleaned up for you."
        >
          <Field
            label="Summary"
            hint={`Shown in the job list and on Google · ${draft.summary.length}/400`}
            className="sm:col-span-2"
            required
            error={show(
              needs.summary,
              `Write at least 30 characters (${draft.summary.trim().length} so far).`,
            )}
          >
            <textarea
              className={cn(inputClass, "min-h-20")}
              value={draft.summary}
              onChange={(event) => set("summary", event.target.value)}
              maxLength={400}
            />
          </Field>
          <Field
            label="About the role"
            hint="Blank line between paragraphs"
            className="sm:col-span-2"
            required
            error={show(needs.about, "Add a short paragraph about the role.")}
          >
            <textarea
              className={cn(inputClass, "min-h-36")}
              value={draft.about}
              onChange={(event) => set("about", event.target.value)}
              maxLength={8000}
            />
          </Field>
          <ListField
            label="What you’ll do"
            required
            error={show(needs.duties, "Add at least one duty.")}
            value={draft.responsibilities}
            onChange={(value) => set("responsibilities", value)}
          />
          <ListField
            label="What you bring"
            required
            error={show(needs.requirements, "Add at least one requirement.")}
            value={draft.requirements}
            onChange={(value) => set("requirements", value)}
          />
          <ListField
            label="Nice to have"
            value={draft.preferred}
            onChange={(value) => set("preferred", value)}
          />
          <ListField
            label="Licenses & certifications"
            value={draft.certifications}
            onChange={(value) => set("certifications", value)}
            placeholder={"OSHA 30\nHAZWOPER 40\nValid driver’s license"}
          />
          <ListField
            label="Benefits"
            value={draft.benefits}
            onChange={(value) => set("benefits", value)}
            className="sm:col-span-2"
            placeholder={
              "Medical, dental and vision\nPaid time off\nPaid training and certifications"
            }
          />
        </FormSection>

        <FormSection
          id="job-details"
          title="Schedule & details"
          optional
          defaultOpen={hasDetails}
          done={hasDetails}
          description="Schedule, travel, closing date and an Indeed link."
        >
          <Field label="Schedule" hint="Optional">
            <input
              className={inputClass}
              value={draft.schedule}
              onChange={(event) => set("schedule", event.target.value)}
              placeholder="Mon–Fri, 6am–2:30pm; on-call rotation"
              maxLength={160}
            />
          </Field>
          <Field label="Travel" hint="Optional">
            <input
              className={inputClass}
              value={draft.travel}
              onChange={(event) => set("travel", event.target.value)}
              placeholder="Up to 25%"
              maxLength={160}
            />
          </Field>
          <Field
            label="Stop accepting applications after"
            hint="Optional—the job leaves the site after this date"
          >
            <input
              className={inputClass}
              type="date"
              value={draft.closesAt}
              onChange={(event) => set("closesAt", event.target.value)}
            />
          </Field>
          <Field
            label="Same job on Indeed (link)"
            hint="Optional—offered as a second way to apply"
            error={linkError}
          >
            <input
              className={inputClass}
              type="url"
              inputMode="url"
              value={draft.externalUrl}
              onChange={(event) => set("externalUrl", event.target.value)}
              placeholder="https://www.indeed.com/…"
            />
          </Field>
        </FormSection>

        <FormSection id="job-visibility" title="Visibility">
          <Field label="Status" className="sm:col-span-2">
            <div className="grid gap-2 sm:grid-cols-2">
              {JOB_STATUSES.map((item) => (
                <label
                  key={item.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors",
                    draft.status === item.id
                      ? "border-brand bg-mist-soft/50 ring-1 ring-brand"
                      : "border-slate-200 hover:bg-slate-50",
                  )}
                >
                  <input
                    type="radio"
                    name="status"
                    className="mt-0.5 accent-[#334a76]"
                    checked={draft.status === item.id}
                    onChange={() => set("status", item.id)}
                  />
                  <span>
                    <span className="block font-medium text-brand-ink">{item.label}</span>
                    <span className="text-xs text-slate-500">{item.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </Field>
          <SwitchRow
            checked={draft.featured}
            onChange={(value) => set("featured", value)}
            label="Feature it"
            hint="Pinned to the top of the careers page."
          />
          <SwitchRow
            checked={draft.urgent}
            onChange={(value) => set("urgent", value)}
            label="“Hiring now” badge"
            hint="Flags the job as urgent."
          />
        </FormSection>
      </div>
    </Drawer>
  );
}

function ListField({
  label,
  value,
  onChange,
  placeholder,
  className,
  required = false,
  error,
}: {
  required?: boolean;
  error?: string | undefined;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const items = toLines(value).length;
  return (
    <Field
      label={label}
      hint={`${items} item${items === 1 ? "" : "s"} · one per line`}
      required={required}
      error={error}
      {...(className ? { className } : {})}
    >
      <textarea
        className={cn(inputClass, "min-h-32 font-[inherit]")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...(placeholder ? { placeholder } : {})}
      />
    </Field>
  );
}

/* ---------------------------------------------------------- Applicants -- */

const ACTIVE_STEPS: ApplicationStage[] = PIPELINE_STEPS.map((item) => item.id);
const daysIn = (application: Application) =>
  Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(application.stageAt ?? application.createdAt).getTime()) / 86_400_000,
    ),
  );
const nextStage = (stage: ApplicationStage): ApplicationStage | null => {
  const index = ACTIVE_STEPS.indexOf(stage);
  return index >= 0 && index < ACTIVE_STEPS.length - 1 ? ACTIVE_STEPS[index + 1]! : null;
};
const when = (at: string) =>
  new Date(at).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** A small stacked bar of where a job's applicants are in the pipeline. */
function PipelineBar({ applications }: { applications: Application[] }) {
  const total = applications.length;
  if (!total) return null;
  return (
    <span
      className="mt-1.5 flex h-1.5 w-24 overflow-hidden rounded-full bg-slate-100"
      aria-hidden="true"
    >
      {APPLICATION_STAGES.map((stage) => {
        const count = applications.filter((item) => item.stage === stage.id).length;
        return count ? (
          <span
            key={stage.id}
            className={STAGE_BAR[stage.id]}
            style={{ width: `${(count / total) * 100}%` }}
          />
        ) : null;
      })}
    </span>
  );
}

const STAGE_BAR: Record<ApplicationStage, string> = {
  new: "bg-sky-500",
  reviewing: "bg-brand",
  screen: "bg-indigo-400",
  interview: "bg-amber-500",
  offer: "bg-emerald-500",
  hired: "bg-emerald-700",
  declined: "bg-slate-300",
  withdrawn: "bg-slate-200",
};

function ApplicantList({
  applications,
  jobs,
  jobFilter,
  setJobFilter,
  onOpen,
}: {
  applications: Application[];
  jobs: Job[];
  jobFilter: string;
  setJobFilter: (value: string) => void;
  onOpen: (id: string) => void;
}) {
  const [view, setView] = useState<"board" | "list">("board");
  const [stage, setStage] = useState<"all" | ApplicationStage>("all");
  const [showSpam, setShowSpam] = useState(false);
  const [query, setQuery] = useState("");
  const update = useUpdateApplication();

  const inJob = applications.filter((item) =>
    jobFilter === "all"
      ? true
      : jobFilter === "general"
        ? item.jobId === null
        : item.jobId === jobFilter,
  );
  const real = inJob.filter((item) => !item.spam);
  const spam = inJob.length - real.length;
  const q = query.trim().toLowerCase();
  const matches = (item: Application) =>
    !q ||
    [
      item.firstName,
      item.lastName,
      item.email,
      item.phone,
      item.location,
      item.jobTitle,
      item.certifications,
      applicationRef(item.number),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  const pool = (showSpam ? inJob.filter((item) => item.spam) : real).filter(matches);
  const listed = pool.filter((item) => stage === "all" || item.stage === stage);
  const job = jobs.find((item) => item.id === jobFilter);
  const upcoming = real
    .filter(
      (item) => item.interview && new Date(item.interview.at).getTime() > Date.now() - 3_600_000,
    )
    .sort((a, b) => a.interview!.at.localeCompare(b.interview!.at));

  const exportCsv = () => {
    const header = [
      "Reference",
      "Received",
      "Position",
      "First name",
      "Last name",
      "Email",
      "Phone",
      "Location",
      "Experience",
      "Certifications",
      "Availability",
      "Authorized to work in US",
      "LinkedIn",
      "Stage",
      "Days in stage",
      "Interview",
      "Rating",
      "Notes",
      "Message",
      "Resume",
      "Source",
    ];
    const rows = listed.map((item) => [
      applicationRef(item.number),
      new Date(item.createdAt).toLocaleString(),
      item.jobTitle,
      item.firstName,
      item.lastName,
      item.email,
      item.phone,
      item.location,
      item.experience,
      item.certifications,
      item.availability,
      item.authorized,
      item.linkedin,
      stageLabel(item.stage),
      daysIn(item),
      item.interview ? `${item.interview.type} — ${when(item.interview.at)}` : "",
      item.rating || "",
      item.notes,
      item.message,
      item.resume?.name ?? "",
      item.context?.source ?? "",
    ]);
    const csv = [header, ...rows].map((line) => line.map(csvEscape).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    Object.assign(document.createElement("a"), {
      href: url,
      download: `ras-applicants-${new Date().toISOString().slice(0, 10)}.csv`,
    }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      {/* Controls */}
      <div className="flex shrink-0 flex-col gap-3 lux-card p-2.5 lg:flex-row lg:items-center">
        <select
          className={cn(inputClass, "lg:w-72")}
          value={jobFilter}
          onChange={(event) => setJobFilter(event.target.value)}
          aria-label="Position"
        >
          <option value="all">All positions ({applications.filter((a) => !a.spam).length})</option>
          <option value="general">
            Talent network ({applications.filter((a) => !a.spam && a.jobId === null).length})
          </option>
          {jobs.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title} ({applications.filter((a) => !a.spam && a.jobId === item.id).length})
            </option>
          ))}
        </select>
        <label className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            className={cn(inputClass, "pl-9")}
            placeholder="Search name, email, phone, certification, A-number…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="flex items-center justify-between gap-2">
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "board", label: "Board" },
              { value: "list", label: "List" },
            ]}
          />
          <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!listed.length}>
            <Download className="size-3.5" /> CSV
          </Button>
        </div>
      </div>

      {/* The role being viewed */}
      {job ? (
        <div className="flex shrink-0 flex-col gap-3 lux-card px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className="truncate font-semibold text-brand-ink">{job.title}</span>
              <Pill tone={STATUS_TONE[job.status]}>{statusLabel(job.status)}</Pill>
            </p>
            <p className="mt-0.5 text-sm text-slate-500">
              {jobLocation(job)} · {job.type}
              {job.postedAt ? ` · ${postedAgo(job.postedAt)}` : ""} · {job.openings} opening
              {job.openings === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href={`/careers/${job.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye className="size-3.5" /> Listing
            </a>
            <Button variant="ghost" size="sm" onClick={() => setJobFilter("all")}>
              All positions
            </Button>
          </div>
        </div>
      ) : null}

      {/* Upcoming interviews */}
      {upcoming.length && !showSpam ? (
        <div className="shrink-0 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <CalendarClock className="size-4" /> Upcoming interviews ({upcoming.length})
          </p>
          <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {upcoming.slice(0, 12).map((item) => (
              <li key={item.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="w-56 rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-left hover:border-amber-300"
                >
                  <span className="block text-xs font-semibold text-amber-800">
                    {when(item.interview!.at)}
                  </span>
                  <span className="block truncate text-sm font-medium text-brand-ink">
                    {item.firstName} {item.lastName}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {item.interview!.type} · {item.jobTitle}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {showSpam ? (
        <div className="flex shrink-0 items-center justify-between rounded-xl bg-slate-100 px-4 py-2.5 text-sm">
          <span className="text-slate-600">Showing {spam} application(s) marked as spam.</span>
          <button
            type="button"
            className="font-medium text-brand"
            onClick={() => setShowSpam(false)}
          >
            ← Back to applicants
          </button>
        </div>
      ) : null}

      {view === "board" && !showSpam ? (
        <nav
          aria-label="Jump to stage"
          className="-mx-4 flex gap-1.5 overflow-x-auto px-4 lg:hidden"
        >
          {APPLICATION_STAGES.map((column) => (
            <button
              key={column.id}
              type="button"
              onClick={() =>
                document
                  .getElementById(`stage-${column.id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" })
              }
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[0.8rem] font-medium text-slate-600 hover:border-slate-300"
            >
              <span className={cn("size-1.5 rounded-full", STAGE_BAR[column.id])} />
              {column.label}
              <span className="tabular-nums text-slate-400">
                {pool.filter((item) => item.stage === column.id).length}
              </span>
            </button>
          ))}
        </nav>
      ) : null}

      {view === "board" && !showSpam ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:min-h-0 lg:flex-1 lg:px-0">
          <div className="flex snap-x snap-mandatory scroll-px-4 gap-3 lg:h-full lg:scroll-px-0">
            {APPLICATION_STAGES.map((column) => {
              const cards = pool.filter((item) => item.stage === column.id);
              return (
                <section
                  key={column.id}
                  id={`stage-${column.id}`}
                  aria-label={column.label}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    const id = event.dataTransfer.getData("text/plain");
                    if (id) update.mutate({ id, stage: column.id });
                  }}
                  className={cn(
                    "flex w-[82vw] max-w-[18rem] shrink-0 snap-start flex-col rounded-xl border p-2 sm:w-[16rem] lg:min-h-0",
                    column.closed
                      ? "border-slate-200 bg-slate-50"
                      : "border-slate-200/80 bg-[#eef1f6]",
                  )}
                >
                  <header className="flex items-center justify-between gap-2 px-2 pb-2 pt-1">
                    <span className="flex items-center gap-2">
                      <span className={cn("size-2 rounded-full", STAGE_BAR[column.id])} />
                      <span className="text-sm font-semibold text-brand-ink">{column.label}</span>
                    </span>
                    <span className="rounded-full bg-white px-2 text-xs font-semibold tabular-nums text-slate-500">
                      {cards.length}
                    </span>
                  </header>
                  <ul className="flex min-h-24 flex-col gap-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                    {cards.map((item) => (
                      <li
                        key={item.id}
                        draggable
                        onDragStart={(event) => event.dataTransfer.setData("text/plain", item.id)}
                        className="group lux-card transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => onOpen(item.id)}
                          className="block w-full px-3 pb-2 pt-3 text-left"
                        >
                          <span className="flex items-start gap-2.5">
                            <span
                              className={cn(
                                "grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold uppercase",
                                item.read ? "bg-mist-soft text-brand" : "bg-brand text-white",
                              )}
                            >
                              {(item.firstName[0] ?? "") + (item.lastName[0] ?? "")}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "flex items-center gap-1.5 truncate text-sm text-brand-ink",
                                  !item.read && "font-semibold",
                                )}
                              >
                                {item.firstName} {item.lastName}
                                {!item.read ? (
                                  <span className="size-1.5 shrink-0 rounded-full bg-safety-red" />
                                ) : null}
                              </span>
                              <span className="block truncate text-xs text-slate-500">
                                {jobFilter === "all" ? item.jobTitle : item.location}
                              </span>
                            </span>
                          </span>
                          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.72rem] text-slate-500">
                            <span>{applicationRef(item.number)}</span>
                            <span>
                              {daysIn(item) === 0 ? "Today" : `${daysIn(item)}d in stage`}
                            </span>
                            {item.rating ? (
                              <span className="flex items-center gap-0.5 text-amber-500">
                                <Star className="size-3 fill-current" /> {item.rating}
                              </span>
                            ) : null}
                            {item.resume ? (
                              <FileText className="size-3" aria-label="Resume" />
                            ) : null}
                          </span>
                          {item.interview ? (
                            <span className="mt-2 flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-[0.72rem] font-medium text-amber-800">
                              <CalendarClock className="size-3" /> {when(item.interview.at)}
                            </span>
                          ) : null}
                        </button>
                        {nextStage(item.stage) ? (
                          <div className="flex border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() =>
                                update.mutate({ id: item.id, stage: nextStage(item.stage)! })
                              }
                              className="flex flex-1 items-center justify-center gap-1 py-2 text-xs font-medium text-brand hover:bg-slate-50"
                            >
                              {stageLabel(nextStage(item.stage)!)}{" "}
                              <ChevronRight className="size-3.5" />
                            </button>
                          </div>
                        ) : null}
                      </li>
                    ))}
                    {!cards.length ? (
                      <li className="grid flex-1 place-items-center rounded-xl border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                        {column.hint}
                      </li>
                    ) : null}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <Panel fill flush bodyClassName="flex flex-col lg:overflow-hidden">
          <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-100 px-4 py-2.5">
            {[{ id: "all" as const, label: "All" }, ...APPLICATION_STAGES].map((item) => {
              const count =
                item.id === "all" ? pool.length : pool.filter((a) => a.stage === item.id).length;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStage(item.id)}
                  aria-pressed={stage === item.id}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-sm font-medium",
                    stage === item.id
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                  )}
                >
                  {item.label} <span className="tabular-nums opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
          {listed.length ? (
            <ul className="divide-y divide-slate-100 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              {listed.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    className="grid w-full gap-2 px-4 py-3.5 text-left hover:bg-slate-50/80 sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)_7rem] sm:items-center sm:gap-4 sm:px-5"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold uppercase",
                          item.read ? "bg-slate-100 text-slate-500" : "bg-brand text-white",
                        )}
                      >
                        {(item.firstName[0] ?? "") + (item.lastName[0] ?? "")}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            "flex items-center gap-2 truncate text-brand-ink",
                            !item.read && "font-semibold",
                          )}
                        >
                          {item.firstName} {item.lastName}
                          {!item.read ? (
                            <span
                              className="size-2 shrink-0 rounded-full bg-safety-red"
                              aria-label="New"
                            />
                          ) : null}
                        </span>
                        <span className="block truncate text-xs text-slate-500">
                          {item.jobTitle} · {applicationRef(item.number)}
                        </span>
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <Pill tone={STAGE_TONE[item.stage]}>{stageLabel(item.stage)}</Pill>
                      {item.interview ? (
                        <span className="flex items-center gap-1 text-amber-700">
                          <CalendarClock className="size-3" /> {when(item.interview.at)}
                        </span>
                      ) : null}
                      {item.rating ? (
                        <span className="flex items-center gap-0.5 text-amber-500">
                          <Star className="size-3 fill-current" /> {item.rating}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-slate-500 sm:text-right">
                      {timeAgo(item.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-6">
              <Empty
                title={applications.length ? "No applicants match" : "No applicants yet"}
                icon={<Users className="size-5" />}
              >
                Applications from the careers page land here with resumes attached, each with an
                A-number reference.
              </Empty>
            </div>
          )}
        </Panel>
      )}

      {!showSpam && spam ? (
        <button
          type="button"
          onClick={() => setShowSpam(true)}
          className="shrink-0 self-start text-xs font-medium text-slate-500 hover:text-brand-ink"
        >
          View {spam} spam application{spam === 1 ? "" : "s"}
        </button>
      ) : null}
    </div>
  );
}

/** A calendar invite (.ics) for an interview, for Outlook / Google / Apple Calendar. */
function downloadInvite(application: Application, interview: Interview) {
  const start = new Date(interview.at);
  const end = new Date(start.getTime() + 45 * 60_000);
  const stamp = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const escape = (text: string) => text.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const name = `${application.firstName} ${application.lastName}`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Right Angle Solutions//Careers//EN",
    "BEGIN:VEVENT",
    `UID:${application.id}-${stamp(start)}@rightanglesolutionsinc.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(`${interview.type} interview — ${name} (${application.jobTitle})`)}`,
    `LOCATION:${escape(interview.where)}`,
    `DESCRIPTION:${escape(
      [
        `Candidate: ${name} (${applicationRef(application.number)})`,
        `Phone: ${application.phone}`,
        `Email: ${application.email}`,
        interview.with ? `Interviewer: ${interview.with}` : "",
        interview.notes,
      ]
        .filter(Boolean)
        .join("\n"),
    )}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  Object.assign(document.createElement("a"), {
    href: url,
    download: `interview-${application.lastName.toLowerCase() || "candidate"}.ics`,
  }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function InterviewForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Interview | undefined;
  onSave: (interview: Interview) => void;
  onCancel: () => void;
}) {
  const tomorrow = new Date(Date.now() + 86_400_000);
  tomorrow.setHours(10, 0, 0, 0);
  const local = (date: Date) =>
    new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  const [form, setForm] = useState<Interview>(
    initial ?? { at: local(tomorrow), type: "Phone", where: "", with: "", notes: "" },
  );
  const set = <K extends keyof Interview>(key: K, value: Interview[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  return (
    <div className="grid gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:grid-cols-2">
      <Field label="Date & time">
        <input
          type="datetime-local"
          className={inputClass}
          value={form.at}
          onChange={(event) => set("at", event.target.value)}
        />
      </Field>
      <Field label="Type">
        <select
          className={inputClass}
          value={form.type}
          onChange={(event) => set("type", event.target.value as Interview["type"])}
        >
          {INTERVIEW_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </Field>
      <Field label="Where" hint="Address, video link or phone number" className="sm:col-span-2">
        <input
          className={inputClass}
          value={form.where}
          onChange={(event) => set("where", event.target.value)}
          placeholder={form.type === "Video" ? "https://meet.google.com/…" : "Anaheim office"}
        />
      </Field>
      <Field label="Interviewer" className="sm:col-span-2">
        <input
          className={inputClass}
          value={form.with}
          onChange={(event) => set("with", event.target.value)}
          placeholder="Who's meeting them"
        />
      </Field>
      <Field label="Notes for the team" className="sm:col-span-2">
        <textarea
          className={cn(inputClass, "min-h-16")}
          value={form.notes}
          onChange={(event) => set("notes", event.target.value)}
        />
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => onSave(form)} disabled={!form.at}>
          <CalendarClock className="size-3.5" /> Save interview
        </Button>
      </div>
    </div>
  );
}

function ApplicantDrawer({
  application,
  onClose,
}: {
  application: Application;
  onClose: () => void;
}) {
  const update = useUpdateApplication();
  const remove = useDeleteApplication();
  const [notes, setNotes] = useState(application.notes);
  const [downloading, setDownloading] = useState(false);
  const [problem, setProblem] = useState("");
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    if (!application.read) update.mutate({ id: application.id, read: true });
    // Mark as read once, when opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [application.id]);

  const downloadResume = async () => {
    setDownloading(true);
    setProblem("");
    try {
      const file = await getResume({ data: { id: application.id } });
      const bytes = Uint8Array.from(atob(file.base64), (char) => char.charCodeAt(0));
      // Downloaded as a file (never opened in the dashboard), with its checked type.
      const url = URL.createObjectURL(new Blob([bytes], { type: file.type }));
      Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setProblem("The resume couldn’t be downloaded.");
    } finally {
      setDownloading(false);
    }
  };

  const name = `${application.firstName} ${application.lastName}`;
  const stage = stageInfo(application.stage);
  const next = nextStage(application.stage);
  const stepIndex = ACTIVE_STEPS.indexOf(application.stage);
  const move = (to: ApplicationStage) => update.mutate({ id: application.id, stage: to });
  const details: [string, ReactNode][] = [
    ["Position", application.jobTitle],
    ["Location", application.location],
    ["Experience", application.experience],
    ["Certifications", application.certifications],
    ["Can start", application.availability],
    [
      "Authorized to work in the US",
      application.authorized === "yes" ? "Yes" : application.authorized === "no" ? "No" : "",
    ],
    [
      "LinkedIn / portfolio",
      application.linkedin ? (
        <a
          href={application.linkedin}
          target="_blank"
          rel="noreferrer noopener"
          className="text-brand underline"
        >
          {application.linkedin.replace(/^https?:\/\/(www\.)?/, "")}
        </a>
      ) : (
        ""
      ),
    ],
    ["Applied", new Date(application.createdAt).toLocaleString()],
  ];
  const ctx = application.context;
  const visit: [string, string | number | undefined][] = ctx
    ? [
        ["Found RAS via", ctx.source],
        ["Device", [ctx.device, ctx.browser, ctx.os].filter(Boolean).join(" · ")],
        ["From", [ctx.city, ctx.region, ctx.country].filter(Boolean).join(", ")],
        ["Pages viewed", ctx.pages],
        ["First page", ctx.landing],
      ]
    : [];
  const subject = encodeURIComponent(
    `Your application: ${application.jobTitle} at Right Angle Solutions`,
  );
  const interviewBody = application.interview
    ? encodeURIComponent(
        `Hi ${application.firstName},\n\nThank you for applying for ${application.jobTitle}. We'd like to confirm your ${application.interview.type.toLowerCase()} interview on ${when(application.interview.at)}${application.interview.where ? ` (${application.interview.where})` : ""}.\n\nPlease reply to confirm. We look forward to speaking with you.\n\nRight Angle Solutions`,
      )
    : "";

  return (
    <Drawer
      label={`Applicant ${name}`}
      title={name}
      subtitle={`${applicationRef(application.number)} · ${application.jobTitle}`}
      onClose={onClose}
      footer={
        <>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => update.mutate({ id: application.id, spam: !application.spam })}
            >
              {application.spam ? "Not spam" : "Spam"}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (
                  window.confirm(`Delete ${name}’s application and resume? This can’t be undone.`)
                ) {
                  remove.mutate(application.id);
                  onClose();
                }
              }}
            >
              <Trash2 className="size-3.5" /> Delete
            </Button>
          </div>
          <a
            href={`mailto:${application.email}?subject=${subject}${interviewBody ? `&body=${interviewBody}` : ""}`}
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-hover"
          >
            <Mail className="size-4" />{" "}
            {application.interview ? "Email interview details" : "Reply"}
          </a>
        </>
      }
    >
      <div className="space-y-6">
        {application.spam ? (
          <p className="rounded-lg bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
            Marked as spam{application.spamReason ? `: ${application.spamReason}` : ""}.
          </p>
        ) : null}

        {/* Pipeline progress */}
        <section className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-brand-ink">
              {stage.label}
              <span className="ml-2 font-normal text-slate-500">
                {daysIn(application) === 0
                  ? "since today"
                  : `for ${daysIn(application)} day${daysIn(application) === 1 ? "" : "s"}`}
              </span>
            </p>
            <Pill tone={STAGE_TONE[application.stage]}>{stage.hint}</Pill>
          </div>
          <ol className="mt-4 flex items-center" aria-label="Hiring steps">
            {PIPELINE_STEPS.map((step, index) => {
              const done = stepIndex >= 0 ? index < stepIndex : false;
              const current = step.id === application.stage;
              return (
                <li key={step.id} className="flex flex-1 items-center last:flex-none">
                  <button
                    type="button"
                    onClick={() => move(step.id)}
                    title={`Move to ${step.label}`}
                    className="group flex flex-col items-center gap-1.5"
                  >
                    <span
                      className={cn(
                        "grid size-7 place-items-center rounded-full border-2 text-[0.7rem] font-bold transition-colors",
                        current
                          ? "border-brand bg-brand text-white"
                          : done
                            ? "border-brand bg-white text-brand"
                            : "border-slate-200 bg-white text-slate-400 group-hover:border-slate-300",
                      )}
                    >
                      {done ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
                    </span>
                    <span
                      className={cn(
                        "hidden text-[0.68rem] font-medium sm:block",
                        current ? "text-brand-ink" : "text-slate-500",
                      )}
                    >
                      {step.label}
                    </span>
                  </button>
                  {index < PIPELINE_STEPS.length - 1 ? (
                    <span
                      className={cn(
                        "mx-1 h-0.5 flex-1 rounded-full sm:mb-5",
                        done ? "bg-brand" : "bg-slate-200",
                      )}
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
          {stage.closed && application.stage !== "hired" ? (
            <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
              This application is closed ({stage.label.toLowerCase()}). Choose a step above to
              reopen it.
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {next ? (
              <Button size="sm" onClick={() => move(next)}>
                Move to {stageLabel(next)} <ChevronRight className="size-3.5" />
              </Button>
            ) : null}
            {!application.interview && !stage.closed ? (
              <Button variant="secondary" size="sm" onClick={() => setScheduling(true)}>
                <CalendarClock className="size-3.5" /> Schedule interview
              </Button>
            ) : null}
            {application.stage !== "declined" ? (
              <Button variant="ghost" size="sm" onClick={() => move("declined")}>
                Not selected
              </Button>
            ) : null}
            <select
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[0.8rem] text-slate-600"
              value={application.stage}
              onChange={(event) => move(event.target.value as ApplicationStage)}
              aria-label="Stage"
            >
              {APPLICATION_STAGES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Interview */}
        {scheduling ? (
          <InterviewForm
            initial={application.interview}
            onCancel={() => setScheduling(false)}
            onSave={(interview) => {
              update.mutate({ id: application.id, interview });
              setScheduling(false);
            }}
          />
        ) : application.interview ? (
          <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-800">
                  <CalendarClock className="size-3.5" /> {application.interview.type} interview
                </p>
                <p className="mt-1 text-base font-semibold text-brand-ink">
                  {when(application.interview.at)}
                </p>
                {application.interview.where ? (
                  <p className="text-sm text-slate-600">{application.interview.where}</p>
                ) : null}
                {application.interview.with ? (
                  <p className="text-sm text-slate-500">With {application.interview.with}</p>
                ) : null}
                {application.interview.notes ? (
                  <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600">
                    {application.interview.notes}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => downloadInvite(application, application.interview!)}
              >
                <Download className="size-3.5" /> Calendar invite
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setScheduling(true)}>
                <Pencil className="size-3.5" /> Reschedule
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (window.confirm("Cancel this interview?"))
                    update.mutate({ id: application.id, interview: null });
                }}
              >
                Cancel interview
              </Button>
            </div>
          </section>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href={`mailto:${application.email}`}
            className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm hover:bg-slate-50"
          >
            <Mail className="size-4 shrink-0 text-brand" />{" "}
            <span className="truncate">{application.email}</span>
          </a>
          {application.phone ? (
            <a
              href={`tel:${application.phone.replace(/[^\d+]/g, "")}`}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm hover:bg-slate-50"
            >
              <Phone className="size-4 shrink-0 text-brand" /> {application.phone}
            </a>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-700">Your rating</p>
          <div className="flex gap-0.5" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={application.rating === value}
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                onClick={() =>
                  update.mutate({
                    id: application.id,
                    rating: application.rating === value ? 0 : value,
                  })
                }
                className="p-1 text-amber-400 hover:scale-110"
              >
                <Star
                  className={cn(
                    "size-6",
                    value <= application.rating ? "fill-current" : "fill-none text-slate-300",
                  )}
                />
              </button>
            ))}
          </div>
        </div>

        {application.resume ? (
          <div className="rounded-xl border border-slate-200 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-mist-soft text-brand">
                  <FileText className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-brand-ink">
                    {application.resume.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {application.resume.size < 1024
                      ? `${application.resume.size} bytes`
                      : `${Math.round(application.resume.size / 1024)} KB`}
                  </span>
                </span>
              </span>
              <Button variant="secondary" size="sm" onClick={downloadResume} disabled={downloading}>
                <Download className="size-3.5" /> {downloading ? "Downloading…" : "Download"}
              </Button>
            </div>
            {application.resume.scan ? (
              <p className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
                <ShieldCheck className="mt-px size-3.5 shrink-0" /> Security scan{" "}
                {application.resume.scan.toLowerCase()}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No resume attached.</p>
        )}
        {problem ? <p className="text-sm text-rose-700">{problem}</p> : null}

        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {details
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {label}
                </dt>
                <dd className="mt-0.5 break-words text-sm text-slate-800">{value}</dd>
              </div>
            ))}
        </dl>

        {application.message ? (
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Why they’re a fit
            </h3>
            <p className="mt-1.5 whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
              {application.message}
            </p>
          </div>
        ) : null}

        <Field label="Hiring notes" hint="Only visible here. Saves when you click away.">
          <textarea
            className={cn(inputClass, "min-h-28")}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            onBlur={() =>
              notes !== application.notes && update.mutate({ id: application.id, notes })
            }
            placeholder="Phone screen notes, references, next steps…"
          />
        </Field>

        {application.history?.length ? (
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400">Activity</h3>
            <ol className="mt-2.5 space-y-0">
              {[...application.history].reverse().map((event, index, list) => (
                <li key={`${event.t}-${index}`} className="relative flex gap-3 pb-3 last:pb-0">
                  {index < list.length - 1 ? (
                    <span
                      className="absolute left-[0.47rem] top-5 h-[calc(100%-1rem)] w-px bg-slate-200"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative mt-1 size-[0.95rem] shrink-0 rounded-full border-2 border-white ring-1",
                      event.kind === "stage"
                        ? "bg-brand ring-brand/30"
                        : event.kind === "interview"
                          ? "bg-amber-500 ring-amber-200"
                          : "bg-slate-300 ring-slate-200",
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm text-slate-800">{event.text}</span>
                    <span className="block text-xs text-slate-500">
                      {new Date(event.t).toLocaleString()}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {visit.some(([, value]) => value) ? (
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Visit details
            </h3>
            <dl className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
              {visit
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 px-3.5 py-2">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="truncate text-right text-slate-800">{value}</dd>
                  </div>
                ))}
            </dl>
          </div>
        ) : null}
      </div>
    </Drawer>
  );
}

function joinList(items: string[]) {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
