/**
 * Careers: job listings managed in /admin › Careers and published on /careers,
 * and the applications people send. Shared by the server functions
 * (src/lib/careers-api.ts), the public pages and the dashboard.
 *
 * A job's division is chosen by the owner for each listing (optional) — it is
 * never inferred.
 */
import { UPLOAD_EXTENSIONS } from "@/lib/file-types";

import type { SubmissionContext } from "./admin";

/* --------------------------------------------------------------- Jobs -- */

export const JOB_STATUSES = [
  { id: "open", label: "Live", hint: "On the careers page, accepting applications" },
  { id: "draft", label: "Draft", hint: "Only visible here" },
  { id: "paused", label: "Paused", hint: "Hidden from the site for now" },
  { id: "closed", label: "Closed", hint: "Filled or no longer hiring" },
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number]["id"];

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Temporary",
  "Seasonal",
  "Internship",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const WORKPLACES = ["On-site", "Field / travel", "Hybrid", "Remote"] as const;
export type Workplace = (typeof WORKPLACES)[number];

export const EXPERIENCE_LEVELS = [
  "Entry level",
  "Experienced",
  "Senior",
  "Lead / supervisor",
  "Manager",
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const PAY_PERIODS = [
  { id: "hour", label: "per hour", short: "/hr" },
  { id: "year", label: "per year", short: "/yr" },
] as const;
export type PayPeriod = (typeof PAY_PERIODS)[number]["id"];

export type Job = {
  id: string;
  /** URL: /careers/<slug>. Set when the job is created and kept, so shared links never break. */
  slug: string;
  title: string;
  /** A division slug ("safety"…) chosen by the owner, or "" for company-wide roles. */
  division: string;
  department: string;
  level: ExperienceLevel;
  type: EmploymentType;
  workplace: Workplace;
  city: string;
  /** Two-letter state code. */
  state: string;
  /** Extra detail, e.g. "Job sites across Southern California". */
  locationNote: string;
  payMin: number | null;
  payMax: number | null;
  payPeriod: PayPeriod;
  showPay: boolean;
  /** One or two sentences for the job list and search results. */
  summary: string;
  /** About the role, in paragraphs (blank line between paragraphs). */
  about: string;
  responsibilities: string[];
  requirements: string[];
  preferred: string[];
  /** Licenses and certifications the role needs, e.g. OSHA 30, TWIC. */
  certifications: string[];
  benefits: string[];
  schedule: string;
  travel: string;
  openings: number;
  featured: boolean;
  /** "Hiring now" badge. */
  urgent: boolean;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  /** First time the job went live. */
  postedAt?: string;
  /** Optional last day to apply (YYYY-MM-DD); the job leaves the site after it. */
  closesAt?: string;
  /** Optional outside listing (e.g. the same job on Indeed). */
  externalUrl: string;
};

/** The fields an owner edits (everything the server doesn't manage). */
export type JobInput = Omit<Job, "id" | "slug" | "createdAt" | "updatedAt" | "postedAt">;

export const emptyJob = (): JobInput => ({
  title: "",
  division: "",
  department: "",
  level: "Experienced",
  type: "Full-time",
  workplace: "On-site",
  city: "",
  state: "CA",
  locationNote: "",
  payMin: null,
  payMax: null,
  payPeriod: "hour",
  showPay: true,
  summary: "",
  about: "",
  responsibilities: [],
  requirements: [],
  preferred: [],
  certifications: [],
  benefits: [],
  schedule: "",
  travel: "",
  openings: 1,
  featured: false,
  urgent: false,
  status: "draft",
  externalUrl: "",
});

/** Live on the site right now: open and not past its closing date. */
export function isLive(job: Pick<Job, "status" | "closesAt">, today = new Date()) {
  if (job.status !== "open") return false;
  if (!job.closesAt) return true;
  return job.closesAt >= today.toISOString().slice(0, 10);
}

export const jobLocation = (job: Pick<Job, "city" | "state" | "workplace">) =>
  job.workplace === "Remote"
    ? "Remote"
    : [job.city, job.state].filter(Boolean).join(", ") || "Multiple locations";

const money = (value: number, period: PayPeriod) =>
  period === "hour"
    ? `$${value % 1 ? value.toFixed(2) : value}`
    : value >= 1000
      ? `$${Math.round(value / 1000)}k`
      : `$${value}`;

/** "$28–$36/hr", "$30/hr", "From $85k/yr" (drafts only), or "" when pay isn't shown. */
export function payRange(job: Pick<Job, "payMin" | "payMax" | "payPeriod" | "showPay">) {
  if (!job.showPay || (job.payMin === null && job.payMax === null)) return "";
  const short = PAY_PERIODS.find((period) => period.id === job.payPeriod)?.short ?? "";
  if (job.payMin !== null && job.payMax !== null && job.payMax > job.payMin)
    return `${money(job.payMin, job.payPeriod)}–${money(job.payMax, job.payPeriod)}${short}`;
  if (job.payMin !== null && job.payMin === job.payMax)
    return `${money(job.payMin, job.payPeriod)}${short}`;
  const value = job.payMin ?? job.payMax!;
  return `${job.payMin !== null ? "From " : "Up to "}${money(value, job.payPeriod)}${short}`;
}

/**
 * Pay transparency: California (Labor Code 432.3) requires employers with 15+
 * employees to include the pay scale, the range they reasonably expect to pay,
 * in every job posting. So a job can't go live without a shown range: both ends
 * set (the same number is fine for a fixed rate), the top at least the bottom.
 * Returns why a job can't be posted yet, or "" when it can.
 */
export function payProblem(job: Pick<Job, "payMin" | "payMax" | "showPay">) {
  if (job.payMin === null || job.payMax === null || job.payMin <= 0)
    return "Add the pay range (from and to) before posting. California requires a pay range on every job posting.";
  if (job.payMax < job.payMin) return "The top of the pay range is lower than the bottom.";
  if (!job.showPay) return "Show the pay range on the posting. California requires it.";
  return "";
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);

/** "Posted today", "Posted 3 days ago"… */
export function postedAgo(iso?: string) {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  const months = Math.floor(days / 30);
  return `Posted ${months} month${months === 1 ? "" : "s"} ago`;
}

/** schema.org JobPosting employmentType values. */
export const SCHEMA_EMPLOYMENT: Record<EmploymentType, string> = {
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  Contract: "CONTRACTOR",
  Temporary: "TEMPORARY",
  Seasonal: "TEMPORARY",
  Internship: "INTERN",
};

/* ------------------------------------------------------- Applications -- */

/**
 * The hiring pipeline, in order. "Closed" stages end an application;
 * "declined" keeps its id from earlier versions (shown as "Not selected").
 */
export const APPLICATION_STAGES = [
  { id: "new", label: "New", hint: "Not reviewed yet", closed: false },
  { id: "reviewing", label: "In review", hint: "Resume and details under review", closed: false },
  { id: "screen", label: "Phone screen", hint: "A first call to talk it through", closed: false },
  { id: "interview", label: "Interview", hint: "Interview scheduled or held", closed: false },
  { id: "offer", label: "Offer", hint: "Offer extended", closed: false },
  { id: "hired", label: "Hired", hint: "Accepted — welcome aboard", closed: true },
  { id: "declined", label: "Not selected", hint: "Considered, not moving forward", closed: true },
  { id: "withdrawn", label: "Withdrawn", hint: "The applicant withdrew", closed: true },
] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number]["id"];
export const stageInfo = (stage: ApplicationStage) =>
  APPLICATION_STAGES.find((item) => item.id === stage) ?? APPLICATION_STAGES[0];
/** The stages an application moves through on the way to a hire. */
export const PIPELINE_STEPS = APPLICATION_STAGES.filter(
  (item) => !item.closed || item.id === "hired",
);

export const INTERVIEW_TYPES = ["Phone", "Video", "In person", "On site"] as const;
export type Interview = {
  /** Local date and time, "YYYY-MM-DDTHH:mm". */
  at: string;
  type: (typeof INTERVIEW_TYPES)[number];
  /** Address, meeting link or phone number. */
  where: string;
  /** Who's interviewing. */
  with: string;
  notes: string;
};

/** One step in an application's history (newest last). */
export type ApplicationEvent = {
  t: string;
  /** "stage", "interview", "note", "rating"… */
  kind: "received" | "stage" | "interview" | "note" | "rating";
  text: string;
};

export const YEARS_OF_EXPERIENCE = [
  "Less than 1 year",
  "1–2 years",
  "3–5 years",
  "6–10 years",
  "10+ years",
] as const;

export const START_OPTIONS = [
  "Immediately",
  "Within 2 weeks",
  "Within a month",
  "Flexible",
] as const;

/** Resume formats accepted: documents and photos (verified by content on the server). */
export const RESUME_TYPES = {
  "application/pdf": "PDF",
  "application/msword": "Word",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "text/plain": "Text",
  "image/jpeg": "Photo",
  "image/png": "Photo",
  "image/webp": "Photo",
  "image/heic": "Photo",
} as const;
export const RESUME_EXTENSIONS = Object.values(UPLOAD_EXTENSIONS).flat();
/** Extensions plus photo MIME types, so phones offer the photo library and camera too. */
export const RESUME_ACCEPT = [
  ...RESUME_EXTENSIONS.map((ext) => `.${ext}`),
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
  "image/webp",
].join(",");
export const RESUME_MIN_BYTES = 200;
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;

export type Application = {
  id: string;
  /** Shown to the applicant as their reference (A-1001…). */
  number: number;
  createdAt: string;
  /** null for a general (talent network) application. */
  jobId: string | null;
  jobTitle: string;
  jobSlug: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  experience: string;
  certifications: string;
  availability: string;
  /** Authorized to work in the US. */
  authorized: "yes" | "no" | "";
  linkedin: string;
  message: string;
  resume?: {
    name: string;
    size: number;
    type: string;
    /** SHA-256 of the file, and what the security scan found. */
    sha256?: string;
    scan?: string;
  };
  stage: ApplicationStage;
  /** 0–5 stars, set by the hiring team. */
  rating: number;
  notes: string;
  interview?: Interview;
  history?: ApplicationEvent[];
  /** When the application entered its current stage. */
  stageAt?: string;
  read: boolean;
  spam: boolean;
  spamReason?: string;
  context?: SubmissionContext;
};

export const applicationRef = (number: number) => `A-${number}`;
