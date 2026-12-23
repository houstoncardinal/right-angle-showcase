/**
 * An RAS Insights article — built as a landing page. Editorial reading
 * experience (serif body, sticky contents, reading progress, share tools),
 * then a deliberate path to a conversation: an inline call to action, the
 * services the article is about, FAQs and a closing CTA band. Also rendered
 * inside /admin › Blog as the live preview (`preview`).
 */
import { Link } from "@tanstack/react-router";
import { Facebook, Link2, Linkedin, ListOrdered, Share2, Twitter } from "lucide-react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Mail, Phone } from "@/components/site/icons";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";

import {
  BLOG_NAME,
  categoryLabel,
  postDate,
  postPath,
  serviceLink,
  type BlogPost,
} from "@/data/blog";
import { capabilityStatement } from "@/data/company";
import { fillMarkdown, inPlacement, label } from "@/lib/credentials/model";
import { useCredentials } from "../credentials/context";
import { EMERGENCY_PHONE, EMERGENCY_TEL, SERVICE_REQUEST_URL, SITE_URL } from "@/data/site";
import { outline, parseArticle, readingMinutes } from "@/lib/blog-format";
import { cn } from "@/lib/utils";
import { FaqAccordion } from "../Enterprise";
import { ArticleBody, ArticleCta } from "./ArticleBody";
import { CategoryKicker, PostCard, type CardPost } from "./BlogCards";
import { altFor, srcSetFor } from "@/data/image-catalog";

type ArticlePost = Omit<BlogPost, "id" | "createdAt" | "previousSlugs" | "updatedAt"> & {
  updatedAt?: string;
};

/* ----------------------------------------------------------- Pieces -- */

function ReadingProgress({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const node = target.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      setProgress(Math.min(1, Math.max(0, -rect.top / Math.max(1, total))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [target]);
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[var(--header-h,7.5rem)] z-40 h-[3px] bg-transparent"
      aria-hidden="true"
    >
      <div
        className="h-full origin-left bg-[linear-gradient(90deg,var(--brand),#5b77b3)] transition-transform duration-150"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

/** The heading currently being read. */
function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");
  useEffect(() => {
    if (!ids.length || typeof IntersectionObserver === "undefined") return;
    const nodes = ids
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

function Contents({
  items,
  active,
  onNavigate,
}: {
  items: ReturnType<typeof outline>;
  active: string;
  onNavigate?: () => void;
}) {
  let section = 0;
  return (
    <ol className="space-y-0.5">
      {items.map((item) => {
        if (item.level === 2) section++;
        const current = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={onNavigate}
              aria-current={current ? "location" : undefined}
              className={cn(
                "group flex gap-3 rounded-sm border-l-2 py-1.5 pr-2 text-[0.93rem] leading-snug transition-colors",
                item.level === 3 ? "pl-8 text-[0.88rem]" : "pl-3",
                current
                  ? "border-brand bg-mist-soft/50 font-semibold text-brand-ink"
                  : "border-transparent text-muted-foreground hover:border-brand/30 hover:text-brand",
              )}
            >
              {item.level === 2 ? (
                <span
                  className={cn(
                    "font-display text-[0.8rem] font-bold tabular-nums",
                    current ? "text-brand" : "text-brand/45",
                  )}
                >
                  {String(section).padStart(2, "0")}
                </span>
              ) : null}
              <span>{item.text}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

function ShareButtons({
  url,
  title,
  layout = "row",
}: {
  url: string;
  title: string;
  layout?: "row" | "column";
}) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && "share" in navigator), []);
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const links = [
    {
      label: "Share on LinkedIn",
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`,
    },
    {
      label: "Share on X",
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?url=${encoded}&text=${text}`,
    },
    {
      label: "Share on Facebook",
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
    },
    {
      label: "Share by email",
      icon: Mail,
      href: `mailto:?subject=${text}&body=${encodeURIComponent(`${title}\n\n${url}`)}`,
    },
  ];
  const button =
    "grid size-10 place-items-center rounded-full border border-border bg-white text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white";
  return (
    <div className={cn("flex gap-2", layout === "column" ? "flex-col" : "flex-wrap items-center")}>
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target={link.href.startsWith("mailto") ? undefined : "_blank"}
          rel="noopener noreferrer"
          aria-label={link.label}
          title={link.label}
          className={button}
        >
          <link.icon className="size-4" aria-hidden="true" />
        </a>
      ))}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          } catch {
            window.prompt("Copy this link:", url);
          }
        }}
        aria-label={copied ? "Link copied" : "Copy link"}
        title="Copy link"
        className={cn(
          button,
          copied && "border-leaf bg-leaf text-white hover:border-leaf hover:bg-leaf",
        )}
      >
        {copied ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Link2 className="size-4" aria-hidden="true" />
        )}
      </button>
      {canShare && layout === "row" ? (
        <button
          type="button"
          onClick={() => void navigator.share({ title, url }).catch(() => undefined)}
          aria-label="Share"
          className={cn(button, "sm:hidden")}
        >
          <Share2 className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/** Phones: a slim bar that appears once the reader is into the article. */
function MobileCtaBar({ endRef }: { endRef: React.RefObject<HTMLElement | null> }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      const end = endRef.current?.getBoundingClientRect().top ?? Infinity;
      setShow(window.scrollY > window.innerHeight * 0.9 && end > window.innerHeight);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [endRef]);
  return (
    <div
      data-placement="Article · Mobile bar"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.6rem)] pt-2.5 shadow-[0_-12px_30px_-20px_rgb(15_24_48/0.5)] backdrop-blur-md transition-transform duration-300 lg:hidden",
        show ? "translate-y-0" : "translate-y-full",
      )}
      aria-hidden={!show}
    >
      <div className="flex gap-2">
        <a
          href={SERVICE_REQUEST_URL}
          target="_blank"
          rel="noreferrer"
          tabIndex={show ? 0 : -1}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-sm bg-brand font-display text-[0.9rem] font-semibold uppercase tracking-[0.1em] text-white"
        >
          Request service <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
        <a
          href={EMERGENCY_TEL}
          tabIndex={show ? 0 : -1}
          aria-label={`Call 24/7: ${EMERGENCY_PHONE}`}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-safety-red px-4 font-display text-[0.9rem] font-semibold uppercase tracking-[0.08em] text-white"
        >
          <Phone className="size-4" aria-hidden="true" /> 24/7
        </a>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- The page -- */

export function BlogArticle({
  post,
  more = [],
  preview = false,
}: {
  post: ArticlePost;
  more?: CardPost[];
  preview?: boolean;
}) {
  const articleRef = useRef<HTMLElement>(null);
  const endRef = useRef<HTMLElement>(null);
  const { items: credentialItems, phrases } = useCredentials();
  const body = useMemo(() => fillMarkdown(post.body, phrases), [post.body, phrases]);
  const blocks = useMemo(() => parseArticle(body), [body]);
  const items = useMemo(() => outline(blocks), [blocks]);
  const ids = useMemo(() => items.map((item) => item.id), [items]);
  const active = useActiveHeading(preview ? [] : ids);
  const [tocOpen, setTocOpen] = useState(false);
  const minutes = readingMinutes(body);
  const url = `${SITE_URL}${postPath(post)}`;
  const services = post.related.map(serviceLink).filter((item) => item !== undefined);
  const credentials = inPlacement(credentialItems, "summary_home");
  const credentialNames = credentials
    .filter((item) => ["training", "certification"].includes(item.category))
    .map(label);
  const updated =
    post.updatedAt && post.updatedAt.slice(0, 10) > post.publishAt.slice(0, 10)
      ? post.updatedAt
      : null;

  // In the admin preview, links don't navigate away from the editor.
  const guard = preview
    ? (event: MouseEvent) => {
        const anchor = (event.target as HTMLElement).closest("a");
        if (anchor && !anchor.getAttribute("href")?.startsWith("#")) event.preventDefault();
      }
    : undefined;

  return (
    <div
      onClickCapture={guard}
      style={preview ? ({ "--header-h": "0px" } as CSSProperties) : undefined}
      className="bg-white"
    >
      {preview ? null : <ReadingProgress target={articleRef} />}

      <article ref={articleRef} aria-labelledby="article-title">
        {/* --------------------------------------------------- Header -- */}
        <header className="relative overflow-hidden border-b border-border bg-[linear-gradient(180deg,var(--tint)_0%,#fff_100%)]">
          <div className="site-container pb-8 pt-6 sm:pb-10 sm:pt-8 lg:pb-12">
            <nav aria-label="Breadcrumb" className="min-w-0">
              <ol className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[0.8rem] font-medium text-muted-foreground/80">
                <li className="shrink-0">
                  <Link to="/" className="hover:text-brand">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true" className="text-brand/30">
                  /
                </li>
                <li className="shrink-0">
                  <Link to="/blog" className="hover:text-brand">
                    Insights
                  </Link>
                </li>
                <li aria-hidden="true" className="text-brand/30">
                  /
                </li>
                <li className="min-w-0 truncate text-brand-ink" aria-current="page">
                  {categoryLabel(post.category)}
                </li>
              </ol>
            </nav>

            <div className="mx-auto mt-8 max-w-[52rem] text-center sm:mt-10">
              <CategoryKicker category={post.category} className="justify-center" link={!preview} />
              <h1
                id="article-title"
                className="mt-4 text-balance font-display text-[2.35rem] font-bold leading-[1.02] tracking-[-0.01em] text-brand-ink sm:text-[3.25rem] lg:text-[3.75rem]"
              >
                {post.title || "Untitled article"}
              </h1>
              {post.dek ? (
                <p className="mx-auto mt-5 max-w-[44rem] text-pretty font-serif text-[1.2rem] leading-[1.55] text-[#3a4357] sm:text-[1.38rem]">
                  {post.dek}
                </p>
              ) : null}

              <div className="mt-7 flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-6">
                <div className="flex items-center gap-3 text-left">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-white p-1.5 shadow-sm">
                    <img
                      src="/brand/ras-logo.svg"
                      alt=""
                      width={176}
                      height={87}
                      className="h-auto w-full"
                    />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[0.95rem] font-semibold text-brand-ink">
                      By {post.author.name}
                    </span>
                    <span className="block text-[0.82rem] text-muted-foreground/80">
                      <time dateTime={post.publishAt}>{postDate(post.publishAt)}</time> · {minutes}{" "}
                      min read
                      {updated ? (
                        <>
                          {" "}
                          · Updated <time dateTime={updated}>{postDate(updated, "short")}</time>
                        </>
                      ) : null}
                    </span>
                  </span>
                </div>
                <span className="hidden h-8 w-px bg-border sm:block" aria-hidden="true" />
                <ShareButtons url={url} title={post.title} />
              </div>
            </div>
          </div>
        </header>

        {/* ---------------------------------------------------- Cover -- */}
        <figure className="site-container mt-8 sm:mt-10">
          <div className="overflow-hidden rounded-sm bg-mist-soft">
            <img
              src={post.cover.src}
              srcSet={srcSetFor(post.cover.src)}
              sizes="100vw"
              alt={post.cover.alt}
              fetchPriority="high"
              className="aspect-[4/3] w-full object-cover sm:aspect-[16/8] lg:aspect-[21/9]"
              style={{ objectPosition: post.cover.focus }}
            />
          </div>
          {post.cover.caption ? (
            <figcaption className="mx-auto mt-3 flex max-w-[52rem] gap-3 text-[0.9rem] leading-snug text-muted-foreground/90">
              <span className="mt-[0.55em] h-px w-6 shrink-0 bg-brand" aria-hidden="true" />
              <span>
                {post.cover.caption}{" "}
                <span className="text-muted-foreground/60">Photo: Right Angle Solutions</span>
              </span>
            </figcaption>
          ) : null}
        </figure>

        {/* ----------------------------------------------------- Body -- */}
        <div className="site-container grid gap-10 pb-14 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:gap-14 xl:grid-cols-[3.5rem_minmax(0,1fr)_19rem] xl:gap-16">
          {/* Share rail (wide screens) */}
          <aside aria-label="Share" className="hidden xl:block">
            <div className="sticky top-[calc(var(--header-h,7.5rem)+2rem)] flex flex-col items-center gap-2">
              <span className="mb-1 font-display text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70 [writing-mode:vertical-rl]">
                Share
              </span>
              <ShareButtons url={url} title={post.title} layout="column" />
            </div>
          </aside>

          <div className="min-w-0">
            {/* Contents (phones and tablets) */}
            {items.length > 2 ? (
              <div className="mx-auto mb-8 max-w-[44rem] rounded-sm border border-border bg-tint lg:hidden">
                <button
                  type="button"
                  aria-expanded={tocOpen}
                  onClick={() => setTocOpen((open) => !open)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 font-display text-[0.9rem] font-semibold uppercase tracking-[0.16em] text-brand-ink"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ListOrdered className="size-4 text-brand" aria-hidden="true" /> In this article
                  </span>
                  <ChevronDown
                    className={cn("size-4 transition-transform", tocOpen && "rotate-180")}
                    aria-hidden="true"
                  />
                </button>
                <div
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300",
                    tocOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="border-t border-border px-2 py-3">
                      <Contents
                        items={items}
                        active={active}
                        onNavigate={() => setTocOpen(false)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            <ArticleBody
              body={body}
              blocks={blocks}
              cta={post.cta}
              className="mx-auto max-w-[44rem]"
            />

            {/* After the article */}
            <div className="mx-auto mt-12 max-w-[44rem] space-y-8">
              {post.tags.length ? (
                <ul aria-label="Topics" className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-full border border-border bg-tint px-3 py-1 font-display text-[0.8rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="flex flex-col gap-3 border-y border-border py-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-display text-[0.9rem] font-semibold uppercase tracking-[0.16em] text-brand-ink">
                  Found this useful? Share it with your team.
                </p>
                <ShareButtons url={url} title={post.title} />
              </div>

              <section
                aria-label="About the author"
                className="flex flex-col gap-4 rounded-sm bg-tint p-5 sm:flex-row sm:p-6"
              >
                <span className="grid size-16 shrink-0 place-items-center rounded-full border border-border bg-white p-2.5">
                  <img
                    src="/brand/ras-logo.svg"
                    alt=""
                    width={176}
                    height={87}
                    className="h-auto w-full"
                  />
                </span>
                <div>
                  <p className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.2em] text-eyebrow">
                    {post.author.role || "Right Angle Solutions"}
                  </p>
                  <p className="mt-0.5 font-display text-[1.35rem] font-bold uppercase leading-tight text-brand-ink">
                    {post.author.name}
                  </p>
                  <p className="mt-2 text-[0.98rem] leading-relaxed text-muted-foreground">
                    {capabilityStatement.introduction[0]}
                  </p>
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
                    <Link
                      to="/about-us"
                      className="inline-flex items-center gap-1.5 font-display text-[0.85rem] font-semibold uppercase tracking-[0.12em] text-brand hover:text-brand-ink"
                    >
                      About RAS <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/why-choose-us"
                      className="inline-flex items-center gap-1.5 font-display text-[0.85rem] font-semibold uppercase tracking-[0.12em] text-brand hover:text-brand-ink"
                    >
                      Why clients choose us <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </p>
                </div>
              </section>
            </div>
          </div>

          {/* Right rail */}
          <aside aria-label="Article tools" className="hidden lg:block">
            <div className="sticky top-[calc(var(--header-h,7.5rem)+2rem)] space-y-6">
              {items.length ? (
                <nav aria-label="In this article">
                  <p className="mb-2.5 flex items-center gap-2 font-display text-[0.8rem] font-semibold uppercase tracking-[0.2em] text-brand-ink">
                    <ListOrdered className="size-4 text-brand" aria-hidden="true" /> In this article
                  </p>
                  <div className="max-h-[calc(100vh-var(--header-h,7.5rem)-20rem)] overflow-y-auto pr-1">
                    <Contents items={items} active={active} />
                  </div>
                </nav>
              ) : null}
              <div
                data-placement="Article · Sidebar"
                className="surface-dark relative overflow-hidden rounded-sm bg-navy-deep p-5"
              >
                <div
                  className="diagonal-lines pointer-events-none absolute inset-0 opacity-40"
                  aria-hidden="true"
                />
                <div className="relative">
                  <p className="font-display text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-mist">
                    Talk to RAS
                  </p>
                  <p className="mt-1.5 font-display text-[1.35rem] font-bold uppercase leading-[1.05] text-white">
                    {post.cta.headline || "Have a project like this?"}
                  </p>
                  <div className="mt-4 grid gap-2">
                    <a
                      href={SERVICE_REQUEST_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 items-center justify-between rounded-sm bg-white px-3.5 font-display text-[0.85rem] font-semibold uppercase tracking-[0.1em] text-navy-deep hover:bg-mist-soft"
                    >
                      Request service{" "}
                      <ArrowUpRight className="size-4 text-brand" aria-hidden="true" />
                    </a>
                    <a
                      href={EMERGENCY_TEL}
                      className="inline-flex min-h-10 items-center justify-between rounded-sm bg-safety-red px-3.5 font-display text-[0.85rem] font-semibold uppercase tracking-[0.08em] text-white hover:bg-safety-red-hover"
                    >
                      24/7 <span className="phone-number">{EMERGENCY_PHONE}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </article>

      {/* ------------------------------------------- Related services -- */}
      {services.length ? (
        <section aria-labelledby="related-services" className="border-t border-border bg-tint">
          <div className="site-container py-11 sm:py-14">
            <p className="eyebrow tracking-[0.24em]">Put this into practice</p>
            <h2
              id="related-services"
              className="display-title mt-2 text-[2.2rem] text-brand-ink sm:text-[2.8rem]"
            >
              How RAS can help.
            </h2>
            <ul
              className={cn(
                "mt-7 grid gap-5",
                services.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2",
              )}
            >
              {services.map((service) => (
                <li key={service.path}>
                  <Link
                    to={service.path as never}
                    className="group flex h-full flex-col overflow-hidden rounded-sm border border-border bg-white shadow-[0_20px_44px_-36px_rgb(15_24_48/0.6)] transition-shadow hover:shadow-[0_28px_56px_-34px_rgb(15_24_48/0.7)]"
                  >
                    <div className="relative overflow-hidden">
                      <img
                        src={service.image}
                        srcSet={srcSetFor(service.image)}
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        alt={altFor(service.image)}
                        loading="lazy"
                        className="aspect-[16/9] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                      <span className="absolute left-3 top-3 rounded-sm bg-navy-deep/85 px-2 py-0.5 font-display text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
                        {service.kind}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="font-display text-[1.35rem] font-bold uppercase leading-tight tracking-[0.01em] text-brand-ink">
                        {service.title}
                      </p>
                      <p className="mt-1.5 text-[0.95rem] leading-snug text-muted-foreground">
                        {service.summary}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-2 pt-4 font-display text-[0.85rem] font-semibold uppercase tracking-[0.14em] text-brand">
                        Explore{" "}
                        <ArrowRight
                          className="size-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <ul aria-label="Credentials" className="mt-7 flex flex-wrap gap-x-5 gap-y-2">
              {credentialNames.map((name) => (
                <li
                  key={name}
                  className="inline-flex items-center gap-1.5 text-[0.88rem] font-medium text-muted-foreground"
                >
                  <Check className="size-3.5 text-brand" strokeWidth={3} aria-hidden="true" />{" "}
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ------------------------------------------------------- FAQs -- */}
      {post.faqs.length ? (
        <section aria-labelledby="article-faqs" className="border-t border-border bg-white">
          <div className="site-container grid gap-8 py-11 sm:py-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] lg:gap-14">
            <div>
              <p className="eyebrow tracking-[0.24em]">Questions &amp; answers</p>
              <h2
                id="article-faqs"
                className="display-title mt-2 text-[2.2rem] text-brand-ink sm:text-[2.8rem]"
              >
                Frequently asked.
              </h2>
              <p className="mt-4 max-w-sm text-[1.02rem] leading-relaxed text-muted-foreground">
                Have a question we didn’t answer?{" "}
                <Link
                  to="/contact"
                  hash="enquiry"
                  className="font-semibold text-brand underline underline-offset-4"
                >
                  Ask a project lead
                </Link>
                .
              </p>
            </div>
            <FaqAccordion faqs={post.faqs} />
          </div>
        </section>
      ) : null}

      {/* --------------------------------------------------- CTA band -- */}
      <section
        ref={endRef}
        aria-label="Work with RAS"
        className="surface-dark relative isolate overflow-hidden bg-navy-deep"
      >
        <img
          src={post.cover.src}
          srcSet={srcSetFor(post.cover.src)}
          sizes="100vw"
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-20 size-full object-cover opacity-25"
          style={{ objectPosition: post.cover.focus }}
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--navy-deep)_0%,color-mix(in_oklab,var(--navy-deep)_88%,transparent)_60%,color-mix(in_oklab,var(--navy)_80%,transparent)_100%)]"
          aria-hidden="true"
        />
        <div className="site-container py-12 sm:py-14 lg:py-16">
          <ArticleCta cta={post.cta} placement="Article · End CTA" size="band" />
        </div>
      </section>

      {/* ------------------------------------------------- Read next -- */}
      {more.length ? (
        <section aria-labelledby="read-next" className="bg-white">
          <div className="site-container py-11 sm:py-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow tracking-[0.24em]">{BLOG_NAME}</p>
                <h2
                  id="read-next"
                  className="display-title mt-2 text-[2.2rem] text-brand-ink sm:text-[2.8rem]"
                >
                  Read next.
                </h2>
              </div>
              <Link
                to="/blog"
                className="inline-flex items-center gap-2 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-brand hover:text-brand-ink"
              >
                All insights <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((item) => (
                <PostCard key={item.slug} post={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {preview ? null : <MobileCtaBar endRef={endRef} />}
    </div>
  );
}

/** A moved or unpublished article. */
export function ArticleUnavailable({ more }: { more: CardPost[] }) {
  return (
    <div className="bg-white">
      <section className="site-container py-16 text-center sm:py-20">
        <p className="eyebrow tracking-[0.24em]">{BLOG_NAME}</p>
        <h1 className="display-title mt-3 text-[2.6rem] text-brand-ink sm:text-[3.4rem]">
          This article isn’t available.
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-lg text-muted-foreground">
          It may have been updated or retired. Here’s what our team has published recently.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/blog"
            className="inline-flex min-h-12 items-center gap-3 rounded-sm bg-brand px-6 font-display font-semibold uppercase tracking-[0.1em] text-white hover:bg-primary-hover"
          >
            All insights <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex min-h-12 items-center rounded-sm border border-brand/30 px-6 font-display font-semibold uppercase tracking-[0.1em] text-brand hover:bg-brand/5"
          >
            Contact us
          </Link>
        </div>
      </section>
      {more.length ? (
        <section className="border-t border-border bg-tint">
          <div className="site-container grid gap-x-8 gap-y-10 py-12 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((item) => (
              <PostCard key={item.slug} post={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
