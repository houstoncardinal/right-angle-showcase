/**
 * /careers — every live job (managed in /admin › Careers), with search and
 * filters, why people build careers at RAS, how hiring works, and the talent
 * network for when nothing open fits. Indeed is offered as another way in.
 */
import { Link } from "@tanstack/react-router";
import {
  Briefcase,
  Clock,
  Flame,
  HardHat,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { ArrowRight, ArrowUpRight, MapPin } from "@/components/site/icons";
import { useMemo, useState } from "react";

import { CoveragePanel } from "../CoverageMap";
import { useFill } from "../credentials/context";
import { EMPLOYMENT_TYPES, jobLocation, payRange, postedAgo, type Job } from "@/data/careers";
import { INDEED_URL, divisionBySlug, divisions } from "@/data/site";
import { cn } from "@/lib/utils";
import { Anchor } from "../Enterprise";
import { BandHeading } from "../Landing";
import { ButtonLink, HeroBreadcrumbs, Reveal } from "../Shared";
import { ApplicationForm } from "./ApplicationForm";
import { altFor, srcSetFor } from "@/data/image-catalog";
import { SiteImg } from "@/components/site/images/context";

const ALL = "";

export function CareersPage({ jobs }: { jobs: Job[] }) {
  const { fill } = useFill();
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState(ALL);
  const [state, setState] = useState(ALL);
  const [type, setType] = useState(ALL);

  // Filter choices come from the live jobs, so there's never an empty option.
  const divisionOptions = divisions.filter((item) =>
    jobs.some((job) => job.division === item.slug),
  );
  const stateOptions = [...new Set(jobs.map((job) => job.state).filter(Boolean))].sort();
  const typeOptions = EMPLOYMENT_TYPES.filter((item) => jobs.some((job) => job.type === item));
  const filtering = Boolean(query.trim() || division || state || type);

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return jobs.filter((job) => {
      if (division && job.division !== division) return false;
      if (state && job.state !== state) return false;
      if (type && job.type !== type) return false;
      if (!terms.length) return true;
      const haystack = [
        job.title,
        job.department,
        job.summary,
        job.city,
        job.state,
        divisionBySlug[job.division]?.title ?? "",
        ...job.certifications,
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [jobs, query, division, state, type]);

  const clear = () => {
    setQuery("");
    setDivision(ALL);
    setState(ALL);
    setType(ALL);
  };

  return (
    <div className="compact-sections">
      {/* Slim hero, like Contact: what this page is for, and how applying works. */}
      <section className="surface-dark relative isolate overflow-hidden bg-navy-deep">
        <SiteImg
          src="/images/field/crew-huddle.jpg"
          srcSet={srcSetFor("/images/field/crew-huddle.jpg")}
          sizes="(min-width: 1024px) 60vw, 100vw"
          alt={altFor("/images/field/crew-huddle.jpg")}
          fetchPriority="high"
          className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover opacity-30 lg:w-[60%] lg:opacity-55"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--navy-deep)_0%,var(--navy-deep)_40%,color-mix(in_oklab,var(--navy-deep)_72%,transparent)_70%,color-mix(in_oklab,var(--navy-deep)_45%,transparent)_100%)] lg:bg-[linear-gradient(90deg,var(--navy-deep)_0%,var(--navy-deep)_42%,color-mix(in_oklab,var(--navy-deep)_80%,transparent)_70%,color-mix(in_oklab,var(--navy-deep)_55%,transparent)_100%)]"
          aria-hidden="true"
        />
        <div className="site-container grid gap-6 py-7 sm:py-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-center lg:gap-14 lg:py-11">
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-700">
            <HeroBreadcrumbs crumbs={[{ label: "Careers" }]} />
            <h1 className="display-title mt-3 text-[2.7rem] text-on-dark sm:text-[3.65rem] lg:text-[4.3rem]">
              Build your career with RAS.
            </h1>
            <p className="mt-3 max-w-xl text-[1rem] leading-relaxed text-on-dark sm:text-[1.08rem]">
              Join the crews, specialists and leaders behind mission-critical facilities,
              infrastructure and 24/7 emergency response—nationwide.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="#openings" icon="arrow">
                {jobs.length
                  ? `View ${jobs.length} open position${jobs.length === 1 ? "" : "s"}`
                  : "Join our talent network"}
              </ButtonLink>
            </div>
          </div>

          <ol
            aria-label="How to apply"
            className="grid gap-2 rounded-lg border border-on-dark/15 bg-navy/70 p-3 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-3 delay-150 duration-700 fill-mode-both sm:grid-cols-3 sm:p-4 lg:grid-cols-1"
          >
            <li className="px-1 pb-1 font-display text-[0.82rem] font-semibold uppercase tracking-[0.2em] text-mist sm:col-span-3 lg:col-span-1">
              How to apply
            </li>
            {[
              [
                "Find your role",
                jobs.length ? "Browse open positions below." : "Join the talent network below.",
              ],
              ["Apply in minutes", "Your details and resume—on any device."],
              ["Hear from us", "A real person reviews every application."],
            ].map(([title, text], index) => (
              <li
                key={title}
                className="flex items-start gap-3 rounded-md bg-on-dark/[0.06] px-3 py-2.5"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white font-display text-[0.92rem] font-bold text-navy-deep">
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[1.06rem] font-semibold uppercase tracking-[0.08em] text-white">
                    {title}
                  </span>
                  <span className="block text-[0.92rem] leading-snug text-on-dark/80">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------- Openings -- */}
      <Anchor id="openings" label="Open positions" className="bg-tint">
        <div className="site-container py-10 sm:py-12 lg:py-14">
          {jobs.length ? (
            <>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="eyebrow tracking-[0.24em]">Open positions</p>
                  <h2 className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-[3.1rem]">
                    {jobs.length} role{jobs.length === 1 ? "" : "s"} hiring now.
                  </h2>
                </div>
                <p className="max-w-md text-[1.06rem] text-muted-foreground">
                  Updated in real time. Don’t see your fit? Join our talent network below.
                </p>
              </div>

              {/* Filters */}
              <div className="mt-6 grid gap-2.5 rounded-xl border border-border bg-white p-3 shadow-[0_18px_40px_-34px_rgb(15_24_48/0.5)] sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))_auto]">
                <label className="relative sm:col-span-2 lg:col-span-1">
                  <span className="sr-only">Search jobs</span>
                  <Search
                    className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search title, skill or certification"
                    className="form-field h-11 py-0 pl-10"
                  />
                </label>
                <FilterSelect
                  label="Division"
                  value={division}
                  onChange={setDivision}
                  options={divisionOptions.map((item) => [item.slug, item.title])}
                />
                <FilterSelect
                  label="Location"
                  value={state}
                  onChange={setState}
                  options={stateOptions.map((code) => [code, code])}
                />
                <FilterSelect
                  label="Job type"
                  value={type}
                  onChange={setType}
                  options={typeOptions.map((item) => [item, item])}
                />
                {filtering ? (
                  <button
                    type="button"
                    onClick={clear}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand hover:bg-tint"
                  >
                    <X className="size-4" aria-hidden="true" /> Clear
                  </button>
                ) : (
                  <span className="hidden items-center justify-center px-2 text-muted-foreground lg:flex">
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
                {filtering
                  ? `${results.length} of ${jobs.length} positions match`
                  : jobs.length === 1
                    ? "Showing 1 position"
                    : `Showing all ${jobs.length} positions`}
              </p>

              {results.length ? (
                <ul className="mt-3 grid gap-3">
                  {results.map((job) => (
                    <li key={job.id}>
                      <JobCard job={job} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-3 rounded-xl border border-dashed border-border bg-white px-6 py-10 text-center">
                  <p className="font-display text-lg font-semibold uppercase tracking-[0.08em] text-brand-ink">
                    No positions match those filters
                  </p>
                  <button
                    type="button"
                    onClick={clear}
                    className="mt-3 font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    Show all positions
                  </button>
                </div>
              )}

              <TalentNetwork />
            </>
          ) : (
            <NoOpenings />
          )}
        </div>
      </Anchor>

      {/* ------------------------------------------------------ Why RAS -- */}
      <Anchor id="why-ras" label="Why RAS">
        <div className="site-container py-12 sm:py-14 lg:py-16">
          <BandHeading
            eyebrow="Why RAS"
            title="Work that matters. A team that has your back."
            lead="Our crews keep critical facilities, infrastructure and operations running for clients across the country—and we invest in the people who make it happen."
          />
          <ul className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: "Safety comes first",
                text: "Training, credentials and a culture where everyone goes home safe—on every shift, at every site.",
              },
              {
                icon: HardHat,
                title: "Mission-critical work",
                text: "Facilities, water systems, emergency response and expeditionary support that people depend on.",
              },
              {
                icon: TrendingUp,
                title: "Room to grow",
                text: "Six divisions and projects nationwide mean new skills, new sites and a path to lead.",
              },
              {
                icon: Users,
                title: "One accountable team",
                text:
                  fill(
                    "Corporate offices in {{corporate_places}}, satellite offices in {{satellite_places}}—and crews nationwide.",
                  ) || "Corporate and satellite offices across the country—and crews nationwide.",
              },
            ].map((item, index) => (
              <Reveal as="li" key={item.title} delay={index * 60} className="h-full">
                <div className="h-full rounded-xl border border-border bg-white p-6 transition-shadow hover:shadow-[0_24px_50px_-36px_rgb(15_24_48/0.55)]">
                  <span className="grid size-11 place-items-center rounded-lg bg-tint text-brand">
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-[1.15rem] font-semibold uppercase tracking-[0.06em] text-brand-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[1.04rem] leading-relaxed text-foreground">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </Anchor>

      {/* ------------------------------------------------- Where we work -- */}
      <Anchor id="locations" label="Where we work" className="border-t border-border bg-tint">
        <div className="site-container py-12 sm:py-14 lg:py-16">
          <BandHeading
            id="locations-title"
            eyebrow="Where we work"
            title="Based coast to coast. Deployed nationwide."
            lead={fill(
              "Our corporate headquarters is in {{hq_city}}, with {{office_summary}}. Crews travel to project sites in all 50 states and OCONUS. Select any location for its contact line.",
            )}
          />
          <Reveal className="mt-8">
            <CoveragePanel layout="side" />
          </Reveal>
        </div>
      </Anchor>

      {/* ------------------------------------------------------- Hiring -- */}
      <Anchor id="hiring" label="How hiring works" className="surface-dark bg-navy-deep">
        <div className="site-container grid gap-10 py-12 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-center lg:py-16">
          <div>
            <p className="eyebrow text-mist tracking-[0.24em]">How hiring works</p>
            <h2 className="display-title mt-2 text-[2.5rem] text-on-dark sm:text-[3.3rem]">
              Simple, respectful, quick.
            </h2>
            <p className="mt-4 max-w-md text-[1.02rem] leading-relaxed text-on-dark">
              Apply in a few minutes from any device. A real person on our team reviews every
              application.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="#openings" variant="light">
                {jobs.length ? "Browse openings" : "Join the talent network"}
              </ButtonLink>
              <ButtonLink href={INDEED_URL} variant="outline" icon="external">
                Also on Indeed
              </ButtonLink>
            </div>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {[
              ["Apply online", "Choose a role—or join the talent network—and attach your resume."],
              [
                "We review",
                "Our hiring team reviews your experience, certifications and availability.",
              ],
              [
                "Let’s talk",
                "If it’s a match, we’ll call to talk about the role, the sites and the schedule.",
              ],
              [
                "Welcome aboard",
                "Offer, onboarding and safety orientation—then you’re on the team.",
              ],
            ].map(([title, text], index) => (
              <li
                key={title}
                className="rounded-xl border border-on-dark/15 bg-on-dark/[0.05] p-5 backdrop-blur-sm"
              >
                <span className="block h-1 w-10 bg-mist" aria-hidden="true" />
                <h3 className="mt-4 font-display text-[1.5rem] font-bold uppercase leading-[1.05] tracking-[0.02em] text-on-dark">
                  {title}
                </h3>
                <p className="mt-1.5 text-[1.04rem] leading-relaxed text-on-dark">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Anchor>

      <section aria-label="Equal opportunity employer" className="border-t border-border bg-white">
        <p className="site-container py-6 text-[0.95rem] leading-relaxed text-muted-foreground">
          Right Angle Solutions is an equal opportunity employer. All qualified applicants will
          receive consideration for employment without regard to race, color, religion, sex, sexual
          orientation, gender identity, national origin, disability, or protected veteran status.
        </p>
      </section>
    </div>
  );
}

/* --------------------------------------------------------- Job card -- */

export function JobCard({ job }: { job: Job }) {
  const division = divisionBySlug[job.division];
  const pay = payRange(job);
  return (
    <Link
      to="/careers/$slug"
      params={{ slug: job.slug }}
      className="group relative grid gap-4 overflow-hidden rounded-xl border border-border bg-white p-5 transition-[border-color,box-shadow] duration-200 hover:border-brand/40 hover:shadow-[0_26px_50px_-36px_rgb(15_24_48/0.6)] sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
    >
      <span
        className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-brand transition-transform duration-300 group-hover:scale-y-100"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {job.featured ? (
            <Badge tone="brand">
              <Sparkles className="size-3" aria-hidden="true" /> Featured
            </Badge>
          ) : null}
          {job.urgent ? (
            <Badge tone="red">
              <Flame className="size-3" aria-hidden="true" /> Hiring now
            </Badge>
          ) : null}
          {division ? (
            <span className="inline-flex items-center gap-1.5 font-display text-[0.86rem] font-semibold uppercase tracking-[0.14em] text-brand">
              <img src={division.icon.dark} alt="" width={16} height={16} className="size-4" />
              {division.title}
            </span>
          ) : job.department ? (
            <span className="font-display text-[0.86rem] font-semibold uppercase tracking-[0.14em] text-brand">
              {job.department}
            </span>
          ) : null}
        </div>
        <h3 className="mt-2 font-display text-[1.35rem] font-semibold uppercase leading-tight tracking-[0.04em] text-brand-ink sm:text-[1.5rem]">
          {job.title}
        </h3>
        {job.summary ? (
          <p className="mt-1.5 line-clamp-2 max-w-3xl text-[1.04rem] leading-relaxed text-foreground">
            {job.summary}
          </p>
        ) : null}
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[1rem] text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <MapPin className="size-4 text-brand" aria-hidden="true" />
            {jobLocation(job)}
            {job.workplace !== "On-site" && job.workplace !== "Remote" ? ` · ${job.workplace}` : ""}
          </li>
          <li className="flex items-center gap-1.5">
            <Briefcase className="size-4 text-brand" aria-hidden="true" />
            {job.type}
          </li>
          {pay ? <li className="font-semibold text-brand-ink">{pay}</li> : null}
          {job.postedAt ? (
            <li className="flex items-center gap-1.5">
              <Clock className="size-4 text-brand" aria-hidden="true" />
              {postedAgo(job.postedAt)}
            </li>
          ) : null}
        </ul>
      </div>
      <span className="inline-flex items-center gap-2 justify-self-start font-display text-[1rem] font-semibold uppercase tracking-[0.12em] text-brand md:justify-self-end">
        View & apply
        <span className="grid size-9 place-items-center rounded-full border border-brand/25 transition-colors group-hover:border-brand group-hover:bg-brand group-hover:text-white">
          <ArrowRight className="size-4" aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}

function Badge({ tone, children }: { tone: "brand" | "red"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.82rem] font-semibold uppercase tracking-[0.08em]",
        tone === "brand" ? "bg-brand text-white" : "bg-safety-red/10 text-safety-red",
      )}
    >
      {children}
    </span>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={!options.length}
        className="form-field h-11 bg-white py-0 disabled:opacity-60"
      >
        <option value="">
          All {label === "Location" ? "locations" : label.toLowerCase() + "s"}
        </option>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

/* --------------------------------------------------- Talent network -- */

function NoOpenings() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-12">
      <div className="lg:sticky lg:top-[calc(var(--header-h,7.5rem)+1.5rem)]">
        <p className="eyebrow tracking-[0.24em]">Open positions</p>
        <h2 className="display-title mt-2 text-[2.4rem] text-brand-ink sm:text-[3.1rem]">
          No open positions right now.
        </h2>
        <p className="mt-4 max-w-md text-[1.02rem] leading-relaxed text-foreground">
          There are no current job openings—but we’re always glad to meet skilled, safety-minded
          people. Join our talent network and we’ll reach out when a role fits your experience.
        </p>
        <div className="mt-6 rounded-xl border border-border bg-white p-5">
          <p className="font-display text-[0.92rem] font-semibold uppercase tracking-[0.14em] text-brand-ink">
            Also find us on Indeed
          </p>
          <p className="mt-1.5 text-[1.04rem] text-muted-foreground">
            Follow RAS on Indeed to see new openings there, too.
          </p>
          <a
            href={INDEED_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 font-semibold text-brand underline-offset-4 hover:underline"
          >
            RAS on Indeed <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="rounded-xl border border-border bg-white p-5 shadow-[0_24px_60px_-40px_rgb(15_24_48/0.45)] sm:p-8">
        <h3 className="display-title text-[1.95rem] text-brand-ink sm:text-[2.3rem]">
          Join our talent network
        </h3>
        <p className="mb-6 mt-1.5 text-[1.06rem] text-muted-foreground">
          Takes about three minutes. Your details go straight to our hiring team.
        </p>
        <ApplicationForm job={null} />
      </div>
    </div>
  );
}

function TalentNetwork() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-8 overflow-hidden rounded-xl border border-border bg-white">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h3 className="font-display text-[1.2rem] font-semibold uppercase tracking-[0.06em] text-brand-ink">
            Don’t see the right role?
          </h3>
          <p className="mt-1 text-[1.04rem] text-muted-foreground">
            Join our talent network and we’ll reach out when something fits.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand px-5 font-display text-sm font-semibold uppercase tracking-[0.12em] text-white hover:bg-primary-hover"
          >
            {open ? "Hide form" : "Join the talent network"}
          </button>
          <a
            href={INDEED_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-brand/30 px-5 font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand hover:bg-brand/5"
          >
            Indeed <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
      {open ? (
        <div className="border-t border-border p-5 sm:p-8">
          <ApplicationForm job={null} />
        </div>
      ) : null}
    </div>
  );
}
