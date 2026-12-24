/**
 * Apply for a job (or join the talent network when `job` is null).
 *
 * Three short steps — about you, your experience, your resume — with every
 * field required except LinkedIn / portfolio. Problems are explained inline as
 * people go, and the resume is checked in the browser (type, size, real file
 * signature) before it's sent; the server then runs the full security scan
 * (src/lib/upload-security.ts). Saved to /admin › Careers with a reference
 * (A-1001…) and copied to Netlify Forms so the hiring team gets an email.
 */
import {
  AlertCircle,
  FileText,
  Loader2,
  Lock,
  Paperclip,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { Check } from "@/components/site/icons";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { IMAGE_TYPES, compatible, sniffType, typeFromName } from "@/lib/file-types";

import { PrivacyNotice } from "../PrivacyNotice";

import {
  RESUME_ACCEPT,
  RESUME_EXTENSIONS,
  RESUME_MAX_BYTES,
  RESUME_MIN_BYTES,
  START_OPTIONS,
  YEARS_OF_EXPERIENCE,
  type Job,
} from "@/data/careers";
import { INDEED_URL, OFFICE_PHONE, OFFICE_TEL } from "@/data/site";
import { trackEvent, visitContext } from "@/lib/analytics";
import { submitApplication } from "@/lib/careers-api";
import { fieldError, formatPhone, suggestEmail } from "@/lib/form-smarts";
import { notifyByEmail } from "@/lib/notify";
import { cn } from "@/lib/utils";

/** Every required field, in the order they appear (and are focused on error). */
const REQUIRED = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "location",
  "experience",
  "availability",
  "certifications",
  "authorized",
  "resume",
  "message",
] as const;
type FieldName = (typeof REQUIRED)[number] | "linkedin";
const ALL_FIELDS: FieldName[] = [...REQUIRED, "linkedin"];

const MESSAGE_MIN = 20;

function checkField(name: FieldName, raw: string): string {
  const value = raw.trim();
  switch (name) {
    case "location":
      return value.length >= 2 ? "" : "Enter the city and state you’re based in.";
    case "experience":
      return value ? "" : "Choose your years of relevant experience.";
    case "certifications":
      return value.length >= 2 ? "" : "List your licenses and certifications, or write “None”.";
    case "availability":
      return value ? "" : "Choose when you could start.";
    case "authorized":
      return value ? "" : "Choose yes or no.";
    case "resume":
      return value ? "" : "Attach your resume (PDF or Word).";
    case "message":
      return value.length >= MESSAGE_MIN
        ? ""
        : value
          ? `A little more, please—at least ${MESSAGE_MIN} characters.`
          : "Tell us a little about yourself.";
    case "linkedin":
      return !value || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(value)
        ? ""
        : "Enter a full link, like linkedin.com/in/yourname.";
    default:
      return fieldError(name, raw);
  }
}

const sizeLabel = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

/** Quick check of the file's first bytes, so a renamed or unreadable file is caught right away. */
async function looksLikeResume(file: File) {
  const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  const actual = sniffType(head);
  const claimed = typeFromName(file.name);
  return Boolean(actual && claimed && compatible(actual, claimed));
}

/**
 * Phone photos are often larger than the 5 MB limit. JPG, PNG and WebP photos
 * (and HEIC where the browser can read it) are resized to a sharp 2400 px JPEG,
 * which keeps every word of a photographed resume readable.
 */
async function shrinkPhoto(file: File): Promise<File | null> {
  const type = typeFromName(file.name);
  if (!type || !IMAGE_TYPES.includes(type) || file.size <= RESUME_MAX_BYTES * 0.9) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (!blob || blob.size > RESUME_MAX_BYTES) return null;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } catch {
    return null;
  }
}

export function ApplicationForm({ job }: { job: Job | null }) {
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const startedAt = useRef<number | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [filled, setFilled] = useState<Set<FieldName>>(new Set());
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  const [resume, setResume] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const [messageLength, setMessageLength] = useState(0);
  const [done, setDone] = useState<{
    reference: string;
    firstName: string;
    duplicate: boolean;
  } | null>(null);

  const setError = (name: FieldName, message: string) =>
    setErrors(({ [name]: _old, ...rest }) => (message ? { ...rest, [name]: message } : rest));
  const markFilled = (name: FieldName, value: boolean) =>
    setFilled((current) => {
      if (current.has(name) === value) return current;
      const next = new Set(current);
      if (value) next.add(name);
      else next.delete(name);
      return next;
    });

  const pickFile = async (file: File | null | undefined) => {
    setError("resume", "");
    setResume(null);
    markFilled("resume", false);
    if (fileRef.current && !file) fileRef.current.value = "";
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    let problem = "";
    if (!(RESUME_EXTENSIONS as readonly string[]).includes(ext))
      problem =
        "Please attach a PDF, Word (.doc or .docx) or text file, or a photo of your resume (JPG, PNG, HEIC or WebP).";
    else if (file.size > RESUME_MAX_BYTES) {
      const smaller = await shrinkPhoto(file);
      if (smaller && smaller.size <= RESUME_MAX_BYTES) file = smaller;
      else problem = "That file is larger than 5 MB. Please attach a smaller copy or a PDF.";
    } else if (file.size < RESUME_MIN_BYTES)
      problem = "That file looks empty. Please choose your resume.";
    else if (!(await looksLikeResume(file)))
      problem =
        "We couldn’t read that file—it may be damaged or renamed. Please save it again as a PDF.";
    if (problem) {
      setError("resume", problem);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setResume(file);
    markFilled("resume", true);
  };

  const onInput = (event: FormEvent<HTMLFormElement>) => {
    if (startedAt.current === null) {
      startedAt.current = Date.now();
      trackEvent("apply_start", job?.title ?? "General application");
    }
    const target = event.target as HTMLInputElement;
    const name = target.name as FieldName;
    if (!name || name === "resume") return;
    if (name === "message") setMessageLength(target.value.trim().length);
    if (name === "email") setEmailSuggestion(null);
    if ((REQUIRED as readonly string[]).includes(name))
      markFilled(name, !checkField(name, target.value));
    // Clear an error as soon as it's fixed.
    if (errors[name] && !checkField(name, target.value)) setError(name, "");
  };

  const onBlur = (event: FormEvent<HTMLFormElement>) => {
    const target = event.target as HTMLInputElement;
    const name = target.name as FieldName;
    if (!name || name === "resume" || target.type === "radio") return;
    if (!target.value.trim() && !errors[name]) return; // don't scold an untouched field
    setError(name, checkField(name, target.value));
    if (name === "email") setEmailSuggestion(suggestEmail(target.value));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const found: Partial<Record<FieldName, string>> = {};
    for (const name of ALL_FIELDS) {
      const message = checkField(name, name === "resume" ? (resume ? "yes" : "") : value(name));
      if (message) found[name] = message;
    }
    setErrors(found);
    const first = ALL_FIELDS.find((name) => found[name]);
    if (first) {
      const field =
        first === "resume"
          ? document.getElementById("apply-resume-zone")
          : first === "authorized"
            ? form.querySelector<HTMLElement>('input[name="authorized"]')
            : (form.elements.namedItem(first) as HTMLElement | null);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    data.delete("resume");
    if (resume) data.set("resume", resume);
    if (job) data.set("jobId", job.id);
    const seconds = startedAt.current
      ? Math.round((Date.now() - startedAt.current) / 1000)
      : undefined;
    data.set(
      "context",
      JSON.stringify({
        ...visitContext(),
        ...(seconds === undefined ? {} : { seconds }),
        page: window.location.pathname,
      }),
    );

    setSending(true);
    setFailure("");
    try {
      const result = await submitApplication({ data });
      setDone({
        reference: result.reference,
        firstName: value("firstName"),
        duplicate: result.duplicate,
      });
      if (result.notify)
        void notifyByEmail("job-application", {
          reference: result.reference,
          position: result.jobTitle,
          firstName: value("firstName"),
          lastName: value("lastName"),
          email: value("email"),
          phone: value("phone"),
          location: value("location"),
          experience: value("experience"),
          certifications: value("certifications"),
          availability: value("availability"),
          authorized: value("authorized"),
          resume: resume ? `${resume.name} — download it in the dashboard` : "",
          message: value("message"),
          dashboard: `${window.location.origin}/admin/careers`,
        });
      requestAnimationFrame(() =>
        document.getElementById("apply")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      // Messages written for applicants start with "RAS: "; anything else is technical.
      setFailure(
        message.includes("RAS: ")
          ? message.slice(message.indexOf("RAS: ") + 5)
          : "We couldn’t send your application just now. Please try again in a moment.",
      );
    } finally {
      setSending(false);
    }
  };

  if (done)
    return (
      <div role="status" className="animate-in fade-in zoom-in-[0.98] duration-500">
        <span className="grid size-14 place-items-center rounded-full bg-brand text-white shadow-[0_14px_30px_-14px_rgb(51_74_118/0.9)]">
          <Check className="size-7" strokeWidth={3} aria-hidden="true" />
        </span>
        <p className="eyebrow mt-6 tracking-[0.22em]">
          {done.duplicate ? "Already received" : "Application received"}
        </p>
        <h3 className="display-title mt-2 text-[2.15rem] text-brand-ink sm:text-[2.75rem]">
          Thank you, {done.firstName}.
        </h3>
        <p className="mt-3 max-w-2xl text-[1.05rem] leading-relaxed text-foreground">
          {done.duplicate ? (
            <>We already have your application—there’s no need to send it again. </>
          ) : job ? (
            <>
              Your application for <strong className="font-semibold">{job.title}</strong> is with
              our hiring team.{" "}
            </>
          ) : (
            <>You’re in our talent network—we’ll reach out when a role fits your experience. </>
          )}
          A real person reviews every application. If your experience is a match, we’ll contact you
          by phone or email.
        </p>
        <dl className="mt-6 inline-grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
          <div className="bg-tint px-5 py-3">
            <dt className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Your reference
            </dt>
            <dd className="mt-0.5 font-display text-[1.15rem] font-bold tracking-[0.06em] text-brand-ink">
              {done.reference}
            </dd>
          </div>
          <div className="bg-tint px-5 py-3">
            <dt className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Position
            </dt>
            <dd className="mt-0.5 font-medium text-brand-ink">{job?.title ?? "Talent network"}</dd>
          </div>
        </dl>
        <ol className="mt-7 grid max-w-2xl gap-3 sm:grid-cols-3">
          {[
            ["Received", "Your application is saved with your reference."],
            ["Reviewed", "Our hiring team reviews it, usually within a few business days."],
            ["We’ll call", "If it’s a match, we’ll reach out to talk next steps."],
          ].map(([title, text], index) => (
            <li key={title} className="rounded-lg border border-border bg-white p-4">
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full text-[0.88rem] font-bold",
                  index === 0 ? "bg-brand text-white" : "bg-tint text-brand",
                )}
              >
                {index === 0 ? <Check className="size-4" strokeWidth={3} /> : index + 1}
              </span>
              <p className="mt-2 font-display text-[1.04rem] font-semibold uppercase tracking-[0.08em] text-brand-ink">
                {title}
              </p>
              <p className="mt-0.5 text-[0.95rem] leading-snug text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    );

  const complete = filled.size;
  const problems = Object.keys(errors).length;

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onInput={onInput}
      onChange={onInput}
      onBlur={onBlur}
      noValidate
      name="job-application"
      aria-label={job ? `Apply for ${job.title}` : "Join the RAS talent network"}
      className="relative"
    >
      {/* Progress */}
      <div className="mb-6 rounded-lg border border-border bg-tint/60 px-4 py-3">
        <div className="flex items-center justify-between gap-3 text-[0.95rem]">
          <span className="font-medium text-brand-ink" aria-live="polite">
            {complete === REQUIRED.length
              ? "Everything’s filled in—ready to send."
              : `${complete} of ${REQUIRED.length} required fields complete`}
          </span>
          <span className="shrink-0 text-muted-foreground">About 3 minutes</span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"
          role="progressbar"
          aria-label="Application progress"
          aria-valuemin={0}
          aria-valuemax={REQUIRED.length}
          aria-valuenow={complete}
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-500"
            style={{ width: `${(complete / REQUIRED.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="grid gap-8">
        <Step number={1} title="About you">
          <Input
            name="firstName"
            label="First name"
            autoComplete="given-name"
            error={errors.firstName}
          />
          <Input
            name="lastName"
            label="Last name"
            autoComplete="family-name"
            error={errors.lastName}
          />
          <Input
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@email.com"
            error={errors.email}
            className="col-span-2 sm:col-span-1"
            hint={
              emailSuggestion ? (
                <span className="text-[0.95rem] text-brand-ink">
                  Did you mean{" "}
                  <button
                    type="button"
                    className="font-semibold text-brand underline underline-offset-4"
                    onClick={() => {
                      const input = formRef.current?.elements.namedItem(
                        "email",
                      ) as HTMLInputElement;
                      input.value = emailSuggestion;
                      setEmailSuggestion(null);
                      setError("email", "");
                      markFilled("email", true);
                    }}
                  >
                    {emailSuggestion}
                  </button>
                  ?
                </span>
              ) : null
            }
          />
          <Input
            name="phone"
            label="Phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="(555) 555-5555"
            phone
            error={errors.phone}
            className="col-span-2 sm:col-span-1"
          />
          <Input
            name="location"
            label="Where you’re based"
            autoComplete="address-level2"
            placeholder="City, State"
            error={errors.location}
            className="col-span-2"
          />
        </Step>

        <Step number={2} title="Your experience">
          <Select
            name="experience"
            label="Relevant experience"
            options={YEARS_OF_EXPERIENCE}
            error={errors.experience}
          />
          <Select
            name="availability"
            label="Available to start"
            options={START_OPTIONS}
            error={errors.availability}
          />
          <Input
            name="certifications"
            label="Licenses & certifications"
            placeholder="e.g. OSHA 30, HAZWOPER 40, TWIC, CDL—or “None”"
            error={errors.certifications}
            className="col-span-2"
          />
          <fieldset
            className="col-span-2 min-w-0"
            aria-describedby={errors.authorized ? "apply-authorized-error" : undefined}
          >
            <legend className="mb-2.5">
              <Label text="Authorized to work in the United States?" />
            </legend>
            <div className="flex gap-2">
              {[
                ["yes", "Yes"],
                ["no", "No"],
              ].map(([value, label]) => (
                <label
                  key={value}
                  className={cn(
                    "flex min-h-12 min-w-24 flex-1 cursor-pointer items-center justify-center rounded-lg border bg-white px-5 text-[1.04rem] font-medium transition-colors has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring hover:border-brand/45 sm:flex-none",
                    errors.authorized ? "border-safety-red/60" : "border-input",
                  )}
                >
                  <input
                    type="radio"
                    name="authorized"
                    value={value}
                    required
                    className="sr-only"
                    onChange={() => {
                      setError("authorized", "");
                      markFilled("authorized", true);
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>
            {errors.authorized ? (
              <ErrorText id="apply-authorized-error">{errors.authorized}</ErrorText>
            ) : null}
          </fieldset>
        </Step>

        <Step number={3} title="Resume & introduction">
          {/* Resume: drop zone over a real file input (keyboard and screen-reader friendly). */}
          <div className="col-span-2 grid gap-2">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <Label text="Resume" />
              <span className="text-[0.88rem] text-muted-foreground">
                PDF, Word or a photo · up to 5 MB
              </span>
            </span>
            {resume ? (
              <div className="flex items-center gap-3 rounded-lg border border-brand/30 bg-tint px-4 py-3">
                <FileText className="size-6 shrink-0 text-brand" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-brand-ink">{resume.name}</span>
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <ShieldCheck
                      className="size-3.5 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    {sizeLabel(resume.size)} · security-checked when you submit
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void pickFile(null)}
                  className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-white hover:text-brand-ink"
                  aria-label="Remove resume"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <label
                id="apply-resume-zone"
                tabIndex={-1}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  void pickFile(event.dataTransfer.files[0]);
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-4 py-6 text-center outline-none transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  dragging
                    ? "border-brand bg-tint"
                    : errors.resume
                      ? "border-safety-red/50 bg-safety-red/[0.03]"
                      : "border-input bg-white hover:border-brand/50 hover:bg-tint/50",
                )}
              >
                <Paperclip className="size-5 text-brand" aria-hidden="true" />
                <span className="text-[1.04rem] font-medium text-brand-ink">
                  <span className="hidden sm:inline">Drop your resume here or </span>
                  <span className="text-brand underline underline-offset-4">choose a file</span>
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  name="resume"
                  accept={RESUME_ACCEPT}
                  required
                  aria-describedby={errors.resume ? "apply-resume-error" : undefined}
                  className="sr-only"
                  onChange={(event) => void pickFile(event.target.files?.[0])}
                />
              </label>
            )}
            {errors.resume ? <ErrorText id="apply-resume-error">{errors.resume}</ErrorText> : null}
          </div>

          <div className="col-span-2 grid gap-2">
            <label
              htmlFor="apply-message"
              className="flex flex-wrap items-baseline justify-between gap-x-3"
            >
              <Label text={job ? "Why you’re a fit" : "The work you’re looking for"} />
              <span
                className={cn(
                  "text-[0.88rem] tabular-nums",
                  messageLength >= MESSAGE_MIN ? "text-emerald-700" : "text-muted-foreground",
                )}
              >
                {messageLength >= MESSAGE_MIN
                  ? "✓ Looks good"
                  : `${MESSAGE_MIN - messageLength} more characters`}
              </span>
            </label>
            <textarea
              id="apply-message"
              name="message"
              rows={4}
              maxLength={6000}
              required
              aria-required
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={errors.message ? "apply-message-error" : undefined}
              className={cn(
                "form-field min-h-28 resize-y",
                errors.message && "border-safety-red/60",
              )}
              placeholder={
                job
                  ? "Recent projects, crews you’ve led, equipment you operate…"
                  : "Your trade or field, the roles you’d like, and where you can work."
              }
            />
            {errors.message ? (
              <ErrorText id="apply-message-error">{errors.message}</ErrorText>
            ) : null}
          </div>

          <Input
            name="linkedin"
            label="LinkedIn or portfolio"
            type="url"
            inputMode="url"
            placeholder="linkedin.com/in/yourname"
            optional
            error={errors.linkedin}
            className="col-span-2"
          />
        </Step>
      </div>

      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {failure || problems ? (
        <p
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-safety-red/30 bg-safety-red/[0.05] px-4 py-3 text-[1rem] text-brand-ink"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0 text-safety-red" aria-hidden="true" />
          {failure ||
            `${problems} ${problems === 1 ? "field needs" : "fields need"} a look—they’re marked above.`}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-[0.92rem] leading-snug text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden="true" />
          <span>
            All fields are required except LinkedIn. Sent securely and used only for hiring at RAS.{" "}
            <a
              href={INDEED_URL}
              target="_blank"
              rel="noreferrer"
              className="text-brand underline decoration-brand/40 underline-offset-4 hover:decoration-brand"
            >
              Prefer Indeed?
            </a>
          </span>
        </p>
        <button
          type="submit"
          disabled={sending}
          className="group inline-flex min-h-13 w-full shrink-0 items-center justify-center gap-3 rounded-md bg-brand px-8 py-3.5 font-display text-[1.04rem] font-semibold uppercase tracking-[0.12em] text-white shadow-[0_14px_30px_-14px_rgb(51_74_118/0.95)] transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-70 sm:w-auto"
        >
          {sending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Sending securely…
            </>
          ) : (
            <>
              {job ? "Submit application" : "Join the talent network"}
              <Send
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          )}
        </button>
      </div>
      <PrivacyNotice
        action="submitting your application"
        extra="Your information is used only to consider you for employment at RAS."
        className="mt-4"
      />
      <p className="mt-3 text-[0.88rem] text-muted-foreground">
        Need help applying? Call{" "}
        <a href={OFFICE_TEL} className="font-medium text-brand hover:underline">
          {OFFICE_PHONE}
        </a>{" "}
        and ask for our hiring team.
      </p>
    </form>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-4 flex w-full items-center gap-3 border-b border-border pb-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand font-display text-[0.92rem] font-bold text-white">
          {number}
        </span>
        <span className="font-display text-[1.05rem] font-semibold uppercase tracking-[0.1em] text-brand-ink">
          {title}
        </span>
      </legend>
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5">{children}</div>
    </fieldset>
  );
}

function Label({ text, optional }: { text: string; optional?: boolean }) {
  return (
    <span className="font-display text-[0.92rem] font-semibold uppercase tracking-[0.12em] text-brand-ink">
      {text}
      {optional ? (
        <span className="ml-2 font-sans text-[0.88rem] font-normal normal-case tracking-normal text-muted-foreground">
          Optional
        </span>
      ) : (
        <span className="ml-1 text-brand" aria-hidden="true">
          *
        </span>
      )}
    </span>
  );
}

function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="mt-1 flex items-start gap-1.5 text-[0.92rem] font-medium leading-snug text-safety-red"
    >
      <AlertCircle className="mt-px size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

function Input({
  name,
  label,
  type = "text",
  optional,
  autoComplete,
  inputMode,
  placeholder,
  phone,
  error,
  hint,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  optional?: boolean;
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel" | "url";
  placeholder?: string;
  phone?: boolean;
  error?: string | undefined;
  hint?: ReactNode;
  className?: string;
}) {
  const id = `apply-${name}`;
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div
      className={cn("grid min-w-0 content-start gap-2", className ?? "col-span-2 sm:col-span-1")}
    >
      <label htmlFor={id}>
        <Label text={label} optional={optional ?? false} />
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={!optional}
        aria-required={!optional || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        autoComplete={autoComplete}
        inputMode={inputMode}
        autoCapitalize={type === "email" || type === "url" ? "none" : undefined}
        spellCheck={type === "email" || type === "url" ? false : undefined}
        placeholder={placeholder}
        maxLength={type === "url" ? 300 : 200}
        onInput={
          phone
            ? (event) => {
                event.currentTarget.value = formatPhone(event.currentTarget.value);
              }
            : undefined
        }
        className={cn("form-field h-12", error && "border-safety-red/60")}
      />
      {error ? <ErrorText id={`${id}-error`}>{error}</ErrorText> : null}
      {hint ? (
        <div id={`${id}-hint`} aria-live="polite">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

function Select({
  name,
  label,
  options,
  error,
}: {
  name: string;
  label: string;
  options: readonly string[];
  error?: string | undefined;
}) {
  const id = `apply-${name}`;
  return (
    <div className="col-span-2 grid min-w-0 content-start gap-2 sm:col-span-1">
      <label htmlFor={id}>
        <Label text={label} />
      </label>
      <select
        id={id}
        name={name}
        defaultValue=""
        required
        aria-required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn("form-field h-12 bg-white", error && "border-safety-red/60")}
      >
        <option value="" disabled>
          Select…
        </option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      {error ? <ErrorText id={`${id}-error`}>{error}</ErrorText> : null}
    </div>
  );
}
