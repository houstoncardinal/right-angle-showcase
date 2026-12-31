import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  Handshake,
  MessageSquareText,
  Send,
  Siren,
  Landmark,
} from "lucide-react";
import { ArrowRight, ArrowUpRight, Check, Mail, Phone } from "@/components/site/icons";

import { contact, contactForm } from "@/data/content";
import {
  INDEED_URL,
  CONTACT_EMAIL,
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  OFFICE_PHONE,
  OFFICE_TEL,
  SERVICE_REQUEST_URL,
  divisions,
} from "@/data/site";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { companyInfo } from "@/data/company";
import { ofCategory, shownNumber } from "@/lib/credentials/model";
import { useCredentials, useFill } from "./credentials/context";
import { CoveragePanel, LocationDirectory } from "./CoverageMap";
import { FederalCredentials } from "./FederalCredentials";
import { PrivacyNotice } from "./PrivacyNotice";
import { submitContactForm } from "@/lib/admin-api";
import { trackEvent, visitContext } from "@/lib/analytics";
import {
  clearDraft,
  fieldError,
  formatPhone,
  loadDraft,
  MESSAGE_MIN,
  saveDraft,
  suggestEmail,
} from "@/lib/form-smarts";
import { notifyByEmail } from "@/lib/notify";
import { Anchor, HeaderRow } from "./Enterprise";
import { ButtonLink, ContactText, Email, HeroBreadcrumbs, Reveal, TrustBadges } from "./Shared";
import { altFor, srcSetFor } from "@/data/image-catalog";

import { contactFaqs } from "@/data/faqs";
import { FaqBand } from "./Landing";
import { SiteImg } from "@/components/site/images/context";
const labels = contactForm.fields;

/** How soon the work is needed — the first option routes to the 24/7 line. */
const TIMELINES = ["Emergency — now", "Within 30 days", "1–3 months", "Planning ahead"];
const interestOptions = [
  ...divisions.map((division) => division.title),
  "Becoming a Service Partner",
  "Other",
];

type SentSummary = {
  firstName: string;
  interest: string;
  business: string;
  /** The visitor's reference, e.g. "W-1042" (only when saved). */
  reference?: string;
  emergency: boolean;
};

/** Text fields checked as the visitor goes, in the order they appear. */
/** Typed fields, in page order. Every field on the form is required. */
const CHECKED_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "business",
  "location",
  "message",
] as const;
/** Every typed field kept in the draft. */
const DRAFT_FIELDS = CHECKED_FIELDS;
const DRAFT_KEY = "ras-contact-draft";
const MESSAGE_MAX = 4000;

export function ContactPage() {
  const poc = companyInfo.pointOfContact;
  const { fill } = useFill();
  const [sent, setSent] = useState<false | "saved" | "mailto">(false);
  const [sending, setSending] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [timeline, setTimeline] = useState("");
  const [sentSummary, setSentSummary] = useState<SentSummary | null>(null);
  const [interestError, setInterestError] = useState(false);
  const [timelineError, setTimelineError] = useState(false);
  /** Plain-language problems, shown under each field once it has been left. */
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** "Did you mean …@gmail.com?" for a mistyped email domain. */
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [messageLength, setMessageLength] = useState(0);
  /** Shown above the button when a send attempt found problems. */
  const [problemCount, setProblemCount] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  /** When the visitor first touched the form (time to complete, spam check). */
  const startedAt = useRef<number | null>(null);
  const toggleInterest = (option: string) => {
    setInterestError(false);
    setInterests((current) =>
      current.includes(option)
        ? current.filter((item) => item !== option)
        : // Keep the published order, however they were picked.
          interestOptions.filter((item) => item === option || current.includes(item)),
    );
  };
  /** The option a visitor arrived for (e.g. "Partner with RAS"), shown above the form. */
  const [prefilled, setPrefilled] = useState<string | null>(null);

  // "#partner" or "#interest-<division>" (from anywhere on the site, or the
  // "How can we help" cards below) ticks that option and brings up the form.
  useEffect(() => {
    const apply = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      const option =
        hash === "partner"
          ? "Becoming a Service Partner"
          : hash.startsWith("interest-")
            ? divisions.find((division) => division.slug === hash.slice(9))?.title
            : undefined;
      if (!option) return;
      setSent(false);
      setInterestError(false);
      setPrefilled(option);
      setInterests((current) =>
        current.includes(option)
          ? current
          : interestOptions.filter((item) => item === option || current.includes(item)),
      );
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}#enquiry`,
      );
      window.requestAnimationFrame(() =>
        document.getElementById("enquiry")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  /** The form's typed values, by name. */
  const readValues = () => {
    const form = formRef.current;
    const values: Record<string, string> = {};
    if (!form) return values;
    for (const name of DRAFT_FIELDS) {
      const field = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
      values[name] = field?.value ?? "";
    }
    return values;
  };

  const persistDraft = () => {
    if (!formRef.current) return;
    saveDraft(DRAFT_KEY, {
      values: readValues(),
      choices: { interests, timeline: timeline ? [timeline] : [] },
      ...(startedAt.current ? { startedAt: startedAt.current } : {}),
    });
  };

  // Bring back what was typed before a refresh or an accidental tab change.
  useEffect(() => {
    if (sent) return;
    const draft = loadDraft(DRAFT_KEY);
    const form = formRef.current;
    if (!draft || !form) return;
    for (const name of DRAFT_FIELDS) {
      const field = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
      const value = draft.values[name];
      if (field && value && !field.value) field.value = value;
    }
    setMessageLength(draft.values["message"]?.length ?? 0);
    const saved = draft.choices["interests"] ?? [];
    if (saved.length)
      setInterests((current) =>
        interestOptions.filter((item) => saved.includes(item) || current.includes(item)),
      );
    if (draft.choices["timeline"]?.[0]) setTimeline(draft.choices["timeline"][0]);
    startedAt.current = draft.startedAt ?? draft.savedAt;
    setDraftRestored(true);
  }, [sent]);

  // Choices are React state, so save the draft when they change too.
  useEffect(() => {
    if (startedAt.current !== null) persistDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- persistDraft reads these
  }, [interests, timeline]);

  const startOver = () => {
    clearDraft(DRAFT_KEY);
    formRef.current?.reset();
    setInterests([]);
    setTimeline("");
    setErrors({});
    setEmailSuggestion(null);
    setMessageLength(0);
    setProblemCount(0);
    setInterestError(false);
    setTimelineError(false);
    setDraftRestored(false);
    setPrefilled(null);
    startedAt.current = null;
  };

  const onFieldInput = (event: FormEvent<HTMLFormElement>) => {
    if (startedAt.current === null) {
      startedAt.current = Date.now();
      trackEvent("form_start", "contact");
    }
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    // Clear a field's error as soon as its value is fixed.
    if (errors[target.name] && !fieldError(target.name, target.value)) {
      setErrors(({ [target.name]: _fixed, ...rest }) => rest);
    }
    if (target.name === "email") setEmailSuggestion(null);
    if (target.name === "message") setMessageLength(target.value.length);
    persistDraft();
  };

  const onFieldBlur = (event: FormEvent<HTMLFormElement>) => {
    const target = event.target as HTMLInputElement;
    if (!(CHECKED_FIELDS as readonly string[]).includes(target.name)) return;
    // Don't scold someone for tabbing through: check only what was typed in.
    if (!target.value.trim() && !errors[target.name]) return;
    setErrors((current) => {
      const message = fieldError(target.name, target.value);
      if (!message) {
        const { [target.name]: _ok, ...rest } = current;
        return rest;
      }
      return { ...current, [target.name]: message };
    });
    if (target.name === "email") setEmailSuggestion(suggestEmail(target.value));
  };

  const acceptEmailSuggestion = () => {
    const input = formRef.current?.elements.namedItem("email") as HTMLInputElement | null;
    if (!input || !emailSuggestion) return;
    input.value = emailSuggestion;
    setEmailSuggestion(null);
    setErrors(({ email: _fixed, ...rest }) => rest);
    persistDraft();
    input.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();

    // Check everything at once, then take the visitor to the first problem.
    const found: Record<string, string> = {};
    for (const name of CHECKED_FIELDS) {
      const message = fieldError(name, value(name));
      if (message) found[name] = message;
    }
    const missingInterest = interests.length === 0;
    const missingTimeline = !timeline;
    setErrors(found);
    setInterestError(missingInterest);
    setTimelineError(missingTimeline);
    const problems =
      Object.keys(found).length + (missingInterest ? 1 : 0) + (missingTimeline ? 1 : 0);
    setProblemCount(problems);
    if (problems) {
      // The first problem in page order: typed fields, then the two choices, then details.
      const order: { problem: boolean; field: HTMLElement | null; box?: Element | null }[] = [
        ...CHECKED_FIELDS.filter((name) => name !== "message").map((name) => ({
          problem: Boolean(found[name]),
          field: form.elements.namedItem(name) as HTMLElement | null,
        })),
        {
          problem: missingInterest,
          field: form.querySelector<HTMLElement>("#interest-group input"),
          box: form.querySelector("#interest-group"),
        },
        {
          problem: missingTimeline,
          field: form.querySelector<HTMLElement>("#timeline-group input"),
          box: form.querySelector("#timeline-group"),
        },
        {
          problem: Boolean(found["message"]),
          field: form.elements.namedItem("message") as HTMLElement | null,
        },
      ];
      const first = order.find((item) => item.problem);
      first?.field?.focus({ preventScroll: true });
      (first?.box ?? first?.field)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const interest = interests.join(", ");
    const fields = {
      firstName: value("firstName"),
      lastName: value("lastName"),
      email: value("email"),
      phone: value("phone"),
      business: value("business"),
      location: value("location"),
      interest,
      timeline,
      message: value("message"),
    };
    // Unknown (never typed, e.g. everything autofilled) is sent as unknown, not as "instant".
    const seconds = startedAt.current
      ? Math.round((Date.now() - startedAt.current) / 1000)
      : undefined;
    setSending(true);
    try {
      // Saved to /admin › Form submissions, with a reference number for the visitor.
      const result = await submitContactForm({
        data: {
          ...fields,
          page: window.location.pathname,
          website: value("website"),
          context: { ...visitContext(), ...(seconds === undefined ? {} : { seconds }) },
        },
      });
      setSentSummary({
        firstName: fields.firstName,
        interest,
        business: fields.business,
        reference: result.reference,
        emergency: timeline === TIMELINES[0],
      });
      setSent("saved");
      setTimeline("");
      setInterests([]);
      setPrefilled(null);
      setDraftRestored(false);
      setProblemCount(0);
      clearDraft(DRAFT_KEY);
      startedAt.current = null;
      // Email the RAS team through Netlify Forms; the dashboard already has it.
      if (result.notify)
        void notifyByEmail("website-request", {
          ...fields,
          reference: result.reference,
          tags: result.tags?.join(", ") ?? "",
          page: window.location.pathname,
          source: visitContext().source ?? "",
          dashboard: `${window.location.origin}/admin/requests`,
        });
    } catch {
      // If the server can't be reached, fall back to the visitor's email app.
      // The draft is kept, so nothing is lost if they don't press send there.
      const subject = `Website enquiry — ${value("business")} (${interest})`;
      const body = [
        `${labels.firstName}: ${value("firstName")}`,
        `${labels.lastName}: ${value("lastName")}`,
        `${labels.business}: ${value("business")}`,
        `${labels.email}: ${value("email")}`,
        `${labels.phone}: ${value("phone")}`,
        `Project location: ${fields.location || "—"}`,
        `${labels.interest} ${interest}`,
        `Timeline: ${timeline || "—"}`,
        "",
        `${labels.message}:`,
        value("message") || "—",
      ].join("\n");
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setSentSummary({
        firstName: fields.firstName,
        interest,
        business: fields.business,
        emergency: timeline === TIMELINES[0],
      });
      setSent("mailto");
    } finally {
      setSending(false);
    }
  };

  const liveProblems =
    Object.keys(errors).length + (interestError ? 1 : 0) + (timelineError ? 1 : 0);

  return (
    <div className="compact-sections">
      {/* Slim hero: just the two lines people call. The form sits right below. */}
      <section className="surface-dark relative isolate overflow-hidden bg-navy-deep">
        <SiteImg
          src={contact.images.hero}
          srcSet={srcSetFor(contact.images.hero)}
          sizes="(min-width: 1024px) 60vw, 100vw"
          alt={altFor(contact.images.hero)}
          fetchPriority="high"
          className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover opacity-30 lg:w-[60%] lg:opacity-55"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--navy-deep)_0%,var(--navy-deep)_40%,color-mix(in_oklab,var(--navy-deep)_72%,transparent)_70%,color-mix(in_oklab,var(--navy-deep)_45%,transparent)_100%)] lg:bg-[linear-gradient(90deg,var(--navy-deep)_0%,var(--navy-deep)_42%,color-mix(in_oklab,var(--navy-deep)_80%,transparent)_70%,color-mix(in_oklab,var(--navy-deep)_55%,transparent)_100%)]"
          aria-hidden="true"
        />
        <div className="site-container grid gap-6 py-7 sm:py-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-center lg:gap-14 lg:py-11">
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-700">
            <HeroBreadcrumbs crumbs={[{ label: "Contact" }]} />
            <h1 className="display-title mt-3 text-[2.7rem] text-on-dark sm:text-[3.65rem] lg:text-[4.3rem]">
              Let’s build what’s next.
            </h1>
            <p className="mt-3 max-w-xl text-[1rem] leading-relaxed text-on-dark sm:text-[1.08rem]">
              Whether it’s a planned project, an ongoing program, or an emergency right now, our
              team is ready to help—nationwide, 24/7/365.
            </p>
          </div>

          <ul
            aria-label="Call RAS"
            className="grid grid-cols-2 gap-2.5 animate-in fade-in slide-in-from-bottom-3 delay-150 duration-700 fill-mode-both lg:grid-cols-1"
          >
            {[
              {
                label: "24/7 Emergency",
                value: EMERGENCY_PHONE,
                href: EMERGENCY_TEL,
                icon: Siren,
                emergency: true,
              },
              { label: "Office", value: OFFICE_PHONE, href: OFFICE_TEL, icon: Phone },
            ].map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  className={cn(
                    "group flex min-h-14 items-center gap-3 rounded-md px-3.5 py-2.5 transition-colors sm:min-h-16 sm:gap-4 sm:px-4",
                    item.emergency
                      ? "bg-safety-red shadow-[0_14px_30px_-16px_rgb(200_16_46/0.9)] hover:bg-safety-red-hover"
                      : "border border-on-dark/15 bg-navy/70 backdrop-blur-sm hover:bg-navy",
                  )}
                >
                  <span
                    className={cn(
                      "hidden size-10 shrink-0 place-items-center rounded-full sm:grid",
                      item.emergency ? "bg-white/15 text-white" : "bg-on-dark/10 text-mist",
                    )}
                  >
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block font-display text-[0.82rem] font-semibold uppercase tracking-[0.14em] sm:text-[0.86rem] sm:tracking-[0.2em]",
                        item.emergency ? "text-white/85" : "text-mist",
                      )}
                    >
                      {item.label}
                    </span>
                    <span className="mt-0.5 block whitespace-nowrap font-display text-[1.02rem] font-bold tracking-[0.02em] text-white sm:text-[1.2rem]">
                      {item.value}
                    </span>
                  </span>
                  <Phone
                    className="hidden size-4 shrink-0 text-white/70 sm:block"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Enquiry: the form, with every other way to reach us beside it */}
      <Anchor id="enquiry" label="Send a message" className="bg-tint">
        <div className="site-container grid grid-cols-[minmax(0,1fr)] gap-6 py-9 sm:py-11 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-8 lg:py-14 xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="min-w-0 rounded-xl border border-border bg-white p-5 shadow-[0_24px_60px_-40px_rgb(15_24_48/0.45)] sm:p-8 lg:p-10">
            {sent ? (
              <SubmittedMessage
                state={sent}
                summary={sentSummary}
                onReset={() => {
                  setSent(false);
                  setSentSummary(null);
                }}
              />
            ) : (
              <>
                <p className="eyebrow flex items-center gap-3">
                  <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
                  Start a conversation
                </p>
                <h2 className="display-title mt-2 text-[2.25rem] text-brand-ink sm:text-[3.1rem]">
                  Send us a message.
                </h2>
                <p className="mt-2 text-[1.06rem] text-muted-foreground">
                  Takes about a minute. We reply within one business day.
                </p>
                {prefilled ? (
                  <p
                    role="status"
                    className="mt-5 flex items-start gap-3 rounded-lg border border-brand/25 bg-tint px-4 py-3 text-[1.04rem] text-brand-ink"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="font-semibold">{prefilled}</span> is selected below—add your
                      details and we’ll route your message to the right team.
                    </span>
                  </p>
                ) : null}
                {draftRestored ? (
                  <p
                    role="status"
                    className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-tint/70 px-4 py-2.5 text-[1rem] text-brand-ink"
                  >
                    <span className="min-w-0 flex-1">
                      We kept what you entered earlier, so you can pick up where you left off.
                    </span>
                    <button
                      type="button"
                      onClick={startOver}
                      className="font-semibold text-brand underline-offset-4 hover:underline"
                    >
                      Start over
                    </button>
                  </p>
                ) : null}

                <form
                  ref={formRef}
                  onSubmit={handleSubmit}
                  onInput={onFieldInput}
                  onBlur={onFieldBlur}
                  noValidate
                  name="website-request"
                  aria-label="Send us a message"
                  className="relative mt-7 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5"
                >
                  <Field
                    name="firstName"
                    label={labels.firstName}
                    autoComplete="given-name"
                    autoCapitalize="words"
                    required
                    error={errors["firstName"]}
                  />
                  <Field
                    name="lastName"
                    label={labels.lastName}
                    autoComplete="family-name"
                    autoCapitalize="words"
                    required
                    error={errors["lastName"]}
                  />
                  <Field
                    name="email"
                    label="Work email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="name@company.com"
                    required
                    error={errors["email"]}
                    hint={
                      emailSuggestion ? (
                        <span className="flex flex-wrap items-center gap-x-2 text-[0.95rem] text-brand-ink">
                          Did you mean{" "}
                          <button
                            type="button"
                            onClick={acceptEmailSuggestion}
                            className="font-semibold text-brand underline underline-offset-4"
                          >
                            {emailSuggestion}
                          </button>
                          ?
                        </span>
                      ) : null
                    }
                    className="col-span-2 sm:col-span-1"
                  />
                  <Field
                    name="phone"
                    label={labels.phone}
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="(555) 555-5555"
                    required
                    format="phone"
                    error={errors["phone"]}
                    className="col-span-2 sm:col-span-1"
                  />
                  <Field
                    name="business"
                    label="Company / organization"
                    autoComplete="organization"
                    autoCapitalize="words"
                    required
                    error={errors["business"]}
                    className="col-span-2 sm:col-span-1"
                  />
                  <Field
                    name="location"
                    label="Project location"
                    autoComplete="address-level2"
                    autoCapitalize="words"
                    placeholder="City, State"
                    required
                    error={errors["location"]}
                    className="col-span-2 sm:col-span-1"
                  />

                  <fieldset
                    id="interest-group"
                    className="col-span-2 min-w-0 scroll-mt-40"
                    aria-describedby={
                      interestError ? "interest-hint interest-error" : "interest-hint"
                    }
                    aria-invalid={interestError || undefined}
                  >
                    <legend className="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <FieldLabel label="Interested in" required />
                      <span id="interest-hint" className="text-sm text-muted-foreground">
                        Select all that apply
                      </span>
                    </legend>
                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                      {interestOptions.map((option, index) => {
                        const selected = interests.includes(option);
                        const icon = divisions[index]?.icon;
                        return (
                          <label
                            key={option}
                            className={cn(
                              "group flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-[border-color,background-color,box-shadow] duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                              selected
                                ? "border-brand bg-brand/[0.06] shadow-[inset_0_0_0_1px_var(--color-brand)]"
                                : "border-input bg-white hover:border-brand/45 hover:bg-tint/60",
                            )}
                          >
                            <input
                              type="checkbox"
                              name="interest"
                              value={option}
                              checked={selected}
                              onChange={() => toggleInterest(option)}
                              className="peer sr-only"
                            />
                            {icon ? (
                              <img
                                src={icon.dark}
                                alt=""
                                width={20}
                                height={20}
                                className="size-5 shrink-0 max-[419px]:hidden"
                              />
                            ) : option === "Other" ? (
                              <MessageSquareText
                                className="size-5 shrink-0 text-brand max-[419px]:hidden"
                                aria-hidden="true"
                              />
                            ) : (
                              <Handshake
                                className="size-5 shrink-0 text-brand max-[419px]:hidden"
                                aria-hidden="true"
                              />
                            )}
                            <span className="min-w-0 flex-1 break-normal text-[1rem] font-medium leading-snug text-foreground">
                              {option === "Becoming a Service Partner"
                                ? "Service partnership"
                                : option}
                            </span>
                            <span
                              className={cn(
                                "grid size-[1.15rem] shrink-0 place-items-center rounded-[4px] border-2 transition-colors",
                                selected
                                  ? "border-brand bg-brand text-white"
                                  : "border-input bg-white",
                              )}
                              aria-hidden="true"
                            >
                              {selected ? <Check className="size-3" strokeWidth={3.5} /> : null}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {interestError ? (
                      <p
                        id="interest-error"
                        className="mt-2 flex items-center gap-1.5 text-sm font-medium text-safety-red"
                      >
                        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                        Choose at least one so we can route your message.
                      </p>
                    ) : null}
                  </fieldset>

                  <fieldset
                    id="timeline-group"
                    className="col-span-2 min-w-0 scroll-mt-40"
                    aria-describedby={timelineError ? "timeline-error" : undefined}
                    aria-invalid={timelineError || undefined}
                  >
                    <legend className="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <FieldLabel label="Timeline" required />
                      <span className="text-sm text-muted-foreground">When do you need us?</span>
                    </legend>
                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                      {TIMELINES.map((option) => {
                        const selected = timeline === option;
                        const urgent = option === TIMELINES[0];
                        return (
                          <label
                            key={option}
                            className={cn(
                              "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-center text-[1rem] font-medium leading-tight transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                              selected
                                ? urgent
                                  ? "border-safety-red bg-safety-red text-white"
                                  : "border-brand bg-brand text-white"
                                : "border-input bg-white text-foreground hover:border-brand/45 hover:bg-tint/60",
                            )}
                          >
                            <input
                              type="radio"
                              name="timeline"
                              value={option}
                              checked={selected}
                              onChange={() => {
                                setTimeline(option);
                                setTimelineError(false);
                              }}
                              className="sr-only"
                            />
                            {option}
                          </label>
                        );
                      })}
                    </div>
                    {timelineError ? (
                      <p
                        id="timeline-error"
                        className="mt-2 flex items-center gap-1.5 text-sm font-medium text-safety-red"
                      >
                        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                        Choose a timeline so we can prioritize your request.
                      </p>
                    ) : null}
                    {timeline === TIMELINES[0] ? (
                      <p
                        role="alert"
                        className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-safety-red/30 bg-safety-red/[0.06] px-4 py-3 text-[1.04rem] text-brand-ink"
                      >
                        <Siren className="size-5 shrink-0 text-safety-red" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          For the fastest response, call our 24/7 line now.
                        </span>
                        <a
                          href={EMERGENCY_TEL}
                          className="inline-flex min-h-10 items-center gap-2 rounded-md bg-safety-red px-4 font-display text-sm font-semibold tracking-[0.04em] text-white hover:bg-safety-red-hover"
                        >
                          <Phone className="size-4" aria-hidden="true" /> {EMERGENCY_PHONE}
                        </a>
                      </p>
                    ) : null}
                  </fieldset>

                  <label className="col-span-2 grid gap-2">
                    <span className="flex items-baseline gap-3">
                      <FieldLabel label="Project details" required />
                      {messageLength > 0 && messageLength < MESSAGE_MIN ? (
                        <span className="text-[0.88rem] tabular-nums text-muted-foreground">
                          {MESSAGE_MIN - messageLength} more characters
                        </span>
                      ) : null}
                      {messageLength > MESSAGE_MAX * 0.8 ? (
                        <span
                          className={cn(
                            "ml-auto text-[0.88rem] tabular-nums",
                            messageLength >= MESSAGE_MAX
                              ? "font-semibold text-safety-red"
                              : "text-muted-foreground",
                          )}
                          aria-live="polite"
                        >
                          {messageLength.toLocaleString()} / {MESSAGE_MAX.toLocaleString()}
                        </span>
                      ) : null}
                    </span>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      maxLength={MESSAGE_MAX}
                      required
                      aria-required
                      aria-invalid={errors["message"] ? true : undefined}
                      aria-describedby={errors["message"] ? "contact-message-error" : undefined}
                      className="form-field min-h-28 resize-y"
                      placeholder="The facility, the scope of work, dates and anything else we should know."
                    />
                    {errors["message"] ? (
                      <span
                        id="contact-message-error"
                        className="flex items-center gap-1.5 text-sm font-medium text-safety-red"
                      >
                        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                        {errors["message"]}
                      </span>
                    ) : null}
                  </label>

                  {/* Honeypot: hidden from people, filled in by spam bots. */}
                  <div
                    aria-hidden="true"
                    className="absolute -left-[9999px] size-px overflow-hidden"
                  >
                    <label>
                      Website
                      <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                    </label>
                  </div>

                  {problemCount && liveProblems ? (
                    <p
                      role="alert"
                      className="col-span-2 flex items-start gap-2.5 rounded-lg border border-safety-red/30 bg-safety-red/[0.05] px-4 py-3 text-[1rem] text-brand-ink"
                    >
                      <AlertCircle
                        className="mt-0.5 size-4.5 shrink-0 text-safety-red"
                        aria-hidden="true"
                      />
                      {liveProblems === 1
                        ? "One thing needs a look before we can send this—it’s marked above."
                        : `${liveProblems} things need a look before we can send this—they’re marked above.`}
                    </p>
                  ) : null}

                  <div className="col-span-2 flex flex-col-reverse gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[0.92rem] leading-snug text-muted-foreground">
                      All fields are required—they help us understand your request and route it to
                      the right team.
                    </p>
                    <button
                      type="submit"
                      disabled={sending}
                      className="group inline-flex min-h-13 w-full items-center justify-center gap-3 rounded-md bg-brand px-8 py-3.5 font-display text-[1.04rem] font-semibold uppercase tracking-[0.12em] text-white shadow-[0_14px_30px_-14px_rgb(51_74_118/0.95)] transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-70 sm:w-auto"
                    >
                      {sending ? (
                        <>
                          <span
                            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                            aria-hidden="true"
                          />
                          Sending…
                        </>
                      ) : (
                        <>
                          Send message
                          <Send
                            className="size-4 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>
                  </div>
                  <PrivacyNotice className="col-span-2 -mt-1" />
                </form>
              </>
            )}
          </div>

          {/* Every other way to reach us */}
          <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h,7.5rem)+1.5rem)]">
            <div className="overflow-hidden rounded-xl border border-border bg-white">
              <p className="border-b border-border px-5 py-3.5 font-display text-[0.88rem] font-semibold uppercase tracking-[0.18em] text-brand-ink">
                Prefer another way?
              </p>
              <ul className="divide-y divide-border">
                {[
                  {
                    icon: ClipboardCheck,
                    title: "Request service online",
                    text: "Submit and track a work request",
                    href: SERVICE_REQUEST_URL,
                    external: true,
                  },
                  {
                    icon: Handshake,
                    title: "Partner with RAS",
                    text: "Partnerships & subcontracting",
                    href: "#partner",
                  },
                  {
                    icon: Landmark,
                    title: "Government contracting",
                    text: "Direct point of contact (POC)",
                    href: `mailto:${poc.email}`,
                  },
                  {
                    icon: Mail,
                    title: "Email our service team",
                    text: <Email address={CONTACT_EMAIL} />,
                    href: `mailto:${CONTACT_EMAIL}`,
                  },
                  {
                    icon: BriefcaseBusiness,
                    title: "Join our team",
                    text: "Explore current openings",
                    href: "/careers",
                  },
                ].map((item) => (
                  <li key={item.title}>
                    <a
                      href={item.href}
                      {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="group flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-tint"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-tint text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                        <item.icon className="size-[1.15rem]" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[1rem] font-semibold uppercase leading-tight tracking-[0.03em] text-brand-ink">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[0.92rem] text-muted-foreground">
                          {item.text}
                        </span>
                      </span>
                      {item.external ? (
                        <ArrowUpRight
                          className="size-4 shrink-0 text-brand/45 group-hover:text-brand"
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowRight
                          className="size-4 shrink-0 text-brand/45 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                          aria-hidden="true"
                        />
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-white p-5">
              <p className="font-display text-[0.88rem] font-semibold uppercase tracking-[0.18em] text-brand-ink">
                What happens next
              </p>
              <ol className="mt-3.5 space-y-3">
                {[
                  ["We receive your request", "It goes straight to our service team."],
                  ["The right division responds", "Within one business day."],
                  ["We scope the solution", "Planned project, program or emergency."],
                ].map(([title, text], index) => (
                  <li key={title} className="flex gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand font-display text-[0.88rem] font-bold text-white">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-[1.06rem] font-semibold uppercase leading-tight text-brand-ink">
                        {title}
                      </span>
                      <span className="block text-[0.92rem] text-muted-foreground">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </Anchor>

      <TrustBadges />

      {/* Government contracting */}
      <FederalCredentials
        placement="summary_contact"
        id="government"
        eyebrow="Government contracting"
        title="Contract-ready."
        lead={`Contracting officers and prime contractors: reach our direct point of contact (POC) at ${companyInfo.pointOfContact.email} or ${companyInfo.pointOfContact.phone}.`}
      />

      {/* Offices & coverage */}
      <Anchor id="offices" label="Offices" className="bg-background">
        <div className="site-container py-11 sm:py-12 lg:py-16">
          <HeaderRow
            eyebrow="Our offices"
            title="Coast to coast. One number."
            description={
              <ContactText
                text={fill(
                  `Our corporate headquarters is in {{hq_city}}, with {{office_summary}}. Crews deploy nationwide—and OCONUS. Every location is reached at ${OFFICE_PHONE}.`,
                )}
              />
            }
          />

          <Reveal className="mt-7 lg:mt-8">
            <CoveragePanel layout="side" />
          </Reveal>

          <Reveal delay={80} className="mt-4">
            <LocationDirectory />
          </Reveal>

          <LicenseLine />
        </div>
      </Anchor>

      <FaqBand
        faqs={contactFaqs}
        title="Before you reach out."
        lead="How to get the fastest answer from the right team."
      />

      {/* Careers */}
      <Anchor id="careers" label="Careers" className="border-t border-border bg-card">
        <div className="site-container py-9 sm:py-11 lg:py-14">
          <Reveal className="surface-dark relative isolate overflow-hidden rounded-xl bg-navy-deep">
            <SiteImg
              src={contact.images.careers}
              srcSet={srcSetFor(contact.images.careers)}
              sizes="100vw"
              alt="RAS crew members in RAS safety vests reviewing equipment on site at sunrise"
              loading="lazy"
              className="absolute inset-0 -z-20 size-full object-cover object-[70%_center]"
            />
            <div
              className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--navy-deep)_0%,color-mix(in_oklab,var(--navy-deep)_92%,transparent)_40%,color-mix(in_oklab,var(--navy-deep)_35%,transparent)_75%,transparent_100%)] max-md:bg-[linear-gradient(180deg,transparent_0%,transparent_18%,color-mix(in_oklab,var(--navy-deep)_88%,transparent)_45%,var(--navy-deep)_60%)]"
              aria-hidden="true"
            />
            <div className="grid gap-6 p-6 pt-36 sm:p-9 sm:pt-44 md:min-h-[21rem] md:max-w-[38rem] md:content-center md:pt-9 lg:p-12">
              <div>
                <p className="eyebrow flex items-center gap-3">
                  <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
                  Careers
                </p>
                <h2 className="display-title mt-2.5 text-[2.6rem] text-on-dark sm:text-[3.4rem]">
                  A team that shows up.
                </h2>
                <p className="mt-3 max-w-md text-[1.02rem] leading-relaxed text-on-dark">
                  Join the people behind every project. Explore current openings and build what’s
                  next with RAS.
                </p>
              </div>
              <ul className="flex flex-wrap gap-2" aria-label="Working at RAS">
                {["Safety-first crews", "Nationwide & OCONUS work", "17+ years of performance"].map(
                  (item) => (
                    <li
                      key={item}
                      className="inline-flex items-center gap-2 rounded-full border border-on-dark/20 bg-on-dark/[0.07] px-3.5 py-1.5 font-display text-[0.88rem] font-semibold uppercase tracking-[0.1em] text-on-dark backdrop-blur-sm"
                    >
                      <Check className="size-3.5 text-mist" strokeWidth={3} aria-hidden="true" />
                      {item}
                    </li>
                  ),
                )}
              </ul>
              <div className="hero-cta flex flex-col gap-3 sm:flex-row">
                <ButtonLink to="/careers">View openings</ButtonLink>
                <ButtonLink href={INDEED_URL} variant="outline" icon="external">
                  RAS on Indeed
                </ButtonLink>
              </div>
            </div>
          </Reveal>
        </div>
      </Anchor>
    </div>
  );
}

/** The confirmation that replaces the form once it's sent. */
function SubmittedMessage({
  state,
  summary,
  onReset,
}: {
  state: "saved" | "mailto";
  summary: SentSummary | null;
  onReset: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    heading.current?.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-in fade-in zoom-in-[0.98] duration-500"
    >
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand text-white shadow-[0_14px_30px_-14px_rgb(51_74_118/0.9)]">
          <Check className="size-7" strokeWidth={3} aria-hidden="true" />
        </span>
        <img
          src="/brand/ras-logo.svg"
          alt="Right Angle Solutions"
          width={176}
          height={87}
          className="h-10 w-auto"
        />
      </div>
      <p className="eyebrow mt-6 tracking-[0.22em]">
        {state === "saved" ? "Message received" : "Almost there"}
      </p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="display-title mt-2 text-[2.25rem] text-brand-ink outline-none sm:text-[2.95rem]"
      >
        {state === "saved"
          ? `Thank you${summary?.firstName ? `, ${summary.firstName}` : ""}.`
          : "Your message is ready to send."}
      </h2>
      {state === "saved" && summary?.emergency ? (
        <p className="mt-4 flex max-w-2xl items-start gap-3 rounded-lg border border-safety-red/30 bg-safety-red/[0.06] px-4 py-3 text-[1rem] leading-relaxed text-brand-ink">
          <Siren className="mt-0.5 size-5 shrink-0 text-safety-red" aria-hidden="true" />
          <span>
            This is marked as an emergency. If you haven’t already, call our 24/7 line now at{" "}
            <a
              href={EMERGENCY_TEL}
              className="whitespace-nowrap font-semibold text-safety-red hover:underline"
            >
              {EMERGENCY_PHONE}
            </a>{" "}
            so a supervisor can respond right away.
          </span>
        </p>
      ) : null}
      {state === "saved" ? (
        <p className="mt-4 max-w-2xl text-[1.08rem] leading-relaxed text-foreground">
          We’ve received your message and will contact you within{" "}
          <strong className="font-semibold text-brand-ink">1 business day</strong>. For emergency
          situations, please call our 24/7 line at{" "}
          <a
            href={EMERGENCY_TEL}
            className="whitespace-nowrap font-semibold text-safety-red hover:underline"
          >
            {EMERGENCY_PHONE}
          </a>
          .
        </p>
      ) : (
        <p className="mt-4 max-w-2xl text-[1.08rem] leading-relaxed text-foreground">
          We opened your email app with your details filled in—just press send. If nothing opened,
          email{" "}
          <a className="font-semibold text-brand hover:underline" href={`mailto:${CONTACT_EMAIL}`}>
            <Email address={CONTACT_EMAIL} />
          </a>
          . For emergency situations, please call our 24/7 line at{" "}
          <a
            href={EMERGENCY_TEL}
            className="whitespace-nowrap font-semibold text-safety-red hover:underline"
          >
            {EMERGENCY_PHONE}
          </a>
          .
        </p>
      )}
      {summary ? (
        <dl
          className={cn(
            "mt-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2",
            summary.reference && "sm:grid-cols-3",
          )}
        >
          {summary.reference ? (
            <div className="bg-tint px-4 py-3">
              <dt className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Your reference
              </dt>
              <dd className="mt-0.5 font-display text-[1.15rem] font-bold tracking-[0.06em] text-brand-ink">
                {summary.reference}
              </dd>
            </div>
          ) : null}
          <div className="bg-tint px-4 py-3">
            <dt className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Organization
            </dt>
            <dd className="mt-0.5 font-medium text-brand-ink">{summary.business}</dd>
          </div>
          <div className="bg-tint px-4 py-3">
            <dt className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Interested in
            </dt>
            <dd className="mt-0.5 font-medium text-brand-ink">{summary.interest}</dd>
          </div>
        </dl>
      ) : null}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <a
          href={EMERGENCY_TEL}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-safety-red px-6 font-display text-sm font-semibold uppercase tracking-[0.1em] text-white hover:bg-safety-red-hover"
        >
          <Phone className="size-4" aria-hidden="true" /> 24/7 line: {EMERGENCY_PHONE}
        </a>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-brand/30 px-6 font-display text-sm font-semibold uppercase tracking-[0.1em] text-brand hover:bg-brand/5"
        >
          Send another message
        </button>
      </div>
      <p className="mt-6 border-t border-border pt-4 text-[0.95rem] text-muted-foreground">
        — The Right Angle Solutions team
      </p>
    </div>
  );
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <span className="font-display text-[0.92rem] font-semibold uppercase tracking-[0.12em] text-brand-ink">
      {label}
      {required ? (
        <span className="ml-1 text-brand" aria-hidden="true">
          *
        </span>
      ) : null}
    </span>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
  optional,
  autoComplete,
  autoCapitalize,
  spellCheck,
  inputMode,
  placeholder,
  format,
  error,
  hint,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  optional?: boolean;
  autoComplete?: string;
  autoCapitalize?: "none" | "words";
  spellCheck?: boolean;
  inputMode?: "text" | "email" | "tel";
  placeholder?: string;
  format?: "phone";
  /** A plain-language problem with the value, shown under the field. */
  error?: string | undefined;
  /** Helpful, non-blocking note under the field (e.g. an email suggestion). */
  hint?: ReactNode;
  className?: string;
}) {
  const id = `contact-${name}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : "", hint ? hintId : ""].filter(Boolean).join(" ");
  return (
    <div className={cn("grid min-w-0 content-start gap-2", className)}>
      <label htmlFor={id} className="flex items-baseline gap-3">
        <FieldLabel label={label} required={required ?? false} />
        {optional ? <span className="text-sm text-muted-foreground">Optional</span> : null}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        spellCheck={spellCheck}
        inputMode={inputMode}
        enterKeyHint="next"
        placeholder={placeholder}
        maxLength={200}
        onInput={
          format === "phone"
            ? (event) => {
                const input = event.currentTarget;
                input.value = formatPhone(input.value);
              }
            : undefined
        }
        className="form-field h-12"
      />
      {error ? (
        <p
          id={errorId}
          className="flex items-start gap-1.5 text-[0.92rem] font-medium leading-snug text-safety-red"
        >
          <AlertCircle className="mt-px size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
      {hint ? (
        <div id={hintId} aria-live="polite">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

/** The California license number (required in advertising) and where else RAS is licensed. */
function LicenseLine() {
  const { items, phrases } = useCredentials();
  const cslb = ofCategory(items, "contractor_license").find((item) =>
    /cslb/i.test(`${item.issuer} ${item.slug}`),
  );
  const states = phrases["license_states"];
  if (!cslb && !states) return null;
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.92rem] text-muted-foreground">
      <ClipboardCheck className="size-4 text-brand" aria-hidden="true" />
      {cslb && shownNumber(cslb) ? (
        <>California contractor license CSLB #{shownNumber(cslb)}.</>
      ) : null}
      {states ? <> Contractor licenses or registrations in {states}.</> : null}
      <Link
        to="/why-choose-us"
        hash="credentials"
        className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
      >
        All licenses &amp; credentials <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </p>
  );
}
