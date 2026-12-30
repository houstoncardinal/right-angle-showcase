/**
 * Server functions for careers: job listings (managed in /admin › Careers,
 * published on /careers) and applications (with an optional resume file).
 *
 * Stored with the rest of the portal's data (./store — Netlify Blobs):
 *   jobs/<id>            Job
 *   applications/<id>    Application
 *   resumes/<id>         the resume file of application <id>
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SiteScope } from "./live-updates";

import { uid, type SubmissionContext } from "@/data/admin";
import {
  APPLICATION_STAGES,
  EMPLOYMENT_TYPES,
  INTERVIEW_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  RESUME_MAX_BYTES,
  RESUME_MIN_BYTES,
  START_OPTIONS,
  YEARS_OF_EXPERIENCE,
  WORKPLACES,
  applicationRef,
  isLive,
  payProblem,
  slugify,
  type Application,
  type Job,
} from "@/data/careers";
import { describeRequest, recordEvent } from "./admin-api";
import { cleanLine, cleanText, cleanUrl, guardSubmission, visibleError } from "./form-security";
import { all, kv, nextNumber, sha } from "./store";
import { reputationCheck, scanUpload } from "./upload-security";

/** Clears cached pages and tells open pages to reload (see lib/live-updates.ts). */
const announce = async (...scopes: SiteScope[]) =>
  (await import("./site-updates.server")).announceSiteChange(...scopes);

const byNewest = <T extends { createdAt: string }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt);

/** Featured first, then "hiring now", then most recently posted. */
const byListing = (a: Job, b: Job) =>
  Number(b.featured) - Number(a.featured) ||
  Number(b.urgent) - Number(a.urgent) ||
  (b.postedAt ?? b.createdAt).localeCompare(a.postedAt ?? a.createdAt);

/* ------------------------------------------------------------ Public -- */

/** Every job live on the site right now. */
export const getPublicJobs = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const jobs = (await all<Job>("jobs/")).filter((job) => isLive(job));
    return { jobs: jobs.sort(byListing) };
  } catch {
    return { jobs: [] as Job[] };
  }
});

/** One job by its URL; `closed` when it exists but isn't live any more. */
export const getPublicJob = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data }) => {
    const jobs = await all<Job>("jobs/");
    const job = jobs.find((item) => item.slug === data.slug);
    if (!job || job.status === "draft") return { job: null, closed: false };
    if (!isLive(job)) return { job: null, closed: true, title: job.title };
    return { job, closed: false };
  });

/* ------------------------------------------------------------- Admin -- */

export const getCareersAdmin = createServerFn({ method: "GET" }).handler(async () => {
  const store = await kv();
  const [jobs, applications] = await Promise.all([
    all<Job>("jobs/"),
    all<Application>("applications/"),
  ]);
  return {
    jobs: jobs.sort(byNewest),
    applications: applications.sort(byNewest),
    storage: store.mode,
  };
});

const lines = z.array(z.string().trim().min(1).max(400)).max(40).default([]);

const jobInput = z.object({
  id: z.string().max(64).optional(),
  title: z.string().trim().min(2).max(120),
  division: z.string().max(40).default(""),
  department: z.string().trim().max(80).default(""),
  level: z.enum(EXPERIENCE_LEVELS),
  type: z.enum(EMPLOYMENT_TYPES),
  workplace: z.enum(WORKPLACES),
  city: z.string().trim().max(80).default(""),
  state: z.string().trim().max(3).default(""),
  locationNote: z.string().trim().max(160).default(""),
  payMin: z.number().min(0).max(10_000_000).nullable(),
  payMax: z.number().min(0).max(10_000_000).nullable(),
  payPeriod: z.enum(["hour", "year"]),
  showPay: z.boolean(),
  summary: z.string().trim().max(400).default(""),
  about: z.string().trim().max(8000).default(""),
  responsibilities: lines,
  requirements: lines,
  preferred: lines,
  certifications: lines,
  benefits: lines,
  schedule: z.string().trim().max(160).default(""),
  travel: z.string().trim().max(160).default(""),
  openings: z.number().int().min(1).max(999),
  featured: z.boolean(),
  urgent: z.boolean(),
  status: z.enum(JOB_STATUSES.map((s) => s.id) as [Job["status"], ...Job["status"][]]),
  closesAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  // Web addresses only: the apply button opens it, so nothing else may run as a link.
  externalUrl: z
    .string()
    .trim()
    .max(500)
    .regex(/^https?:\/\/[^\s/]+\S*$/i, "Use a full https:// address.")
    .optional()
    .or(z.literal("")),
});

async function uniqueSlug(base: string, ignoreId?: string) {
  const jobs = await all<Job>("jobs/");
  const taken = new Set(jobs.filter((job) => job.id !== ignoreId).map((job) => job.slug));
  const root = base || "position";
  let slug = root;
  for (let n = 2; taken.has(slug); n++) slug = `${root}-${n}`;
  return slug;
}

/** Creates a job (no id) or saves changes to one. */
export const saveJob = createServerFn({ method: "POST" })
  .validator(jobInput)
  .handler(async ({ data }) => {
    const store = await kv();
    const now = new Date().toISOString();
    const { id, closesAt, externalUrl, ...fields } = data;
    const existing = id ? await store.get<Job>(`jobs/${id}`) : null;
    if (id && !existing) throw new Error("Job not found");
    const payIssue = fields.status === "open" ? payProblem(fields) : "";
    if (payIssue) throw new Error(payIssue);
    const job: Job = {
      ...fields,
      externalUrl: externalUrl ?? "",
      ...(closesAt ? { closesAt } : {}),
      id: existing?.id ?? uid(),
      // Kept once created, so links people shared keep working.
      slug:
        existing?.slug ??
        (await uniqueSlug(slugify([fields.title, fields.city].filter(Boolean).join(" ")))),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      ...((existing?.postedAt ?? (fields.status === "open" ? now : undefined))
        ? { postedAt: existing?.postedAt ?? now }
        : {}),
    };
    await store.set(`jobs/${job.id}`, job);
    await announce("jobs");
    return job;
  });

export const setJobStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(JOB_STATUSES.map((s) => s.id) as [Job["status"], ...Job["status"][]]),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const job = await store.get<Job>(`jobs/${data.id}`);
    if (!job) throw new Error("Job not found");
    const payIssue = data.status === "open" ? payProblem(job) : "";
    if (payIssue) throw new Error(payIssue);
    const now = new Date().toISOString();
    const next: Job = {
      ...job,
      status: data.status,
      updatedAt: now,
      ...(data.status === "open" && !job.postedAt ? { postedAt: now } : {}),
    };
    await store.set(`jobs/${job.id}`, next);
    await announce("jobs");
    return next;
  });

/** A draft copy of a job, to post a similar role quickly. */
export const duplicateJob = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    const store = await kv();
    const job = await store.get<Job>(`jobs/${data.id}`);
    if (!job) throw new Error("Job not found");
    const now = new Date().toISOString();
    const { postedAt: _posted, ...rest } = job;
    const copy: Job = {
      ...rest,
      id: uid(),
      title: `${job.title} (copy)`,
      slug: await uniqueSlug(`${job.slug}-copy`),
      status: "draft",
      createdAt: now,
      updatedAt: now,
    };
    await store.set(`jobs/${copy.id}`, copy);
    await announce("jobs");
    return copy;
  });

/** Deletes a job. Its applications are kept (they still name the role). */
export const deleteJob = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    await (await kv()).remove(`jobs/${data.id}`);
    await announce("jobs");
    return { ok: true };
  });

/* ------------------------------------------------------ Applications -- */

const text = (form: FormData, name: string, max: number) => cleanLine(form.get(name), max);

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const DUPLICATE_WINDOW_MS = 24 * 3_600_000;

/**
 * An application from /careers. Sent as FormData so the resume comes with it.
 * Every field is required except LinkedIn / portfolio. The resume is scanned
 * (src/lib/upload-security.ts) before anything is stored.
 */
export const submitApplication = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    return input;
  })
  .handler(async ({ data: form }) => {
    const store = await kv();
    const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
    const header = (name: string) => getRequestHeader(name) ?? undefined;

    const blocked = await guardSubmission({
      store,
      header,
      ip:
        getRequestHeader("x-nf-client-connection-ip") ??
        getRequestIP({ xForwardedFor: true }) ??
        "",
      form: "application",
      limit: 5,
    });
    if (blocked) throw visibleError(blocked);

    // Required fields (validated again here — the browser can't be trusted).
    const firstName = text(form, "firstName", 100);
    const lastName = text(form, "lastName", 100);
    const email = text(form, "email", 200).toLowerCase();
    const phone = text(form, "phone", 40);
    const location = text(form, "location", 120);
    const experience = text(form, "experience", 40);
    const certifications = text(form, "certifications", 400);
    const availability = text(form, "availability", 40);
    const authorized = text(form, "authorized", 3);
    const message = cleanText(form.get("message"), 6000);
    const linkedin = cleanUrl(form.get("linkedin"));
    const missing = [
      !firstName && "first name",
      !lastName && "last name",
      !EMAIL.test(email) && "email",
      phone.replace(/\D/g, "").length < (phone.startsWith("+") ? 8 : 10) && "phone",
      location.length < 2 && "location",
      !(YEARS_OF_EXPERIENCE as readonly string[]).includes(experience) && "experience",
      certifications.length < 2 && "licenses & certifications",
      !(START_OPTIONS as readonly string[]).includes(availability) && "start date",
      authorized !== "yes" && authorized !== "no" && "work authorization",
      message.length < 20 && "message",
    ].filter(Boolean);
    if (missing.length) throw visibleError(`Please complete: ${missing.join(", ")}.`);

    const jobId = text(form, "jobId", 64);
    const job = jobId ? await store.get<Job>(`jobs/${jobId}`) : null;
    if (jobId && (!job || !isLive(job)))
      throw visibleError("This position is no longer accepting applications.");

    // The same person applying twice for the same role (a double tap or a resend).
    const applicantKey = `applicants/${await sha(`${email}|${job?.id ?? "general"}`)}`;
    const previous = await store.get<{ number: number; at: string }>(applicantKey);
    if (previous && Date.now() - Date.parse(previous.at) < DUPLICATE_WINDOW_MS)
      return {
        ok: true,
        reference: applicationRef(previous.number),
        jobTitle: job?.title ?? "General application",
        notify: false,
        duplicate: true,
      };

    // The resume: required, and scanned before it's stored.
    const file = form.get("resume");
    if (!(file instanceof File) || file.size === 0)
      throw visibleError("Please attach your resume (PDF or Word).");
    const scan = await scanUpload(
      { name: file.name, size: file.size, data: await file.arrayBuffer() },
      { min: RESUME_MIN_BYTES, max: RESUME_MAX_BYTES },
    );
    if (!scan.ok) {
      console.warn("[careers] resume rejected:", scan.detail);
      throw visibleError(scan.reason);
    }
    const reputation = await reputationCheck(scan.sha256, process.env["VIRUSTOTAL_API_KEY"]);
    if (reputation === "malicious") {
      console.warn("[careers] resume rejected: flagged by antivirus engines");
      throw visibleError("That file didn’t pass our security scan, so it wasn’t uploaded.");
    }

    let context: SubmissionContext = {};
    try {
      context = JSON.parse(text(form, "context", 2000) || "{}") as SubmissionContext;
    } catch {
      /* optional */
    }
    const seconds = typeof context.seconds === "number" ? context.seconds : undefined;
    const spamReason = text(form, "website", 300)
      ? "A hidden field only bots fill in was completed"
      : seconds !== undefined && seconds < 4
        ? "Sent within seconds of opening the form"
        : (message.match(/https?:\/\/|www\./gi) ?? []).length > 3
          ? "Message contains several links"
          : "";

    const number = await nextNumber("applications-counter");
    const id = uid();
    const now = new Date().toISOString();
    const bytes = await file.arrayBuffer();
    await store.setFile(`resumes/${id}`, bytes, {
      name: scan.name,
      type: scan.mime,
      sha256: scan.sha256,
    });
    const resume: NonNullable<Application["resume"]> = {
      name: scan.name,
      size: file.size,
      type: scan.mime,
      sha256: scan.sha256,
      scan: `Passed: ${scan.checks.join(", ")}${reputation === "clean" ? ", antivirus engines" : ""}`,
    };

    const application: Application = {
      id,
      number,
      createdAt: now,
      jobId: job?.id ?? null,
      jobTitle: job?.title ?? "General application",
      jobSlug: job?.slug ?? "",
      firstName,
      lastName,
      email,
      phone,
      location,
      experience,
      certifications,
      availability,
      authorized: authorized as "yes" | "no",
      linkedin,
      message,
      resume,
      stage: "new",
      stageAt: now,
      history: [{ t: now, kind: "received", text: `Applied — ${job?.title ?? "talent network"}` }],
      rating: 0,
      notes: "",
      read: false,
      spam: spamReason.length > 0,
      ...(spamReason ? { spamReason } : {}),
      context: Object.fromEntries(
        Object.entries({ ...context, ...describeRequest(header) }).filter(
          ([, value]) => value !== undefined && value !== "",
        ),
      ) as SubmissionContext,
    };
    await store.set(`applications/${id}`, application);
    if (!application.spam) {
      await store.set(applicantKey, { number, at: now });
      await recordEvent("job_apply");
    }
    return {
      ok: true,
      reference: applicationRef(number),
      jobTitle: application.jobTitle,
      notify: !application.spam,
      duplicate: false,
    };
  });

export const updateApplication = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      stage: z
        .enum(
          APPLICATION_STAGES.map((s) => s.id) as [Application["stage"], ...Application["stage"][]],
        )
        .optional(),
      rating: z.number().int().min(0).max(5).optional(),
      notes: z.string().max(8000).optional(),
      read: z.boolean().optional(),
      spam: z.boolean().optional(),
      /** Schedule (or update) an interview; null cancels it. */
      interview: z
        .object({
          at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
          type: z.enum(INTERVIEW_TYPES),
          where: z.string().trim().max(300),
          with: z.string().trim().max(160),
          notes: z.string().trim().max(2000),
        })
        .nullable()
        .optional(),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const current = await store.get<Application>(`applications/${data.id}`);
    if (!current) throw new Error("Application not found");
    const now = new Date().toISOString();
    const history = [...(current.history ?? [])];
    const label = (id: Application["stage"]) =>
      APPLICATION_STAGES.find((item) => item.id === id)?.label ?? id;

    const next: Application = { ...current };
    if (data.rating !== undefined && data.rating !== current.rating) {
      next.rating = data.rating;
      history.push({
        t: now,
        kind: "rating",
        text: data.rating ? `Rated ${data.rating} of 5` : "Rating cleared",
      });
    }
    if (data.notes !== undefined) next.notes = cleanText(data.notes, 8000);
    if (data.read !== undefined) next.read = data.read;
    if (data.spam !== undefined) next.spam = data.spam;
    if (data.interview !== undefined) {
      if (data.interview === null) {
        delete next.interview;
        history.push({ t: now, kind: "interview", text: "Interview canceled" });
      } else {
        next.interview = data.interview;
        const when = new Date(data.interview.at).toLocaleString("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        });
        history.push({
          t: now,
          kind: "interview",
          text: `${current.interview ? "Interview updated" : "Interview scheduled"}: ${data.interview.type}, ${when}`,
        });
        // Scheduling an interview moves an earlier-stage application to "Interview".
        if (!data.stage && ["new", "reviewing", "screen"].includes(current.stage))
          data.stage = "interview";
      }
    }
    if (data.stage && data.stage !== current.stage) {
      next.stage = data.stage;
      next.stageAt = now;
      next.read = true;
      history.push({
        t: now,
        kind: "stage",
        text: `${label(current.stage)} → ${label(data.stage)}`,
      });
    }
    next.history = history.slice(-100);
    await store.set(`applications/${data.id}`, next);
    await announce("applications");
    return next;
  });

export const deleteApplication = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    const store = await kv();
    await Promise.all([
      store.remove(`applications/${data.id}`),
      store.remove(`resumes/${data.id}`),
    ]);
    await announce("applications");
    return { ok: true };
  });

/** An applicant's resume, for download from the dashboard. */
export const getResume = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    const file = await (await kv()).getFile(`resumes/${data.id}`);
    if (!file) throw new Error("Resume not found");
    return {
      name: file.meta["name"] ?? "resume",
      type: file.meta["type"] ?? "application/octet-stream",
      base64: Buffer.from(file.data).toString("base64"),
    };
  });
