/** Data hooks and UI primitives shared by every /admin screen. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Inbox,
  Maximize2,
  Minimize2,
  Minus,
  X,
} from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { SiteSettings } from "@/data/admin";
import { saveFailed, trapTab } from "./admin-feedback";
import { applyLeadPatch, type LeadPatch } from "@/data/leads";
import type { Application, Interview, Job, JobInput } from "@/data/careers";
import {
  deleteApplication,
  deleteJob,
  duplicateJob,
  getCareersAdmin,
  saveJob,
  setJobStatus,
  updateApplication,
} from "@/lib/careers-api";
import {
  deleteSubmission,
  getAdminData,
  getAnalytics,
  saveSettings,
  updateSubmission,
  createLead,
} from "@/lib/admin-api";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------- Data -- */

type AdminData = Awaited<ReturnType<typeof getAdminData>>;
export type Analytics = Awaited<ReturnType<typeof getAnalytics>>;
const KEY = ["admin-data"] as const;

export function useAdminData() {
  return useQuery({ queryKey: KEY, queryFn: () => getAdminData(), refetchInterval: 30_000 });
}

/** The site's own analytics: real visits only. */
export function useAnalytics(days: number) {
  return useQuery({
    queryKey: ["admin-analytics", days],
    queryFn: () => getAnalytics({ data: { days } }),
    refetchInterval: 60_000,
  });
}

function useOptimistic<TVars>(
  mutate: (vars: TVars) => Promise<unknown>,
  apply: (data: AdminData, vars: TVars) => AdminData,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: mutate,
    onMutate: async (vars: TVars) => {
      await client.cancelQueries({ queryKey: KEY });
      const previous = client.getQueryData<AdminData>(KEY);
      if (previous) client.setQueryData<AdminData>(KEY, apply(previous, vars));
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) client.setQueryData(KEY, context.previous);
      saveFailed(error);
    },
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

type SubmissionPatch = LeadPatch & { id: string };

/** Changes a lead (stage, value, notes…), shown at once and saved in the background. */
export function useUpdateSubmission() {
  return useOptimistic(
    (patch: SubmissionPatch) => updateSubmission({ data: patch }),
    (data, { id, ...patch }) => {
      const at = new Date().toISOString();
      return {
        ...data,
        submissions: data.submissions.map((item) =>
          item.id === id ? applyLeadPatch(item, patch, at) : item,
        ),
      };
    },
  );
}

export type NewLead = Parameters<typeof createLead>[0]["data"];

/** Logs a lead by hand (a call, a Jobber request…); the list refreshes once it's saved. */
export function useCreateLead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (lead: NewLead) => createLead({ data: lead }),
    onSuccess: (created) => {
      client.setQueryData<AdminData>(KEY, (data) =>
        data ? { ...data, submissions: [created, ...data.submissions] } : data,
      );
    },
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteSubmission() {
  return useOptimistic(
    (id: string) => deleteSubmission({ data: { id } }),
    (data, id) => ({ ...data, submissions: data.submissions.filter((item) => item.id !== id) }),
  );
}

export function useSaveSettings() {
  return useOptimistic(
    (settings: SiteSettings) => saveSettings({ data: settings }),
    (data, settings) => ({ ...data, settings }),
  );
}

/* ----------------------------------------------------------- Careers -- */

type CareersData = Awaited<ReturnType<typeof getCareersAdmin>>;
const CAREERS_KEY = ["admin-careers"] as const;

export function useCareers() {
  return useQuery({
    queryKey: CAREERS_KEY,
    queryFn: () => getCareersAdmin(),
    refetchInterval: 30_000,
  });
}

function useCareersMutation<TVars, TResult>(
  mutate: (vars: TVars) => Promise<TResult>,
  apply?: (data: CareersData, vars: TVars) => CareersData,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: mutate,
    onMutate: async (vars: TVars) => {
      await client.cancelQueries({ queryKey: CAREERS_KEY });
      const previous = client.getQueryData<CareersData>(CAREERS_KEY);
      if (previous && apply) client.setQueryData<CareersData>(CAREERS_KEY, apply(previous, vars));
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) client.setQueryData(CAREERS_KEY, context.previous);
      if (apply) saveFailed(error);
    },
    onSettled: () => client.invalidateQueries({ queryKey: CAREERS_KEY }),
  });
}

export const useSaveJob = () =>
  useCareersMutation((job: JobInput & { id?: string }) =>
    saveJob({
      data: {
        ...job,
        closesAt: job.closesAt ?? "",
        ...(job.id ? { id: job.id } : {}),
      },
    }),
  );

export const useSetJobStatus = () =>
  useCareersMutation(
    (vars: { id: string; status: Job["status"] }) => setJobStatus({ data: vars }),
    (data, vars) => ({
      ...data,
      jobs: data.jobs.map((job) => (job.id === vars.id ? { ...job, status: vars.status } : job)),
    }),
  );

export const useDuplicateJob = () =>
  useCareersMutation((id: string) => duplicateJob({ data: { id } }));

export const useDeleteJob = () =>
  useCareersMutation(
    (id: string) => deleteJob({ data: { id } }),
    (data, id) => ({ ...data, jobs: data.jobs.filter((job) => job.id !== id) }),
  );

type ApplicationPatch = Partial<
  Pick<Application, "stage" | "rating" | "notes" | "read" | "spam">
> & { id: string; interview?: Interview | null };

export const useUpdateApplication = () =>
  useCareersMutation(
    (patch: ApplicationPatch) => updateApplication({ data: patch }),
    (data, patch) => ({
      ...data,
      applications: data.applications.map((item) => {
        if (item.id !== patch.id) return item;
        const { interview, ...rest } = patch;
        const next: Application = { ...item, ...rest };
        if (interview === null) delete next.interview;
        else if (interview) next.interview = interview;
        if (patch.stage && patch.stage !== item.stage) next.stageAt = new Date().toISOString();
        return next;
      }),
    }),
  );

export const useDeleteApplication = () =>
  useCareersMutation(
    (id: string) => deleteApplication({ data: { id } }),
    (data, id) => ({
      ...data,
      applications: data.applications.filter((item) => item.id !== id),
    }),
  );

/* ---------------------------------------------------------------- UI -- */

/**
 * Screen title row: compact, so the screen's own data sits above the fold.
 * `eyebrow` is accepted for older callers and ignored.
 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[1.9rem] font-semibold uppercase leading-none tracking-[0.04em] text-[var(--lux-ink)] [text-shadow:0_1px_0_rgb(255_255_255/0.9)]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 line-clamp-2 max-w-3xl text-pretty text-[0.88rem] leading-snug text-slate-500">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/**
 * A whole screen. On desktop it fills the window exactly (no page scroll):
 * put the main content in a <Fill> and long lists in <Panel fill>, which
 * scroll inside themselves. Phones and tablets scroll normally.
 */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-5 lg:h-full lg:min-h-0", className)}>{children}</div>
  );
}

/** Takes the remaining height of a <Screen> on desktop. */
export function Fill({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) {
  return <div className={cn("min-w-0 lg:min-h-0 lg:flex-1", className)}>{children}</div>;
}

/** Lets a custom panel header place the expand button (see PanelExpandButton). */
const PanelExpand = createContext<{ expanded: boolean; toggle: () => void } | null>(null);

/** The expand / collapse control of the surrounding Panel. */
export function PanelExpandButton({ className }: { className?: string }) {
  const panel = useContext(PanelExpand);
  if (!panel) return null;
  return (
    <button
      type="button"
      onClick={panel.toggle}
      aria-pressed={panel.expanded}
      aria-label={panel.expanded ? "Collapse" : "Expand"}
      title={panel.expanded ? "Collapse (Esc)" : "Expand"}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-[var(--lux-accent-wash)] hover:text-[var(--lux-accent)] focus-visible:outline-2 focus-visible:outline-[var(--lux-accent)]",
        className,
      )}
    >
      {panel.expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
    </button>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  flush = false,
  fill = false,
  expandable = fill,
  bodyClassName,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
  flush?: boolean;
  /** Fill the available height on desktop and scroll the body inside. */
  fill?: boolean;
  /** Show an expand button that opens the panel full screen (on by default for fill panels). */
  expandable?: boolean;
  bodyClassName?: string | undefined;
}) {
  const [expanded, setExpanded] = useState(false);
  const toggle = () => setExpanded((value) => !value);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  return (
    <PanelExpand.Provider value={expandable ? { expanded, toggle } : null}>
      {expanded ? (
        <button
          type="button"
          aria-label="Collapse"
          tabIndex={-1}
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-[55] bg-[rgb(51_74_118/0.18)] backdrop-blur-[3px] animate-in fade-in duration-200"
        />
      ) : null}
      <section
        className={cn(
          "lux-card overflow-hidden",
          fill && "flex flex-col lg:h-full lg:min-h-0",
          className,
          expanded &&
            "fixed inset-2 z-[60] !col-span-full flex !h-auto flex-col animate-in fade-in zoom-in-[0.98] duration-200 sm:inset-5 lg:inset-x-[max(2rem,calc((100vw-90rem)/2))] lg:inset-y-6",
        )}
      >
        {title ? (
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[rgb(13_24_48/0.06)] bg-gradient-to-b from-[#fbfcfd] to-white px-5 py-3.5 shadow-[0_1px_0_rgb(255_255_255)]">
            <div className="min-w-0 flex-1 basis-40">
              <h2 className="text-[0.95rem] font-semibold tracking-[-0.01em] text-[var(--lux-ink)]">
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 truncate text-[0.76rem] text-slate-500">{subtitle}</p>
              ) : null}
            </div>
            {action || expandable ? (
              <div className="flex min-w-0 max-w-full items-center gap-1.5">
                {action}
                {expandable ? <PanelExpandButton className="-mr-2" /> : null}
              </div>
            ) : null}
          </header>
        ) : null}
        <div
          // Scrolling panels take keyboard focus so they can be scrolled with the arrow keys.
          {...(fill || expanded
            ? {
                tabIndex: 0,
                role: "region",
                ...(typeof title === "string" ? { "aria-label": title } : {}),
              }
            : {})}
          className={cn(
            flush ? "" : "p-5",
            fill && "lg:min-h-0 lg:flex-1 lg:overflow-y-auto",
            (fill || expanded) &&
              "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--lux-accent-bright)]",
            bodyClassName,
            expanded && "min-h-0 flex-1 overflow-y-auto",
          )}
        >
          {children}
        </div>
      </section>
    </PanelExpand.Provider>
  );
}

/** KPI tile with an optional change versus the previous period. Compact. */
export function Kpi({
  label,
  value,
  previous,
  current,
  hint,
  icon,
  tone = "default",
  spark,
  to,
  search,
}: {
  /** Makes the whole tile a link to where the number comes from. */
  to?: string;
  search?: Record<string, unknown>;
  label: string;
  value: ReactNode;
  current?: number;
  previous?: number;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "alert";
  /** Daily values for a small trend line. */
  spark?: number[];
}) {
  const change =
    current !== undefined && previous !== undefined
      ? previous === 0
        ? current === 0
          ? undefined
          : null
        : Math.round(((current - previous) / previous) * 100)
      : undefined;
  const body = (
    <div
      className={cn(
        "lux-card relative h-full min-w-0 overflow-hidden px-4 py-3.5",
        to &&
          "transition-[box-shadow,transform] duration-200 group-hover/kpi:-translate-y-px group-hover/kpi:shadow-[0_0_0_1px_rgb(51_74_118/0.16),0_16px_32px_-20px_rgb(13_24_48/0.45)] motion-reduce:transform-none",
        tone === "alert" &&
          "bg-gradient-to-b from-[#fff6f5] to-[#fdeeec] shadow-[0_0_0_1px_rgb(220_38_38/0.18),0_12px_28px_-18px_rgb(185_28_28/0.4),inset_0_1px_0_white]",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 truncate text-[0.75rem] font-medium text-slate-500">
          {icon ? (
            <span
              className={cn(
                "shrink-0 [&_svg]:size-3.5",
                tone === "alert"
                  ? "text-red-600"
                  : "lux-key grid size-6 place-items-center rounded-md text-slate-500",
              )}
            >
              {icon}
            </span>
          ) : null}
          <span className="truncate">{label}</span>
        </p>
        {change === undefined ? null : change === null ? (
          <span
            title="Nothing to compare with in the previous period yet"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-px text-[0.68rem] font-medium text-emerald-700 max-sm:hidden"
          >
            <ArrowUpRight className="size-3" /> New
          </span>
        ) : (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-px text-[0.68rem] font-medium",
              change > 0
                ? "bg-emerald-50 text-emerald-700"
                : change < 0
                  ? "bg-rose-50 text-rose-700"
                  : "bg-slate-100 text-slate-500",
            )}
          >
            {change > 0 ? (
              <ArrowUpRight className="size-3" />
            ) : change < 0 ? (
              <ArrowDownRight className="size-3" />
            ) : (
              <Minus className="size-3" />
            )}
            {Math.abs(change)}%
          </span>
        )}
      </div>
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="lux-figure mt-1 text-[1.85rem] font-semibold leading-none">{value}</p>
        {spark && spark.length > 1 && spark.some(Boolean) ? (
          <Sparkline
            values={spark}
            className="h-7 w-20 shrink-0"
            tone={tone === "alert" ? "red" : "brand"}
          />
        ) : null}
      </div>
      {hint ? (
        <p
          className={cn(
            "mt-1 line-clamp-2 text-[0.72rem] leading-snug sm:truncate",
            tone === "alert" ? "font-semibold text-red-700" : "text-slate-500",
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
  if (!to) return body;
  return (
    <Link
      to={to as never}
      {...(search ? { search: search as never } : {})}
      aria-label={`${label}: open details`}
      className="group/kpi block min-w-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lux-accent-bright)]"
    >
      {body}
    </Link>
  );
}

/** A row of KPI tiles. */
export function KpiRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid shrink-0 grid-cols-2 gap-3 md:grid-cols-4 xl:gap-4", className)}>
      {children}
    </div>
  );
}

/** A tiny trend line (no axes) for KPI cards and tables. */
export function Sparkline({
  values,
  className,
  tone = "brand",
}: {
  values: number[];
  className?: string;
  tone?: "brand" | "red" | "green" | "light";
}) {
  const id = useId();
  const width = 120;
  const height = 32;
  const peak = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((value, index) => [
    index * step,
    height - 2 - (value / peak) * (height - 6),
  ]);
  const line = points
    .map(([x, y], index) => `${index ? "L" : "M"}${x!.toFixed(1)},${y!.toFixed(1)}`)
    .join("");
  const color =
    tone === "red"
      ? "#dc2626"
      : tone === "green"
        ? "#059669"
        : tone === "light"
          ? "#b9c0d8"
          : "#2f4775";
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.22} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${line}L${width},${height}L0,${height}Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export type DrawerSection = {
  id: string;
  label: string;
  /** Shows a check once the section's required details are in. */
  done?: boolean;
  /** Marks the chip while required details are still missing. */
  required?: boolean;
};

/**
 * A slide-over form panel: a floating sheet from the right on tablets and
 * desktops, full screen on phones. Optional extras make long forms quick to
 * fill: `sections` adds a jump bar that follows your scroll, `progress` a
 * required-details meter, `onSubmit` saves with Ctrl/⌘ + Enter.
 */
export function Drawer({
  title,
  subtitle,
  onClose,
  children,
  footer,
  width = "max-w-xl",
  label,
  icon,
  sections,
  progress,
  onSubmit,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  label: string;
  icon?: ReactNode;
  sections?: DrawerSection[];
  progress?: { done: number; total: number };
  onSubmit?: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(sections?.[0]?.id ?? "");
  const submitRef = useRef(onSubmit);
  submitRef.current = onSubmit;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      trapTab(event, panel.current);
      if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && submitRef.current) {
        event.preventDefault();
        submitRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    const previous = document.activeElement as HTMLElement | null;
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  // The jump bar follows the section in view.
  const sectionKey = sections?.map((section) => section.id).join("|") ?? "";
  useEffect(() => {
    const root = body.current;
    if (!root || !sectionKey) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setCurrent(top.target.id);
      },
      { root, rootMargin: "0px 0px -65% 0px", threshold: 0 },
    );
    for (const id of sectionKey.split("|")) {
      const element = root.querySelector(`#${CSS.escape(id)}`);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [sectionKey]);

  const jump = (id: string) => {
    const root = body.current;
    const element = root?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!root || !element) return;
    root.scrollTo({ top: element.offsetTop - 12, behavior: "smooth" });
    setCurrent(id);
    element.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true });
  };

  const percent = progress?.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <button
        type="button"
        className="absolute inset-0 bg-[rgb(51_74_118/0.18)] backdrop-blur-[3px] animate-in fade-in duration-200"
        onClick={onClose}
        aria-label="Close"
        tabIndex={-1}
      />
      <div
        ref={panel}
        tabIndex={-1}
        className={cn(
          "relative flex h-full w-full flex-col overflow-hidden bg-white shadow-[0_30px_80px_-20px_rgb(15_23_42/0.45)] outline-none animate-in slide-in-from-right-8 duration-300 sm:m-2 sm:h-[calc(100%-1rem)] sm:rounded-2xl sm:ring-1 sm:ring-slate-900/5",
          width,
        )}
      >
        <header className="relative shrink-0 border-b border-slate-200/80 bg-white">
          <span
            className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,var(--brand),#7aa7f7_60%,transparent)]"
            aria-hidden="true"
          />
          <div className="flex items-start gap-3 px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
            {icon ? (
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/[0.08] text-brand ring-1 ring-inset ring-brand/10 [&_svg]:size-5">
                {icon}
              </span>
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="text-[1.08rem] font-semibold leading-tight tracking-tight text-brand-ink sm:text-[1.15rem]">
                {title}
              </div>
              {subtitle ? (
                <div className="mt-1 text-[0.82rem] leading-snug text-slate-500">{subtitle}</div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-1.5 -mt-1 grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>
          </div>
          {progress ? (
            <div className="flex items-center gap-3 px-4 pb-3 sm:px-6">
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label="Required details"
                aria-valuemin={0}
                aria-valuemax={progress.total}
                aria-valuenow={progress.done}
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-500",
                    percent === 100 ? "bg-emerald-500" : "bg-brand",
                  )}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span
                className={cn(
                  "shrink-0 text-[0.75rem] font-medium tabular-nums",
                  percent === 100 ? "text-emerald-700" : "text-slate-500",
                )}
              >
                {percent === 100 ? "Ready" : `${progress.done} of ${progress.total} required`}
              </span>
            </div>
          ) : null}
          {sections?.length ? (
            <nav
              aria-label="Form sections"
              className="flex gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden"
            >
              {sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => jump(section.id)}
                  aria-current={current === section.id ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.78rem] font-medium ring-1 ring-inset transition-colors",
                    current === section.id
                      ? "bg-brand text-white ring-brand"
                      : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:text-slate-900",
                  )}
                >
                  {section.done ? (
                    <Check
                      className={cn(
                        "size-3.5",
                        current === section.id ? "text-white" : "text-emerald-600",
                      )}
                      strokeWidth={3}
                    />
                  ) : section.required ? (
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        current === section.id ? "bg-white" : "bg-amber-500",
                      )}
                      aria-hidden="true"
                    />
                  ) : null}
                  {section.label}
                </button>
              ))}
            </nav>
          ) : null}
        </header>
        <div
          ref={body}
          className="relative flex-1 overflow-y-auto overscroll-contain bg-slate-50/70 px-4 py-4 sm:px-6 sm:py-5"
        >
          {children}
        </div>
        {footer ? (
          <footer className="shrink-0 border-t border-slate-200/80 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}

/**
 * The standard drawer footer: a message (error or status) on the left and
 * the actions on the right, full-width on phones, with a save shortcut hint.
 */
export function DrawerFooter({
  message,
  error = false,
  start,
  children,
  shortcut = false,
}: {
  message?: ReactNode;
  error?: boolean;
  /** Left-side action, e.g. Delete. */
  start?: ReactNode;
  children: ReactNode;
  /** Shows the Ctrl/⌘ + Enter hint (desktop). */
  shortcut?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 sm:flex-1">
        {message ? (
          <p
            className={cn(
              "flex items-start gap-2 text-[0.82rem] leading-snug",
              error ? "text-rose-700" : "text-slate-500",
            )}
            role={error ? "alert" : "status"}
          >
            {message}
          </p>
        ) : start ? (
          start
        ) : shortcut ? (
          <p className="hidden text-[0.75rem] text-slate-400 sm:block">
            <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[0.7rem] text-slate-500">
              Ctrl
            </kbd>{" "}
            +{" "}
            <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[0.7rem] text-slate-500">
              Enter
            </kbd>{" "}
            to save
          </p>
        ) : null}
      </div>
      <div className="flex gap-2 max-sm:[&>*]:min-h-11 max-sm:[&>*]:flex-1">{children}</div>
    </div>
  );
}

/**
 * A card-style group of fields inside a drawer form. `optional` sections can
 * be collapsed so the form shows only what's needed.
 */
export function FormSection({
  id,
  title,
  description,
  required = false,
  done,
  optional = false,
  defaultOpen = true,
  columns = 2,
  children,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  required?: boolean;
  done?: boolean;
  optional?: boolean;
  defaultOpen?: boolean;
  columns?: 1 | 2;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  const heading = (
    <>
      <span className="flex min-w-0 items-center gap-2">
        <span className="text-[0.92rem] font-semibold text-brand-ink">{title}</span>
        {done ? (
          <span className="grid size-4 place-items-center rounded-full bg-emerald-500 text-white">
            <Check className="size-2.5" strokeWidth={3.5} />
          </span>
        ) : required ? (
          <span className="rounded-full bg-amber-50 px-1.5 py-px text-[0.66rem] font-semibold uppercase tracking-wide text-amber-700 ring-1 ring-inset ring-amber-200">
            Required
          </span>
        ) : optional ? (
          <span className="rounded-full bg-slate-100 px-1.5 py-px text-[0.66rem] font-medium uppercase tracking-wide text-slate-500">
            Optional
          </span>
        ) : null}
      </span>
      {description ? (
        <span className="mt-0.5 block text-[0.78rem] font-normal leading-snug text-slate-500">
          {description}
        </span>
      ) : null}
    </>
  );
  return (
    <section
      id={id}
      className="scroll-mt-3 rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04)]"
    >
      {optional ? (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={bodyId}
          className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left"
        >
          <span className="min-w-0">{heading}</span>
          <ChevronDownIcon open={open} />
        </button>
      ) : (
        <div className="px-4 pt-3.5">{heading}</div>
      )}
      {open ? (
        <div
          id={bodyId}
          className={cn(
            "grid gap-4 px-4 pb-4",
            optional ? "border-t border-slate-100 pt-4" : "pt-3.5",
            columns === 2 && "sm:grid-cols-2",
          )}
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}

function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn(
        "mt-0.5 size-4 shrink-0 text-slate-400 transition-transform",
        open && "rotate-180",
      )}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** A labelled on/off switch row. */
export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
  disabled = false,
  className,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-colors hover:bg-slate-50",
        disabled && "cursor-not-allowed opacity-60 hover:bg-white",
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block text-[0.86rem] font-medium text-slate-800">{label}</span>
        {hint ? <span className="block text-[0.76rem] text-slate-500">{hint}</span> : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20",
          checked ? "bg-emerald-500" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0.5",
          )}
        />
      </span>
    </label>
  );
}

/** Underlined tabs for switching views within a screen. */
export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
  label,
  className,
  variant = "pill",
}: {
  value: T;
  onChange: (value: T) => void;
  tabs: { value: T; label: ReactNode; count?: number; icon?: ReactNode; alert?: boolean }[];
  label: string;
  className?: string;
  /** "underline": flat tabs that sit on a card's header edge. */
  variant?: "pill" | "underline";
}) {
  if (variant === "underline")
    return (
      <div
        role="tablist"
        aria-label={label}
        className={cn(
          "flex min-w-0 max-w-full shrink-0 gap-1 overflow-x-auto [scrollbar-width:none]",
          className,
        )}
      >
        {tabs.map((tab) => {
          const on = value === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onChange(tab.value)}
              className={cn(
                "group relative flex h-12 shrink-0 items-center gap-2 px-3 text-[0.85rem] font-medium transition-colors duration-200",
                on ? "text-[var(--lux-ink)]" : "text-slate-500 hover:text-[var(--lux-ink)]",
              )}
            >
              {tab.icon ? (
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-md transition-colors [&_svg]:size-3.5",
                    on
                      ? "bg-[var(--lux-accent-wash)] text-[var(--lux-accent)]"
                      : "text-slate-400 group-hover:text-[var(--lux-accent)]",
                  )}
                  aria-hidden="true"
                >
                  {tab.icon}
                </span>
              ) : null}
              {tab.label}
              {tab.count !== undefined ? (
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 py-px text-center text-[0.68rem] font-semibold tabular-nums",
                    tab.alert && tab.count
                      ? "bg-gradient-to-b from-[#e04a3f] to-[#b8281f] text-white"
                      : on
                        ? "bg-[var(--lux-accent)] text-white"
                        : "bg-[rgb(13_24_48/0.06)] text-slate-500",
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
              <span
                className={cn(
                  "lux-accent absolute inset-x-2 bottom-0 h-[2px] origin-center rounded-t-full transition-transform duration-300 motion-reduce:transition-none",
                  on ? "scale-x-100" : "scale-x-0",
                )}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    );
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "lux-inset flex w-fit max-w-full shrink-0 gap-1 overflow-x-auto rounded-xl p-1 [scrollbar-width:none]",
        className,
      )}
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "relative flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-1.5 text-[0.85rem] font-medium transition-[color,box-shadow,background] duration-200",
            value === tab.value
              ? "lux-key text-[var(--lux-ink)]"
              : "text-slate-500 hover:text-[var(--lux-ink)]",
          )}
        >
          {tab.label}
          {tab.count !== undefined ? (
            <span
              className={cn(
                "rounded-full px-1.5 py-px text-[0.7rem] font-semibold tabular-nums",
                value === tab.value
                  ? "lux-press text-white"
                  : "bg-[rgb(13_24_48/0.07)] text-slate-600",
              )}
            >
              {tab.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

const pillTones = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  brand: "bg-mist-soft text-brand ring-mist",
} as const;
export type PillTone = keyof typeof pillTones;

export function Pill({
  tone = "slate",
  children,
  dot = false,
}: {
  tone?: PillTone;
  children: ReactNode;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.72rem] font-medium shadow-[inset_0_1px_0_rgb(255_255_255/0.7)] ring-1 ring-inset",
        pillTones[tone],
      )}
    >
      {dot ? (
        <span className="size-1.5 rounded-full bg-current shadow-[0_0_6px_currentColor]" />
      ) : null}
      {children}
    </span>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="lux-inset inline-flex max-w-full gap-0.5 overflow-x-auto rounded-xl p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "shrink-0 whitespace-nowrap rounded-lg px-3 py-1 text-[0.8rem] font-medium transition-[color,box-shadow,background] duration-200",
            value === option.value
              ? "lux-key text-[var(--lux-ink)]"
              : "text-slate-500 hover:text-[var(--lux-ink)]",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({
  title,
  children,
  icon,
}: {
  title: string;
  children?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="lux-inset flex flex-col items-center justify-center rounded-xl px-6 py-9 text-center">
      {icon ? (
        <span className="lux-key mb-3 grid size-11 place-items-center rounded-full text-slate-500">
          {icon}
        </span>
      ) : null}
      <p className="text-sm font-semibold text-brand-ink">{title}</p>
      {children ? <p className="mt-1 max-w-sm text-sm text-slate-500">{children}</p> : null}
    </div>
  );
}

/** A shimmering placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <span className={cn("admin-skeleton block rounded-md", className)} aria-hidden="true" />;
}

/**
 * First load of a screen: a skeleton shaped like a typical screen (title,
 * KPI row, two panels), so the layout doesn't jump when the data arrives.
 * `compact` draws a short list skeleton for use inside a panel.
 */
/**
 * A quiet empty state for small panels and lists: says what will appear and
 * when, centred in the space the content would fill.
 */
export function EmptyNote({
  children,
  icon,
  className,
}: {
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-28 flex-col items-center justify-center gap-2 px-4 py-6 text-center text-[0.82rem] leading-snug text-slate-500",
        className,
      )}
    >
      <span className="grid size-8 place-items-center rounded-full bg-[var(--lux-accent-wash)] text-[var(--lux-accent)] ring-1 ring-[var(--lux-accent)]/10 [&_svg]:size-4">
        {icon ?? <Inbox aria-hidden="true" />}
      </span>
      <p className="max-w-xs text-pretty">{children}</p>
    </div>
  );
}

export function Loading({
  label = "Loading…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  if (compact)
    return (
      <div role="status" aria-live="polite" className="space-y-3 py-2">
        <span className="sr-only">{label}</span>
        {["w-4/5", "w-2/3", "w-11/12", "w-1/2"].map((width) => (
          <div key={width} className="flex items-center gap-3">
            <Skeleton className="size-8 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className={cn("h-3", width)} />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5 lg:h-full">
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-3.5 w-full max-w-md" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:gap-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="lux-card space-y-3 px-4 py-3.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-2.5 w-28" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {[0, 1].map((panel) => (
          <div key={panel} className="lux-card space-y-4 p-5">
            <Skeleton className="h-4 w-36" />
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className={cn("h-3", row % 2 ? "w-2/3" : "w-4/5")} />
                  <Skeleton className="h-2.5 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export const inputClass =
  "w-full min-h-10 rounded-xl border border-[rgb(13_24_48/0.1)] bg-gradient-to-b from-[#f7f8fa] to-white px-3 py-2 text-[16px] sm:text-sm text-slate-900 shadow-[inset_0_1px_2px_rgb(13_24_48/0.06)] outline-none transition placeholder:text-slate-400 focus:border-[var(--lux-accent-bright)] focus:ring-4 focus:ring-[rgb(63_92_158/0.14)] disabled:bg-slate-50";

export function Field({
  label,
  hint,
  children,
  className,
  required = false,
  error,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
  required?: boolean;
  /** Shown in place of the hint, in red. */
  error?: string | undefined;
}) {
  return (
    <label
      className={cn(
        "block",
        error &&
          "[&_input]:border-rose-300 [&_select]:border-rose-300 [&_textarea]:border-rose-300",
        className,
      )}
    >
      <span className="mb-1.5 flex items-baseline gap-1 text-[0.82rem] font-medium text-slate-700">
        {label}
        {required ? (
          <span className="text-rose-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-rose-700">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled,
  className,
  size = "md",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3 py-1.5 text-[0.8rem]" : "px-4 py-2 text-[0.86rem]",
        variant === "primary" && "lux-press",
        variant === "secondary" && "lux-press-light",
        variant === "ghost" && "text-slate-600 transition-colors hover:bg-[rgb(13_24_48/0.05)]",
        variant === "danger" && "lux-press-light !text-rose-700",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function CopyButton({ value, label }: { value: string; label?: string | undefined }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          window.prompt("Copy:", value);
        }
      }}
      className="lux-press-light inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium"
      aria-label={`Copy ${label ?? value}`}
    >
      {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

/** Horizontal share bars for ranked lists (pages, sources…). */
export function RankList({
  rows,
  empty,
  max = 8,
}: {
  rows: { label: ReactNode; value: number; key: string }[];
  empty: string;
  max?: number;
}) {
  const top = rows.slice(0, max);
  const peak = Math.max(1, ...top.map((row) => row.value));
  if (!top.length) return <EmptyNote icon={<BarChart3 aria-hidden="true" />}>{empty}</EmptyNote>;
  return (
    <ul className="space-y-1">
      {top.map((row) => (
        <li
          key={row.key}
          className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2.5 py-1.5 text-sm"
        >
          <span
            className="absolute inset-y-0 left-0 rounded-md bg-gradient-to-r from-[#dfe6f3] to-[#eef2f9] shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]"
            style={{ width: `${(row.value / peak) * 100}%` }}
            aria-hidden="true"
          />
          <span className="relative min-w-0 truncate text-slate-700">{row.label}</span>
          <span className="relative shrink-0 font-semibold tabular-nums text-brand-ink">
            {row.value.toLocaleString()}
          </span>
        </li>
      ))}
    </ul>
  );
}

export const timeAgo = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days}d ago` : new Date(iso).toLocaleDateString();
};

export const sumBy = <T,>(rows: T[], pick: (row: T) => number) =>
  rows.reduce((total, row) => total + pick(row), 0);

/** Merges per-day count maps (pages, referrers…) into a ranked list. */
export function mergeCounts(maps: Record<string, number>[]) {
  const totals = new Map<string, number>();
  for (const map of maps)
    for (const [key, value] of Object.entries(map)) totals.set(key, (totals.get(key) ?? 0) + value);
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, label: key, value }));
}

export const PAGE_NAMES: Record<string, string> = {
  "/": "Home",
  "/about-us": "About",
  "/why-choose-us": "Why Choose Us",
  "/contact": "Contact",
  "/careers": "Careers",
  "/blog": "Blog",
  "/divisions": "Divisions",
  "/capabilities": "Capabilities",
  "/markets": "Markets",
  "/site-map": "Site map",
  "/privacy-policy": "Privacy policy",
  "/terms-conditions": "Terms",
};

export const pageLabel = (path: string) =>
  PAGE_NAMES[path] ??
  path
    .split("/")
    .filter(Boolean)
    .map((part) => part.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))
    .join(" › ");
