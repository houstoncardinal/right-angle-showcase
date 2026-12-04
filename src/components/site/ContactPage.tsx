import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Handshake,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Send,
  Siren,
  UserRoundCheck,
  Earth,
  Landmark,
} from "lucide-react";

import { contact, contactForm, offices } from "@/data/content";
import {
  CAREERS_URL,
  CONTACT_EMAIL,
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  OFFICE_PHONE,
  OFFICE_TEL,
  SERVICE_REQUEST_URL,
  divisions,
} from "@/data/site";
import { cn } from "@/lib/utils";
import { companyInfo } from "@/data/company";
import { actionPromises } from "./DivisionPage";
import { Anchor, HeaderRow, SectionNav } from "./Enterprise";
import { BandIcon, LandingHero, PartnerBand, PillarBand, StatBand } from "./Landing";
import { ButtonLink, Reveal } from "./Shared";

const labels = contactForm.fields;
const interestOptions = [
  ...divisions.map((division) => division.title),
  "Becoming a Service Partner",
  "Other",
];

const STATE_NAMES: Record<string, string> = {
  AR: "Arkansas",
  CA: "California",
  FL: "Florida",
  GA: "Georgia",
  ID: "Idaho",
  KY: "Kentucky",
  LA: "Louisiana",
  MD: "Maryland",
  MT: "Montana",
  NE: "Nebraska",
  NM: "New Mexico",
  NV: "Nevada",
  OR: "Oregon",
  PA: "Pennsylvania",
  SC: "South Carolina",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VA: "Virginia",
  WA: "Washington",
};

export function ContactPage() {
  const poc = companyInfo.pointOfContact;
  const [sent, setSent] = useState(false);
  const [interest, setInterest] = useState("");
  const [officeIndex, setOfficeIndex] = useState(0);
  const [state, setState] = useState<string | null>(null);

  const regional = offices.slice(1);
  const allStates = useMemo(
    () => [...new Set(regional.flatMap((office) => office.states))].sort(),
    [regional],
  );
  const office = offices[officeIndex] ?? offices[0]!;

  const chooseState = (code: string) => {
    setState(code);
    const index = offices.findIndex((item, i) => i > 0 && item.states.includes(code));
    if (index > 0) setOfficeIndex(index);
  };
  const chooseOffice = (index: number) => {
    setOfficeIndex(index);
    if (state && !offices[index]?.states.includes(state)) setState(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const subject = `Website enquiry — ${value("business")} (${value("interest")})`;
    const body = [
      `${labels.firstName}: ${value("firstName")}`,
      `${labels.lastName}: ${value("lastName")}`,
      `${labels.business}: ${value("business")}`,
      `${labels.email}: ${value("email")}`,
      `${labels.phone}: ${value("phone")}`,
      `${labels.interest} ${value("interest")}`,
      "",
      `${labels.message}:`,
      value("message") || "—",
    ].join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <>
      <LandingHero
        crumbs={[{ label: "Contact" }]}
        kicker={["Contact", "24/7 · Nationwide"]}
        title="Let’s build what’s next."
        text="Whether it’s a planned project, an ongoing program, or an emergency right now, our team is ready to help—nationwide, 24/7/365."
        image={contact.images.hero}
        imageAlt="City skyline at golden hour"
        statement={["Call.", "Request.", "Message.", "We’ll be there."]}
        actions={
          <>
            <ButtonLink href="#enquiry">Send a message</ButtonLink>
            <ButtonLink href={SERVICE_REQUEST_URL} variant="outline" icon="external">
              Request Service
            </ButtonLink>
          </>
        }
      >
        <dl className="mt-10 grid max-w-xl gap-px overflow-hidden rounded-sm border border-on-dark/15 bg-on-dark/15 animate-in fade-in delay-700 duration-700 fill-mode-both sm:grid-cols-2">
          {[
            { label: "24/7 Emergency", value: EMERGENCY_PHONE, href: EMERGENCY_TEL },
            { label: "Office", value: OFFICE_PHONE, href: OFFICE_TEL },
          ].map((item) => (
            <div key={item.label} className="bg-navy-deep/70 backdrop-blur-md">
              <dt className="sr-only">{item.label}</dt>
              <dd>
                <a
                  href={item.href}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-on-dark/10"
                >
                  <span>
                    <span className="block font-display text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-mist">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block font-display text-lg font-bold tracking-[0.03em] text-on-dark">
                      {item.value}
                    </span>
                  </span>
                  <Phone className="size-4 text-mist" aria-hidden="true" />
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </LandingHero>

      <SectionNav
        items={[
          { id: "connect", label: "Ways to connect" },
          { id: "enquiry", label: "Send a message" },
          { id: "offices", label: "Regional offices" },
          { id: "careers", label: "Careers" },
        ]}
        cta={
          <a
            href={EMERGENCY_TEL}
            className="inline-flex items-center gap-2 rounded-sm bg-brand px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <Phone className="size-3.5" aria-hidden="true" /> 24/7: {EMERGENCY_PHONE}
          </a>
        }
      />

      {/* Ways to connect */}
      <PillarBand
        id="connect"
        eyebrow="Ways to connect"
        title="How can we help you?"
        lead="Choose the fastest path for what you need—our team routes every request to the right division."
        items={[
          {
            key: "emergency",
            title: "Emergency service",
            text: `Immediate response from our 24-hour team at ${EMERGENCY_PHONE}.`,
            icon: <BandIcon icon={Siren} className="size-14" />,
            href: EMERGENCY_TEL,
            cta: "Call now",
          },
          {
            key: "request",
            title: "Request service",
            text: "Submit a work request through our client hub and track it to completion.",
            icon: <BandIcon icon={ClipboardCheck} className="size-14" />,
            href: SERVICE_REQUEST_URL,
            cta: "Open request form",
          },
          {
            key: "partner",
            title: "Partner with RAS",
            text: "Explore a long-term partnership across our six divisions.",
            icon: <BandIcon icon={Handshake} className="size-14" />,
            href: "#enquiry",
            cta: "Start a conversation",
          },
          {
            key: "government",
            title: "Government contracting",
            text: `${poc.title}: ${poc.name} · ${poc.phone}`,
            icon: <BandIcon icon={Landmark} className="size-14" />,
            href: `mailto:${poc.email}`,
            cta: "Email our POC",
          },
          {
            key: "office",
            title: "Call the office",
            text: `Every RAS office is reached at ${OFFICE_PHONE}.`,
            icon: <BandIcon icon={Building2} className="size-14" />,
            href: OFFICE_TEL,
            cta: "Call now",
          },
          {
            key: "careers",
            title: "Join our team",
            text: "Build your career with a team that shows up—explore current openings.",
            icon: <BandIcon icon={BriefcaseBusiness} className="size-14" />,
            href: CAREERS_URL,
            cta: "View openings",
          },
        ]}
      />

      {/* Enquiry */}
      <Anchor id="enquiry" label="Send a message" className="border-y border-border bg-card">
        <div className="site-container grid grid-cols-[minmax(0,1fr)] gap-10 py-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
          <Reveal className="min-w-0">
            <p className="eyebrow flex items-center gap-3">
              <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
              Start a conversation
            </p>
            <h2 className="display-title mt-3 text-[2.3rem] text-brand-ink sm:text-5xl">
              Send us a message.
            </h2>
            {sent ? (
              <div className="mt-8 rounded-sm border border-brand/30 bg-brand/5 p-6" role="status">
                <p className="flex items-center gap-3 font-display text-xl font-semibold uppercase text-brand">
                  <CheckCircle2 className="size-6" aria-hidden="true" /> Your message is ready to
                  send
                </p>
                <p className="mt-3 text-muted-foreground">
                  We opened your email app with your details filled in—just press send. If nothing
                  opened, email{" "}
                  <a
                    className="font-semibold text-brand hover:underline"
                    href={`mailto:${CONTACT_EMAIL}`}
                  >
                    {CONTACT_EMAIL}
                  </a>{" "}
                  or call {OFFICE_PHONE}.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-5 font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand hover:underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2"
              >
                <Field
                  name="firstName"
                  label={labels.firstName}
                  autoComplete="given-name"
                  required
                />
                <Field
                  name="lastName"
                  label={labels.lastName}
                  autoComplete="family-name"
                  required
                />
                <Field
                  name="email"
                  label={labels.email}
                  type="email"
                  autoComplete="email"
                  required
                />
                <Field name="phone" label={labels.phone} type="tel" autoComplete="tel" required />
                <Field
                  name="business"
                  label={labels.business}
                  autoComplete="organization"
                  required
                  className="sm:col-span-2"
                />
                <fieldset className="min-w-0 sm:col-span-2">
                  <legend className="mb-3">
                    <FieldLabel label={labels.interest} required />
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {interestOptions.map((option, index) => {
                      const selected = interest === option;
                      const icon = divisions[index]?.icon;
                      return (
                        <label
                          key={option}
                          className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-sm border px-4 py-3 transition-colors",
                            selected
                              ? "border-brand bg-brand/8 ring-1 ring-brand"
                              : "border-input bg-background hover:border-brand/50",
                          )}
                        >
                          <input
                            type="radio"
                            name="interest"
                            value={option}
                            required
                            checked={selected}
                            onChange={() => setInterest(option)}
                            className="sr-only"
                          />
                          {icon ? (
                            <img
                              src={icon.dark}
                              alt=""
                              width={20}
                              height={20}
                              className="size-5 shrink-0"
                            />
                          ) : option === "Other" ? (
                            <MessageSquareText
                              className="size-5 shrink-0 text-brand"
                              aria-hidden="true"
                            />
                          ) : (
                            <Handshake className="size-5 shrink-0 text-brand" aria-hidden="true" />
                          )}
                          <span className="flex-1 text-[0.95rem] font-medium leading-snug text-foreground">
                            {option}
                          </span>
                          <span
                            className={cn(
                              "grid size-5 shrink-0 place-items-center rounded-full border",
                              selected
                                ? "border-brand bg-brand text-primary-foreground"
                                : "border-input",
                            )}
                            aria-hidden="true"
                          >
                            {selected ? <CheckCircle2 className="size-3.5" /> : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <label className="grid gap-2 sm:col-span-2">
                  <FieldLabel label={labels.message} />
                  <textarea
                    name="message"
                    rows={5}
                    className="form-field resize-y"
                    placeholder="Tell us about your facility, project, or timeline."
                  />
                </label>
                <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    <span className="text-brand">*</span> Required. Need help now? Call{" "}
                    <a href={EMERGENCY_TEL} className="font-semibold text-brand hover:underline">
                      {EMERGENCY_PHONE}
                    </a>
                    .
                  </p>
                  <button
                    type="submit"
                    className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-sm bg-brand px-8 font-display font-semibold uppercase tracking-[0.1em] text-primary-foreground transition-colors hover:bg-primary-hover"
                  >
                    Submit{" "}
                    <Send
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </form>
            )}
          </Reveal>

          <Reveal delay={120} className="flex min-w-0 flex-col gap-5">
            <div className="rounded-sm border border-border bg-background p-7">
              <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                What happens next
              </p>
              <ol className="mt-6">
                {[
                  {
                    icon: Send,
                    title: "We receive your request",
                    text: "Your message goes straight to our service team.",
                  },
                  {
                    icon: UserRoundCheck,
                    title: "The right division responds",
                    text: "A specialist reviews your needs and follows up.",
                  },
                  {
                    icon: ClipboardCheck,
                    title: "We scope the solution",
                    text: "Planned project, ongoing program, or emergency response.",
                  },
                ].map((step, index, all) => (
                  <li key={step.title} className="relative flex gap-5 pb-7 last:pb-0">
                    {index < all.length - 1 ? (
                      <span
                        className="absolute left-6 top-12 h-[calc(100%-3rem)] w-px bg-border"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="relative grid size-12 shrink-0 place-items-center rounded-full border border-brand/30 bg-card text-brand">
                      <step.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="pt-1">
                      <span className="block font-display text-lg font-semibold uppercase leading-tight text-brand-ink">
                        {step.title}
                      </span>
                      <span className="mt-1 block text-[0.95rem] text-muted-foreground">
                        {step.text}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
              <ContactTile icon={Phone} label="Office" value={OFFICE_PHONE} href={OFFICE_TEL} />
              <ContactTile
                icon={Mail}
                label="Email"
                value={CONTACT_EMAIL}
                href={`mailto:${CONTACT_EMAIL}`}
              />
            </div>
          </Reveal>
        </div>
      </Anchor>

      {/* Regional offices */}
      <Anchor id="offices" label="Regional offices" className="bg-background">
        <div className="site-container py-16 lg:py-24">
          <HeaderRow
            eyebrow="Regional presence"
            title="Coast to coast. One number."
            description={`Corporate headquarters in Anaheim, California, with regional offices licensed to serve ${allStates.length} states. Every office is reached at ${OFFICE_PHONE}.`}
          />

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Finder */}
            <Reveal className="flex min-w-0 flex-col gap-6 lg:col-span-5">
              <div className="rounded-sm border border-border bg-card p-6">
                <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-brand-ink">
                  Find your office by state
                </p>
                <ul className="mt-4 grid grid-cols-5 gap-1.5" aria-label="States served">
                  {allStates.map((code) => {
                    const active = state === code;
                    const inOffice = office.states.includes(code);
                    return (
                      <li key={code}>
                        <button
                          type="button"
                          title={STATE_NAMES[code] ?? code}
                          aria-pressed={active}
                          onClick={() => chooseState(code)}
                          className={cn(
                            "w-full rounded-sm border py-2 font-display text-sm font-semibold tracking-[0.08em] transition-colors",
                            active
                              ? "border-brand bg-brand text-primary-foreground"
                              : inOffice
                                ? "border-brand/40 bg-brand/10 text-brand"
                                : "border-border bg-background text-brand-ink hover:border-brand/50",
                          )}
                        >
                          {code}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <ul
                role="tablist"
                aria-label="Offices"
                className="divide-y divide-border overflow-hidden rounded-sm border border-border bg-card"
              >
                {offices.map((item, index) => {
                  const active = index === officeIndex;
                  return (
                    <li key={item.name}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-controls="office-detail"
                        onClick={() => chooseOffice(index)}
                        className={cn(
                          "relative flex w-full items-center gap-4 px-5 py-4 text-left transition-colors",
                          active ? "bg-mist-soft/50" : "hover:bg-mist-soft/30",
                        )}
                      >
                        <span
                          className={cn(
                            "absolute inset-y-0 left-0 w-1",
                            active ? "bg-brand" : "bg-transparent",
                          )}
                          aria-hidden="true"
                        />
                        {index === 0 ? (
                          <Building2
                            className={cn(
                              "size-5 shrink-0",
                              active ? "text-brand" : "text-brand/40",
                            )}
                            aria-hidden="true"
                          />
                        ) : (
                          <MapPin
                            className={cn(
                              "size-5 shrink-0",
                              active ? "text-brand" : "text-brand/40",
                            )}
                            aria-hidden="true"
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              "block font-display text-[1.02rem] font-semibold uppercase leading-tight",
                              active ? "text-brand-ink" : "text-muted-foreground",
                            )}
                          >
                            {item.name}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {item.states.length
                              ? `${item.states.length} states · ${item.states.join(" · ")}`
                              : "Anaheim, California"}
                          </span>
                        </span>
                        <ArrowRight
                          className={cn(
                            "size-4 shrink-0",
                            active ? "text-brand" : "text-transparent",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Reveal>

            {/* Detail */}
            <Reveal delay={120} className="lg:col-span-7">
              <div
                id="office-detail"
                role="tabpanel"
                className="flex h-full flex-col overflow-hidden rounded-sm border border-border bg-card shadow-card"
              >
                <div className="surface-dark relative flex min-h-64 items-center justify-center bg-navy-deep px-6 py-8 sm:px-10">
                  <div className="diagonal-lines absolute inset-0 opacity-40" aria-hidden="true" />
                  <img
                    src={contact.images.map}
                    alt="Map of the United States showing Right Angle Solutions service coverage"
                    loading="lazy"
                    className="relative w-full max-w-xl"
                  />
                </div>
                <div
                  key={office.name}
                  className="flex flex-1 flex-col p-7 animate-in fade-in duration-300 sm:p-8"
                >
                  <span className="inline-flex w-fit rounded-sm bg-brand/10 px-2.5 py-1 font-display text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-brand">
                    {officeIndex === 0 ? "Corporate headquarters" : "Regional office"}
                  </span>
                  <h3 className="mt-3 font-display text-3xl font-semibold uppercase leading-tight text-brand-ink">
                    {office.name}
                  </h3>
                  {office.states.length ? (
                    <>
                      <p className="mt-3 text-muted-foreground">Licensed to serve:</p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {office.states.map((code) => (
                          <li
                            key={code}
                            className={cn(
                              "rounded-sm border px-3 py-1.5 text-sm font-medium transition-colors",
                              code === state
                                ? "border-brand bg-brand text-primary-foreground"
                                : "border-border bg-background text-brand-ink",
                            )}
                          >
                            {STATE_NAMES[code] ?? code}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <address className="mt-3 not-italic text-lg leading-relaxed text-muted-foreground">
                      {office.lines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </address>
                  )}
                  <div className="mt-auto grid gap-3 pt-7 sm:grid-cols-2">
                    <a
                      href={OFFICE_TEL}
                      className="flex min-h-12 items-center justify-center gap-2 rounded-sm bg-brand px-5 font-display font-semibold tracking-[0.04em] text-primary-foreground transition-colors hover:bg-primary-hover"
                    >
                      <Phone className="size-4" aria-hidden="true" /> Call {OFFICE_PHONE}
                    </a>
                    <a
                      href={SERVICE_REQUEST_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-12 items-center justify-center gap-2 rounded-sm border border-brand/40 px-5 font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand transition-colors hover:bg-brand/5"
                    >
                      Request Service <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </Anchor>

      {/* Careers */}
      <Anchor id="careers" label="Careers" className="border-t border-border bg-card">
        <div className="site-container py-16 lg:py-20">
          <Reveal className="surface-dark relative isolate grid overflow-hidden rounded-sm bg-navy-deep lg:grid-cols-2">
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <p className="eyebrow">Careers</p>
              <h2 className="display-title mt-3 text-4xl text-on-dark sm:text-5xl">
                A team that shows up.
              </h2>
              <p className="mt-4 max-w-md text-lg leading-relaxed text-on-dark/85">
                Join the people behind every project. Explore current openings and build what’s next
                with RAS.
              </p>
              <ButtonLink href={CAREERS_URL} icon="external" className="mt-8 self-start">
                View openings
              </ButtonLink>
            </div>
            <img
              src={contact.images.careers}
              alt="Right Angle Solutions team members on a job site"
              loading="lazy"
              className="h-full min-h-64 w-full object-cover"
            />
          </Reveal>
        </div>
      </Anchor>

      <StatBand
        label="RAS coverage by the numbers"
        stats={[
          {
            icon: Building2,
            value: String(offices.length),
            label: "Locations",
            caption: "Headquarters & regional offices",
          },
          {
            icon: MapPin,
            value: String(allStates.length),
            label: "States",
            caption: "Licensed regional coverage",
          },
          { icon: Earth, value: "OCONUS", caption: "& nationwide deployment" },
          { icon: Siren, value: "24/7/365", caption: "Emergency response" },
        ]}
      />

      <PartnerBand
        eyebrow="Get help now"
        title="We’re ready when you are."
        text={
          <>
            Planned project or emergency right now—call {EMERGENCY_PHONE}, request service online,
            or send us a message.
          </>
        }
        primary={{ label: "Send a message", href: "#enquiry" }}
        promises={actionPromises}
      />
    </>
  );
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <span className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand-ink">
      {label}
      {required ? <span className="ml-1 text-brand">*</span> : null}
    </span>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
  autoComplete,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  className?: string;
}) {
  return (
    <label className={cn("grid gap-2", className)}>
      <FieldLabel label={label} required={required ?? false} />
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="form-field"
      />
    </label>
  );
}

function ContactTile({
  icon: Icon,
  label,
  value,
  href,
  external,
}: {
  icon: typeof Phone;
  label: string;
  value: string;
  href: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className="group flex min-w-0 items-center gap-5 rounded-sm border border-border bg-card px-6 py-5 transition-[border-color,box-shadow] hover:border-brand/40 hover:shadow-card"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-sm bg-brand/8 text-brand transition-colors group-hover:bg-brand group-hover:text-primary-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {label}
        </span>
        <span className="mt-0.5 block truncate font-display text-xl font-semibold text-brand-ink">
          {value}
        </span>
      </span>
      <ArrowUpRight
        className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-brand"
        aria-hidden="true"
      />
    </a>
  );
}
