/**
 * /blog — RAS Insights. An editorial front page: a compact masthead with
 * search, the lead story, the latest articles, a topic guide that links each
 * subject to the RAS service behind it, then a path from reading to a
 * conversation (capabilities and a call to action). Topics filter through
 * ?topic= (category links on every card); there is no sticky topic bar.
 */
import { Link, useNavigate } from "@tanstack/react-router";
import { Rss, Search, Siren, X } from "lucide-react";
import { ArrowRight, ArrowUpRight, Phone } from "@/components/site/icons";
import { useMemo, useState } from "react";

import { capabilities } from "@/data/capabilities";
import { BLOG_CATEGORIES, BLOG_NAME, categoryLabel } from "@/data/blog";
import {
  EMERGENCY_PHONE,
  EMERGENCY_TEL,
  OFFICE_PHONE,
  OFFICE_TEL,
  SERVICE_REQUEST_URL,
} from "@/data/site";
import { cn } from "@/lib/utils";
import { srcSetFor } from "@/data/image-catalog";
import { HeroBreadcrumbs, Reveal, ServicePartnerCta } from "../Shared";
import { FeatureCard, PostCard, type CardPost } from "./BlogCards";
import { SiteImg } from "@/components/site/images/context";

/**
 * Each topic, in a sentence, and the page on this site that delivers it —
 * so a reader can go from an article's subject straight to the service.
 */
const TOPIC_GUIDE: Record<string, { text: string; to: string; cta: string }> = {
  "emergency-response": {
    text: "Planning for the first hours of an outage, flood, spill or failure.",
    to: "/capabilities/emergency-response",
    cta: "Emergency response",
  },
  government: {
    text: "Registrations, past performance and what contracting officers check.",
    to: "/markets/federal-defense",
    cta: "Federal & defense",
  },
  "water-infrastructure": {
    text: "Treatment plants, pump and lift stations, stormwater and reuse.",
    to: "/capabilities/stormwater-water-systems",
    cta: "Water & stormwater",
  },
  "facility-operations": {
    text: "Keeping buildings, grounds and systems running across every site.",
    to: "/capabilities/facility-support-services",
    cta: "Facility support",
  },
  "safety-compliance": {
    text: "Confined space, fall protection, training and audit readiness.",
    to: "/divisions/safety",
    cta: "Safety division",
  },
  construction: {
    text: "Renovation, design-build and tenant improvements around live operations.",
    to: "/capabilities/construction-renovation",
    cta: "Construction & renovation",
  },
  sustainability: {
    text: "Water reuse, EV charging, remediation and environmental compliance.",
    to: "/markets/sustainability",
    cta: "Sustainability",
  },
};

export function BlogIndex({ posts, topic }: { posts: CardPost[]; topic: string }) {
  const navigate = useNavigate({ from: "/blog/" });
  const [query, setQuery] = useState("");

  const filtering = Boolean(topic || query.trim());
  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return posts.filter((post) => {
      if (topic && post.category !== topic) return false;
      if (!terms.length) return true;
      const haystack =
        `${post.title} ${post.dek} ${post.excerpt} ${categoryLabel(post.category)}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [posts, topic, query]);

  const lead = posts.find((post) => post.featured) ?? posts[0];
  const latest = posts.filter((post) => post !== lead).slice(0, 2);
  const more = posts.filter((post) => post !== lead && !latest.includes(post));

  const setTopic = (next: string) =>
    void navigate({ search: next ? { topic: next } : {}, resetScroll: false, replace: true });
  const clear = () => {
    setQuery("");
    setTopic("");
  };

  return (
    <div>
      {/* ------------------------------------------------------ Masthead -- */}
      <section className="surface-dark relative isolate overflow-hidden bg-navy-deep">
        <div className="diagonal-lines absolute inset-0 -z-10 opacity-40" aria-hidden="true" />
        <div
          className="absolute -right-40 -top-48 -z-10 size-[34rem] rounded-full bg-brand/35 blur-3xl"
          aria-hidden="true"
        />
        <div className="site-container grid gap-7 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] lg:items-end lg:gap-14 lg:py-12">
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-700">
            <HeroBreadcrumbs crumbs={[{ label: "Insights" }]} />
            <p className="eyebrow mt-4 flex items-center gap-3">
              <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
              {BLOG_NAME}
            </p>
            <h1 className="display-title mt-2.5 text-[2.7rem] text-on-dark sm:text-[3.65rem] lg:text-[4.25rem]">
              Insight from the field.
            </h1>
            <p className="mt-3 max-w-2xl font-serif text-[1.06rem] leading-relaxed text-on-dark/88 sm:text-[1.16rem]">
              Practical guidance on emergency response, federal facilities, water infrastructure and
              facility operations, from the crews and project leads who do the work.
            </p>
            <label className="relative mt-5 block max-w-xl">
              <span className="sr-only">Search articles</span>
              <Search
                className="pointer-events-none absolute left-4 top-1/2 size-[1.1rem] -translate-y-1/2 text-[#5d6679]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search articles by topic or keyword"
                className="h-12 w-full rounded-md border border-white/15 bg-white pl-11 pr-11 text-[16px] text-[#16213a] shadow-[0_18px_40px_-24px_rgb(0_0_0/0.7)] outline-none transition placeholder:text-[#6b7386] focus:ring-4 focus:ring-mist/40 sm:text-[1.06rem]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-[#5d6679] hover:bg-[#eef1f6] hover:text-[#16213a]"
                  aria-label="Clear search"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </label>
          </div>

          <aside
            data-placement="Blog · Masthead"
            aria-label="Talk to RAS"
            className="rounded-md border border-white/12 bg-white/[0.06] p-5 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-3 delay-150 duration-700 fill-mode-both sm:p-6"
          >
            <p className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.2em] text-mist">
              Have a project or an emergency?
            </p>
            <p className="mt-1.5 font-display text-[1.4rem] font-bold uppercase leading-[1.04] text-on-dark">
              Talk to the people who do the work.
            </p>
            <div className="mt-4 grid gap-2">
              <a
                href={SERVICE_REQUEST_URL}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex min-h-11 items-center justify-between gap-3 rounded-sm bg-white px-4 font-display text-[0.92rem] font-semibold uppercase tracking-[0.1em] text-navy-deep transition-colors hover:bg-mist-soft"
              >
                Request service
                <ArrowUpRight
                  className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
              <a
                href={EMERGENCY_TEL}
                className="inline-flex min-h-11 items-center justify-between gap-3 rounded-sm bg-safety-red px-4 font-display text-[0.92rem] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-safety-red/90"
              >
                <span className="inline-flex items-center gap-2">
                  <Siren className="size-4" aria-hidden="true" /> 24/7 emergency
                </span>
                <span className="phone-number">{EMERGENCY_PHONE}</span>
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* -------------------------------------------------- Front page -- */}
      {!filtering && lead ? (
        <section aria-label="Latest insights" className="bg-tint">
          <div className="site-container py-9 sm:py-11 lg:py-13">
            <Reveal>
              <FeatureCard post={lead} />
            </Reveal>
            <Reveal delay={100} className="mt-8 sm:mt-10">
              <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
                <h2 className="font-display text-[0.92rem] font-bold uppercase tracking-[0.22em] text-brand-ink">
                  Latest articles
                </h2>
                <a
                  href="/blog/rss.xml"
                  className="inline-flex items-center gap-1.5 font-display text-[0.86rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-brand"
                >
                  <Rss className="size-3.5" aria-hidden="true" /> RSS
                </a>
              </div>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {latest.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
                <div
                  data-placement="Blog · Ask our team"
                  className="surface-dark relative isolate flex flex-col overflow-hidden rounded-md bg-navy-deep p-6 sm:col-span-2 lg:col-span-1"
                >
                  <SiteImg
                    src="/images/field/crew-conversation.jpg"
                    srcSet={srcSetFor("/images/field/crew-conversation.jpg")}
                    sizes="(min-width: 1024px) 30vw, 100vw"
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-10 size-full object-cover opacity-30"
                  />
                  <div
                    className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-deep via-navy-deep/85 to-navy-deep/60"
                    aria-hidden="true"
                  />
                  <p className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.2em] text-mist">
                    Ask our team
                  </p>
                  <p className="mt-2 font-display text-[1.5rem] font-bold uppercase leading-[1.04] text-on-dark">
                    Have a question about your facility?
                  </p>
                  <p className="mt-2.5 text-[1.04rem] leading-relaxed text-on-dark/80">
                    Send it to a project lead. We answer every message, and the best questions
                    become future articles.
                  </p>
                  <span className="min-h-5 flex-1" aria-hidden="true" />
                  <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/12 pt-4">
                    <Link
                      to="/contact"
                      hash="enquiry"
                      className="inline-flex items-center gap-2 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-on-dark hover:text-mist"
                    >
                      Ask a question <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    <a
                      href={OFFICE_TEL}
                      className="inline-flex items-center gap-2 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-on-dark/75 hover:text-on-dark"
                    >
                      <Phone className="size-4" aria-hidden="true" />
                      <span className="phone-number">{OFFICE_PHONE}</span>
                    </a>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* ---------------------------------------------------- Articles -- */}
      {filtering || more.length ? (
        <section
          id="all-articles"
          aria-label={filtering ? "Search results" : "More insights"}
          className={cn(
            "scroll-mt-[calc(var(--header-h,7.5rem)+4rem)]",
            filtering ? "bg-tint" : "border-t border-border bg-white",
          )}
        >
          <div className="site-container py-10 sm:py-12 lg:py-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow tracking-[0.24em]">
                  {filtering ? "Showing" : "More insights"}
                </p>
                <h2 className="display-title mt-2 text-[2.15rem] text-brand-ink sm:text-[2.75rem]">
                  {filtering
                    ? `${results.length} article${results.length === 1 ? "" : "s"}${topic ? ` in ${categoryLabel(topic)}` : ""}`
                    : "Keep reading."}
                </h2>
              </div>
              {filtering ? (
                <button
                  type="button"
                  onClick={clear}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 font-display text-[0.88rem] font-semibold uppercase tracking-[0.12em] text-brand hover:border-brand"
                >
                  <X className="size-3.5" aria-hidden="true" /> Clear
                </button>
              ) : null}
            </div>
            {(filtering ? results : more).length ? (
              <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(filtering ? results : more).map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-sm border border-dashed border-border bg-white px-6 py-12 text-center">
                <p className="font-display text-xl font-semibold uppercase tracking-[0.04em] text-brand-ink">
                  No articles match that yet.
                </p>
                <p className="mx-auto mt-2 max-w-md text-muted-foreground">
                  Try another topic—or ask us directly. A project lead can answer your question.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={clear}
                    className="rounded-sm border border-brand/30 px-4 py-2 font-display text-sm font-semibold uppercase tracking-[0.12em] text-brand hover:bg-brand/5"
                  >
                    Show all articles
                  </button>
                  <Link
                    to="/contact"
                    hash="enquiry"
                    className="rounded-sm bg-brand px-4 py-2 font-display text-sm font-semibold uppercase tracking-[0.12em] text-white hover:bg-primary-hover"
                  >
                    Ask a question
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      ) : (
        <span id="all-articles" className="block scroll-mt-[calc(var(--header-h,7.5rem)+4rem)]" />
      )}

      {/* -------------------------------------------------- Topic guide -- */}
      <section aria-labelledby="blog-topics" className="border-t border-border bg-white">
        <div className="site-container py-10 sm:py-12 lg:py-14">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end lg:gap-12">
            <div>
              <p className="eyebrow tracking-[0.24em]">Browse by topic</p>
              <h2
                id="blog-topics"
                className="display-title mt-2 text-[2.15rem] text-brand-ink sm:text-[2.75rem]"
              >
                Read up, then go deeper.
              </h2>
            </div>
            <p className="text-[1.06rem] leading-relaxed text-muted-foreground">
              Every topic links to the RAS service behind it, so you can move from a question to the
              team that handles it.
            </p>
          </div>
          <ul className="mt-7 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {BLOG_CATEGORIES.filter((item) => TOPIC_GUIDE[item.id]).map((item) => {
              const guide = TOPIC_GUIDE[item.id]!;
              const count = posts.filter((post) => post.category === item.id).length;
              return (
                <li key={item.id} className="flex flex-col bg-white p-5">
                  <p className="font-display text-[1.08rem] font-bold uppercase leading-tight tracking-[0.02em] text-brand-ink">
                    {item.label}
                  </p>
                  <p className="mt-1.5 text-[1rem] leading-snug text-muted-foreground">
                    {guide.text}
                  </p>
                  <span className="min-h-4 flex-1" aria-hidden="true" />
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.92rem] font-semibold">
                    {count ? (
                      <button
                        type="button"
                        onClick={() => {
                          setTopic(item.id);
                          document
                            .getElementById("all-articles")
                            ?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                        className="inline-flex items-center gap-1 text-brand-ink underline decoration-brand/30 underline-offset-4 hover:decoration-brand"
                      >
                        {count} {count === 1 ? "article" : "articles"}
                      </button>
                    ) : null}
                    <Link
                      to={guide.to}
                      className="inline-flex items-center gap-1 text-brand hover:text-brand-ink"
                    >
                      {guide.cta} <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
            <li className="flex flex-col bg-brand-ink p-5 text-white">
              <p className="font-display text-[1.08rem] font-bold uppercase leading-tight tracking-[0.02em]">
                Don’t see your topic?
              </p>
              <p className="mt-1.5 text-[1rem] leading-snug text-white/75">
                Ask a project lead directly. We’ll answer, and may write it up for others.
              </p>
              <span className="min-h-4 flex-1" aria-hidden="true" />
              <Link
                to="/contact"
                hash="enquiry"
                className="inline-flex items-center gap-1 text-[0.92rem] font-semibold text-mist hover:text-white"
              >
                Ask our team <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* ----------------------------------------- From reading to doing -- */}
      <section aria-labelledby="blog-capabilities" className="border-t border-border bg-tint">
        <div className="site-container py-10 sm:py-12 lg:py-14">
          <div>
            <div>
              <p className="eyebrow tracking-[0.24em]">Put insight into action</p>
              <h2
                id="blog-capabilities"
                className="display-title mt-2 text-[2.15rem] text-brand-ink sm:text-[2.75rem]"
              >
                What RAS delivers.
              </h2>
            </div>
          </div>
          <ul className="mt-7 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map((capability) => (
              <li key={capability.path} className="bg-white">
                <Link
                  to={capability.path}
                  className="group flex h-full items-start gap-3.5 p-5 transition-colors hover:bg-tint"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mist-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                    <capability.icon className="size-[1.15rem]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[1.08rem] font-bold uppercase leading-tight tracking-[0.02em] text-brand-ink">
                      {capability.title}
                    </span>
                    <span className="mt-1 block text-[1rem] leading-snug text-muted-foreground">
                      {capability.summary}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[1.04rem] text-muted-foreground">
            Prefer to talk it through?
            <a
              href={OFFICE_TEL}
              className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand-ink"
            >
              <Phone className="size-4" aria-hidden="true" /> Office{" "}
              <span className="phone-number">{OFFICE_PHONE}</span>
            </a>
            <Link
              to="/contact"
              hash="enquiry"
              className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand-ink"
            >
              Send a message <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>

      <ServicePartnerCta
        title="Ready when you are."
        text="From a single repair to a multi-site program, one accountable team plans, self-performs and delivers—with 24/7/365 emergency response nationwide."
        image="/images/field/crew-sunrise-equipment.jpg"
      />
    </div>
  );
}
