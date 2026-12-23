/**
 * /careers/<slug> — one job: the full description, a summary card that stays
 * in view, and the application form. A job that has closed (or never
 * existed) gets a friendly page pointing to the open roles.
 */
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Briefcase,
  CalendarClock,
  Clock,
  Copy,
  DollarSign,
  Flame,
  GraduationCap,
  Plane,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { ArrowUpRight, Check, MapPin } from "@/components/site/icons";
import { useEffect, useState, type ReactNode } from "react";

import { jobLocation, payRange, postedAgo, type Job } from "@/data/careers";
import { about } from "@/data/content";
import { INDEED_URL, divisionBySlug } from "@/data/site";
import { HeroBreadcrumbs } from "../Shared";
import { ApplicationForm } from "./ApplicationForm";

export function JobPage({ job }: { job: Job }) {
  const division = divisionBySlug[job.division];
  const pay = payRange(job);
  const [copied, setCopied] = useState(false);
  const paragraphs = job.about
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const facts: { icon: typeof MapPin; label: string; value: ReactNode }[] = [
    {
      icon: MapPin,
      label: "Location",
      value: (
        <>
          {jobLocation(job)}
          {job.locationNote ? (
            <span className="block text-sm font-normal text-muted-foreground">
              {job.locationNote}
            </span>
          ) : null}
        </>
      ),
    },
    { icon: Briefcase, label: "Job type", value: `${job.type} · ${job.workplace}` },
    ...(pay ? [{ icon: DollarSign, label: "Pay", value: pay }] : []),
    { icon: GraduationCap, label: "Level", value: job.level },
    ...(job.schedule ? [{ icon: Clock, label: "Schedule", value: job.schedule }] : []),
    ...(job.travel ? [{ icon: Plane, label: "Travel", value: job.travel }] : []),
    ...(job.openings > 1
      ? [{ icon: Users, label: "Openings", value: `${job.openings} positions` }]
      : []),
    ...(job.closesAt
      ? [
          {
            icon: CalendarClock,
            label: "Apply by",
            value: new Date(`${job.closesAt}T12:00:00`).toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            }),
          },
        ]
      : []),
  ];

  // Phones: a sticky "Apply now" bar until the application form is on screen.
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const target = document.getElementById("apply");
    if (!target) return;
    const onScroll = () => setShowBar(window.scrollY > 420);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setShowBar(false);
      else onScroll();
    });
    observer.observe(target);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const copyLink = async () => {
    try {
      // Phones get the native share sheet (text, email, LinkedIn…).
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({
          title: `${job.title} · Right Angle Solutions`,
          url: window.location.href,
        });
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="compact-sections">
      {/* Header */}
      <section className="surface-dark relative isolate overflow-hidden bg-navy-deep">
        <div
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_0%,color-mix(in_oklab,var(--brand)_55%,transparent),transparent_60%)]"
          aria-hidden="true"
        />
        <div className="diagonal-lines absolute inset-0 -z-10 opacity-[0.07]" aria-hidden="true" />
        <div className="site-container py-9 sm:py-11 lg:py-14">
          <HeroBreadcrumbs crumbs={[{ label: "Careers", to: "/careers" }, { label: job.title }]} />
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {division ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-on-dark/20 bg-on-dark/[0.07] px-3 py-1 font-display text-[0.86rem] font-semibold uppercase tracking-[0.14em] text-on-dark">
                <img
                  src={division.icon.light}
                  alt=""
                  width={16}
                  height={16}
                  className="h-4 w-auto"
                />
                {division.title} division
              </span>
            ) : null}
            {job.department ? (
              <span className="rounded-full border border-on-dark/20 px-3 py-1 font-display text-[0.86rem] font-semibold uppercase tracking-[0.14em] text-mist">
                {job.department}
              </span>
            ) : null}
            {job.urgent ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-safety-red px-3 py-1 font-display text-[0.86rem] font-semibold uppercase tracking-[0.12em] text-white">
                <Flame className="size-3.5" aria-hidden="true" /> Hiring now
              </span>
            ) : null}
            {job.featured ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-on-dark px-3 py-1 font-display text-[0.86rem] font-semibold uppercase tracking-[0.12em] text-navy">
                <Sparkles className="size-3.5" aria-hidden="true" /> Featured
              </span>
            ) : null}
          </div>
          <h1 className="display-title mt-4 max-w-4xl text-[2.7rem] text-on-dark sm:text-[3.75rem] lg:text-[4.4rem]">
            {job.title}
          </h1>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[1rem] text-on-dark">
            <li className="flex items-center gap-2">
              <MapPin className="size-4 text-mist" aria-hidden="true" /> {jobLocation(job)}
            </li>
            <li className="flex items-center gap-2">
              <Briefcase className="size-4 text-mist" aria-hidden="true" /> {job.type}
            </li>
            {pay ? (
              <li className="flex items-center gap-2 font-semibold">
                <DollarSign className="size-4 text-mist" aria-hidden="true" /> {pay}
              </li>
            ) : null}
            {job.postedAt ? (
              <li className="flex items-center gap-2 text-on-dark/80">
                <Clock className="size-4 text-mist" aria-hidden="true" /> {postedAgo(job.postedAt)}
              </li>
            ) : null}
          </ul>
          <div className="hero-cta mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href="#apply"
              className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-sm bg-on-dark px-7 font-display text-[1.04rem] font-semibold uppercase tracking-[0.1em] text-navy transition-colors hover:bg-mist"
            >
              Apply now
            </a>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm border border-on-dark/60 px-6 font-display text-[1rem] font-semibold uppercase tracking-[0.1em] text-on-dark transition-colors hover:bg-on-dark/10"
            >
              {copied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {copied ? "Link copied" : "Share this job"}
            </button>
          </div>
        </div>
      </section>

      <div className="bg-tint">
        <div className="site-container grid gap-6 py-9 sm:py-11 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-10 lg:py-14 xl:grid-cols-[minmax(0,1fr)_24rem]">
          {/* Description */}
          <article className="min-w-0 rounded-xl border border-border bg-white p-6 sm:p-9">
            {job.summary ? (
              <p className="text-[1.12rem] font-medium leading-relaxed text-brand-ink sm:text-[1.2rem]">
                {job.summary}
              </p>
            ) : null}
            {paragraphs.length ? (
              <Block title="About the role">
                {paragraphs.map((paragraph) => (
                  <p
                    key={paragraph.slice(0, 40)}
                    className="mt-3 leading-relaxed text-foreground first:mt-0"
                  >
                    {paragraph}
                  </p>
                ))}
              </Block>
            ) : null}
            <List title="What you’ll do" items={job.responsibilities} />
            <List title="What you bring" items={job.requirements} />
            {job.certifications.length ? (
              <Block title="Licenses & certifications">
                <ul className="flex flex-wrap gap-2">
                  {job.certifications.map((item) => (
                    <li
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-md border border-brand/20 bg-tint px-3 py-1.5 text-[1rem] font-medium text-brand-ink"
                    >
                      <ShieldCheck className="size-4 text-brand" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Block>
            ) : null}
            <List title="Nice to have" items={job.preferred} />
            <List title="What we offer" items={job.benefits} />
            <Block title="About Right Angle Solutions">
              <p className="leading-relaxed text-foreground">{about.mission}</p>
            </Block>
            <p className="mt-9 border-t border-border pt-5 text-[0.92rem] leading-relaxed text-muted-foreground">
              Right Angle Solutions is an equal opportunity employer. All qualified applicants will
              receive consideration for employment without regard to race, color, religion, sex,
              sexual orientation, gender identity, national origin, disability, or protected veteran
              status.
            </p>
          </article>

          {/* Summary */}
          <aside className="order-first flex min-w-0 flex-col gap-4 lg:order-none lg:sticky lg:top-[calc(var(--header-h,7.5rem)+1.5rem)]">
            <div className="overflow-hidden rounded-xl border border-border bg-white">
              <p className="border-b border-border px-5 py-3.5 font-display text-[0.88rem] font-semibold uppercase tracking-[0.18em] text-brand-ink">
                Job details
              </p>
              <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3 lg:grid-cols-1">
                {facts.map((fact, index) => (
                  <div
                    key={fact.label}
                    className={`flex gap-3 bg-white px-4 py-3 sm:px-5 sm:py-3.5 ${index === 0 ? "col-span-2 sm:col-span-1" : ""}`}
                  >
                    <fact.icon
                      className="mt-0.5 size-[1.15rem] shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <dt className="text-[0.86rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        {fact.label}
                      </dt>
                      <dd className="mt-0.5 font-medium text-brand-ink">{fact.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <div className="grid gap-2 border-t border-border p-4">
                <a
                  href="#apply"
                  className="inline-flex min-h-12 items-center justify-center rounded-md bg-brand font-display text-[1.04rem] font-semibold uppercase tracking-[0.12em] text-white hover:bg-primary-hover"
                >
                  Apply now
                </a>
                {job.externalUrl ? (
                  <a
                    href={job.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-brand/30 font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand hover:bg-brand/5"
                  >
                    Apply on {/indeed\./.test(job.externalUrl) ? "Indeed" : "partner site"}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
            <Link
              to="/careers"
              className="hidden items-center gap-2 self-start px-1 font-semibold text-brand underline-offset-4 hover:underline lg:inline-flex"
            >
              <ArrowLeft className="size-4" aria-hidden="true" /> All open positions
            </Link>
          </aside>

          {/* Apply */}
          <section
            id="apply"
            aria-labelledby="apply-title"
            className="min-w-0 scroll-mt-32 rounded-xl border border-border bg-white p-6 shadow-[0_24px_60px_-40px_rgb(15_24_48/0.45)] sm:p-9 lg:col-start-1"
          >
            <p className="eyebrow flex items-center gap-3">
              <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
              Apply
            </p>
            <h2
              id="apply-title"
              className="display-title mt-2 text-[2.15rem] text-brand-ink sm:text-[2.75rem]"
            >
              Apply for this role.
            </h2>
            <p className="mb-7 mt-1.5 text-[1.06rem] text-muted-foreground">
              Takes about three minutes on any device.{" "}
              <a
                href={INDEED_URL}
                target="_blank"
                rel="noreferrer"
                className="text-brand underline-offset-4 hover:underline"
              >
                You can also find RAS on Indeed.
              </a>
            </p>
            <ApplicationForm job={job} />
          </section>
        </div>
      </div>

      {/* Phones: Apply now, always one tap away. */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[0_-12px_30px_-20px_rgb(15_24_48/0.5)] backdrop-blur-md transition-transform duration-300 lg:hidden ${showBar ? "translate-y-0" : "translate-y-full"}`}
        aria-hidden={!showBar}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[1.04rem] font-semibold uppercase tracking-[0.06em] text-brand-ink">
              {job.title}
            </p>
            <p className="truncate text-[0.88rem] text-muted-foreground">
              {[jobLocation(job), pay].filter(Boolean).join(" · ")}
            </p>
          </div>
          <a
            href="#apply"
            tabIndex={showBar ? 0 : -1}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-brand px-5 font-display text-[1rem] font-semibold uppercase tracking-[0.12em] text-white"
          >
            Apply now
          </a>
        </div>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="font-display text-[1.2rem] font-semibold uppercase tracking-[0.08em] text-brand-ink">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <Block title={title}>
      <ul className="grid gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3 leading-relaxed text-foreground">
            <span
              className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-brand"
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </Block>
  );
}

/** A job that closed, or a link to one that never existed. */
export function JobUnavailable({ title }: { title?: string | undefined }) {
  return (
    <section className="bg-tint">
      <div className="site-container py-16 sm:py-24">
        <div className="mx-auto max-w-2xl rounded-xl border border-border bg-white p-8 text-center sm:p-12">
          <p className="eyebrow tracking-[0.24em]">Careers</p>
          <h1 className="display-title mt-3 text-[2.4rem] text-brand-ink sm:text-[3.1rem]">
            {title ? "This position has been filled." : "We couldn’t find that position."}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[1.02rem] leading-relaxed text-foreground">
            {title ? (
              <>
                <strong className="font-semibold">{title}</strong> is no longer accepting
                applications. See what’s open now, or join our talent network.
              </>
            ) : (
              "It may have closed or moved. See every open role below, or join our talent network."
            )}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/careers"
              className="inline-flex min-h-12 items-center justify-center rounded-md bg-brand px-7 font-display text-[1.04rem] font-semibold uppercase tracking-[0.12em] text-white hover:bg-primary-hover"
            >
              View open positions
            </Link>
            <a
              href={INDEED_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-brand/30 px-6 font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand hover:bg-brand/5"
            >
              RAS on Indeed <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
