/**
 * Renders an RAS Markdown article (src/lib/blog-format.ts) as editorial
 * typography. Used by the public article page and the /admin editor preview,
 * so both always match. Content becomes React elements only — never raw HTML.
 */
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Info, Lightbulb, Quote, Siren } from "lucide-react";
import { ArrowRight, ArrowUpRight, Check, Phone } from "@/components/site/icons";
import { Fragment, type ReactNode } from "react";

import { ctaInfo, type BlogPost } from "@/data/blog";
import {
  fillMarkdown,
  fillText,
  identifierCell,
  inPlacement,
  leadIdentifiers,
} from "@/lib/credentials/model";
import { useCredentials } from "../credentials/context";
import { EMERGENCY_PHONE, EMERGENCY_TEL, SERVICE_REQUEST_URL } from "@/data/site";
import { parseArticle, parseInline, type Block, type InlineToken } from "@/lib/blog-format";
import { cn } from "@/lib/utils";

import { srcSetFor } from "@/data/image-catalog";
/* -------------------------------------------------------------- Inline -- */

function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  const className =
    "font-medium text-brand underline decoration-brand/35 decoration-1 underline-offset-[0.22em] transition-colors hover:decoration-brand hover:decoration-2";
  if (href.startsWith("/")) {
    const [path, hash] = href.split("#");
    return (
      <Link to={path as never} {...(hash ? { hash } : {})} className={className}>
        {children}
      </Link>
    );
  }
  if (href.startsWith("#"))
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className={className}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      {external ? (
        <ArrowUpRight className="ml-0.5 inline size-[0.8em] align-baseline" aria-hidden="true" />
      ) : null}
    </a>
  );
}

const PHONE = /(\(\d{3}\)\s?\d{3}-\d{4}|\b\d{3}[-.]\d{3}[-.]\d{4}\b)/;

/** Phone numbers in article text are tap-to-call links. */
function withPhoneLinks(text: string): ReactNode {
  const parts = text.split(PHONE);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 ? (
      <a
        key={i}
        href={`tel:+1${part.replace(/\D/g, "")}`}
        className="phone-number whitespace-nowrap font-medium text-brand underline decoration-brand/35 underline-offset-[0.22em] hover:decoration-brand"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}

function renderTokens(tokens: InlineToken[]): ReactNode {
  return tokens.map((token, index) => {
    switch (token.t) {
      case "text":
        return <Fragment key={index}>{withPhoneLinks(token.v)}</Fragment>;
      case "b":
        return (
          <strong key={index} className="font-semibold text-brand-ink">
            {renderTokens(token.c)}
          </strong>
        );
      case "i":
        return <em key={index}>{renderTokens(token.c)}</em>;
      case "a":
        return (
          <InlineLink key={index} href={token.href}>
            {renderTokens(token.c)}
          </InlineLink>
        );
    }
  });
}

export function Rich({ text }: { text: string }) {
  return <>{renderTokens(parseInline(text))}</>;
}

/* ----------------------------------------------------------------- CTA -- */

export function ArticleCta({
  cta,
  placement,
  size = "inline",
}: {
  cta: BlogPost["cta"];
  placement: string;
  size?: "inline" | "band";
}) {
  const info = ctaInfo(cta.variant);
  const headline = cta.headline || info.headline;
  const emergency = cta.variant === "emergency";
  const federal = cta.variant === "federal";
  const { items, phrases } = useCredentials();
  // Live credential facts ({{sam_ids}} etc.); a sentence whose credential is
  // hidden drops out rather than showing a gap.
  const text = fillText(cta.text || info.text, phrases);
  const identifiers = leadIdentifiers(inPlacement(items, "summary_government"), 4).map(
    identifierCell,
  );
  const primary =
    cta.variant === "contact" || federal
      ? {
          to: "/contact" as const,
          hash: federal ? "government" : "enquiry",
          label: federal ? "Contact our contracting POC" : "Talk to a project lead",
        }
      : null;

  const buttons = (
    <div
      className={cn(
        "flex flex-col gap-2.5 sm:flex-row sm:flex-wrap",
        size === "band" && "lg:justify-end",
      )}
    >
      {emergency ? (
        <a
          href={EMERGENCY_TEL}
          className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-sm bg-safety-red px-5 font-display text-[0.95rem] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-safety-red-hover"
        >
          <Siren className="size-4" aria-hidden="true" />
          Call 24/7: <span className="phone-number">{EMERGENCY_PHONE}</span>
        </a>
      ) : null}
      {primary ? (
        <Link
          to={primary.to}
          hash={primary.hash}
          className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-sm bg-white px-5 font-display text-[0.95rem] font-semibold uppercase tracking-[0.09em] text-navy-deep transition-colors hover:bg-mist-soft"
        >
          {primary.label}
          <ArrowRight
            className="size-4 text-brand transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      ) : null}
      <a
        href={SERVICE_REQUEST_URL}
        target="_blank"
        rel="noreferrer"
        className={cn(
          "group inline-flex min-h-12 items-center justify-center gap-3 rounded-sm px-5 font-display text-[0.95rem] font-semibold uppercase tracking-[0.09em] transition-colors",
          primary || emergency
            ? "border border-white/45 text-white hover:border-white hover:bg-white/10"
            : "bg-white text-navy-deep hover:bg-mist-soft",
        )}
      >
        Request service
        <ArrowUpRight
          className={cn(
            "size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5",
            !(primary || emergency) && "text-brand",
          )}
          aria-hidden="true"
        />
      </a>
      {!emergency && !federal && size === "band" ? (
        <a
          href={EMERGENCY_TEL}
          className="inline-flex min-h-12 items-center justify-center gap-2 px-2 font-display text-[0.9rem] font-semibold uppercase tracking-[0.08em] text-white/85 hover:text-white"
        >
          <Phone className="size-4" aria-hidden="true" /> 24/7:{" "}
          <span className="phone-number">{EMERGENCY_PHONE}</span>
        </a>
      ) : null}
    </div>
  );

  if (size === "band")
    return (
      <div
        data-placement={placement}
        className="grid gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-14"
      >
        <div>
          <p className="eyebrow flex items-center gap-3">
            <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
            {federal ? "Government contracting" : emergency ? "24/7/365 response" : "Work with RAS"}
          </p>
          <h2 className="display-title mt-3 text-[2.4rem] text-on-dark sm:text-[3.2rem]">
            {headline}
          </h2>
          {text ? (
            <p className="mt-4 max-w-xl text-[1.08rem] leading-relaxed text-on-dark/90">{text}</p>
          ) : null}
          {federal && identifiers.length ? (
            <dl className="mt-5 flex flex-wrap gap-2">
              {identifiers.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-baseline gap-2 rounded-sm border border-white/20 bg-white/[0.06] px-3 py-1.5"
                >
                  <dt className="font-display text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-mist">
                    {label}
                  </dt>
                  <dd className="font-display text-[0.95rem] font-semibold tracking-[0.04em] text-white">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
        {buttons}
      </div>
    );

  return (
    <aside
      data-placement={placement}
      aria-label="Work with RAS"
      className="surface-dark relative my-10 overflow-hidden rounded-sm bg-navy-deep p-6 sm:p-8"
    >
      <div
        className="diagonal-lines pointer-events-none absolute inset-0 opacity-40"
        aria-hidden="true"
      />
      <div className="relative">
        <p className="font-display text-[0.78rem] font-semibold uppercase tracking-[0.22em] text-mist">
          {emergency
            ? "24/7/365 emergency response"
            : federal
              ? "Contract-ready"
              : "Right Angle Solutions"}
        </p>
        <p className="mt-2 font-display text-[1.75rem] font-bold uppercase leading-[1.02] tracking-[0.005em] text-white sm:text-[2rem]">
          {headline}
        </p>
        {text ? (
          <p className="mt-2.5 max-w-xl font-sans text-[1rem] leading-relaxed text-white/88">
            {text}
          </p>
        ) : null}
        <div className="mt-5">{buttons}</div>
      </div>
    </aside>
  );
}

/* -------------------------------------------------------------- Blocks -- */

const CALLOUTS = {
  note: {
    icon: Info,
    box: "border-brand/25 bg-mist-soft/45",
    icon_: "bg-brand text-white",
    title: "text-brand-ink",
  },
  tip: {
    icon: Lightbulb,
    box: "border-leaf/30 bg-leaf-soft/70",
    icon_: "bg-leaf text-white",
    title: "text-[#1f5f2f]",
  },
  warning: {
    icon: AlertTriangle,
    box: "border-amber-300/70 bg-amber-50",
    icon_: "bg-amber-500 text-white",
    title: "text-amber-900",
  },
} as const;

function BlockView({
  block,
  index,
  first,
  cta,
  sectionNumber,
}: {
  block: Block;
  index: number;
  first: boolean;
  cta: BlogPost["cta"];
  sectionNumber: number;
}) {
  switch (block.type) {
    case "h2":
      return (
        <h2
          id={block.id}
          className="group mt-14 scroll-mt-[calc(var(--header-h,7.5rem)+1.5rem)] border-t border-border pt-7 font-display text-[1.85rem] font-bold uppercase leading-[1.02] tracking-[0.005em] text-brand-ink first:mt-0 sm:text-[2.2rem]"
        >
          <span
            className="mb-2 block font-display text-[0.8rem] font-semibold tracking-[0.24em] text-eyebrow"
            aria-hidden="true"
          >
            {String(sectionNumber).padStart(2, "0")}
          </span>
          <Rich text={block.text} />
        </h2>
      );
    case "h3":
      return (
        <h3
          id={block.id}
          className="mt-9 scroll-mt-[calc(var(--header-h,7.5rem)+1.5rem)] font-sans text-[1.3rem] font-semibold leading-snug tracking-[-0.005em] text-brand-ink sm:text-[1.4rem]"
        >
          <Rich text={block.text} />
        </h3>
      );
    case "p":
      return (
        <p
          className={cn(
            "mt-6 first:mt-0",
            first &&
              "text-[1.24rem] leading-[1.7] text-brand-ink sm:text-[1.32rem] first-letter:float-left first-letter:mr-3 first-letter:mt-1.5 first-letter:font-display first-letter:text-[4.6rem] first-letter:font-bold first-letter:leading-[0.78] first-letter:text-brand",
          )}
        >
          <Rich text={block.text} />
        </p>
      );
    case "ul":
      return (
        <ul className="mt-6 space-y-3">
          {block.items.map((item, i) => (
            <li key={i} className="relative pl-7">
              <span
                className="absolute left-0.5 top-[0.72em] size-2 rotate-45 bg-brand"
                aria-hidden="true"
              />
              <Rich text={item} />
            </li>
          ))}
        </ul>
      );
    case "ol": {
      const steps = block.items.every((item) => /^\*\*[^*]+\*\*/.test(item));
      return (
        <ol
          className={cn(
            "mt-6",
            steps ? "space-y-0 divide-y divide-border border-y border-border" : "space-y-3.5",
          )}
        >
          {block.items.map((item, i) => (
            <li
              key={i}
              className={cn(
                "relative grid grid-cols-[2.6rem_minmax(0,1fr)] gap-3",
                steps && "py-4",
              )}
            >
              <span
                className={cn(
                  "font-display font-bold tabular-nums",
                  steps
                    ? "pt-0.5 text-[1.6rem] leading-none text-brand/55"
                    : "mt-[0.2em] grid size-7 place-items-center rounded-full bg-brand text-[0.88rem] text-white",
                )}
                aria-hidden="true"
              >
                {steps ? String(i + 1).padStart(2, "0") : i + 1}
              </span>
              <span>
                <Rich text={item} />
              </span>
            </li>
          ))}
        </ol>
      );
    }
    case "checklist":
      return (
        <ul
          className="mt-7 rounded-sm border border-border bg-tint p-2 sm:p-3"
          aria-label="Checklist"
        >
          {block.items.map((item, i) => (
            <li
              key={i}
              className="flex items-start gap-3.5 rounded-sm px-3 py-2.5 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-border/80"
            >
              <span
                className={cn(
                  "mt-[0.28em] grid size-5 shrink-0 place-items-center rounded-[3px] border-2",
                  item.done ? "border-brand bg-brand text-white" : "border-brand/50 bg-white",
                )}
                aria-hidden="true"
              >
                {item.done ? <Check className="size-3.5" strokeWidth={3} /> : null}
              </span>
              <span className="font-sans text-[1.04rem] leading-relaxed text-brand-ink">
                <Rich text={item.text} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <figure className="my-12 border-l-[3px] border-brand pl-6 sm:pl-8">
          <Quote
            className="size-8 -scale-x-100 text-mist"
            fill="currentColor"
            strokeWidth={0}
            aria-hidden="true"
          />
          <blockquote className="mt-2 font-serif text-[1.6rem] font-medium italic leading-[1.35] text-brand-ink sm:text-[1.9rem]">
            <Rich text={block.text} />
          </blockquote>
          {block.cite ? (
            <figcaption className="mt-4 font-display text-[0.85rem] font-semibold uppercase tracking-[0.18em] text-eyebrow">
              — {block.cite}
            </figcaption>
          ) : null}
        </figure>
      );
    case "callout": {
      const style = CALLOUTS[block.tone];
      const Icon = style.icon;
      return (
        <aside className={cn("my-8 flex gap-4 rounded-sm border p-5 sm:p-6", style.box)}>
          <span
            className={cn("grid size-9 shrink-0 place-items-center rounded-full", style.icon_)}
            aria-hidden="true"
          >
            <Icon className="size-[1.1rem]" />
          </span>
          <div className="min-w-0 font-sans text-[1.02rem] leading-relaxed text-brand-ink">
            {block.title ? (
              <p
                className={cn(
                  "font-display text-[1.05rem] font-bold uppercase tracking-[0.08em]",
                  style.title,
                )}
              >
                {block.title}
              </p>
            ) : null}
            {block.paragraphs.map((paragraph, i) => (
              <p key={i} className={cn(block.title || i ? "mt-1.5" : "")}>
                <Rich text={paragraph} />
              </p>
            ))}
            {block.items.length ? (
              <ul className="mt-2 space-y-1.5">
                {block.items.map((item, i) => (
                  <li key={i} className="relative pl-5">
                    <span
                      className="absolute left-0 top-[0.65em] size-1.5 rounded-full bg-current opacity-60"
                      aria-hidden="true"
                    />
                    <Rich text={item} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </aside>
      );
    }
    case "takeaways":
      return (
        <aside
          aria-label={block.title}
          className="my-10 overflow-hidden rounded-sm border border-brand/20 bg-[linear-gradient(135deg,var(--tint),#fff)] shadow-[0_24px_50px_-40px_rgb(15_24_48/0.55)]"
        >
          <p className="flex items-center gap-3 bg-brand px-5 py-3 font-display text-[0.86rem] font-semibold uppercase tracking-[0.22em] text-white sm:px-7">
            <span className="h-px w-6 bg-white/60" aria-hidden="true" />
            {block.title}
          </p>
          <ul className="space-y-3.5 px-5 py-5 sm:px-7 sm:py-6">
            {block.items.map((item, i) => (
              <li
                key={i}
                className="flex gap-3.5 font-sans text-[1.04rem] leading-relaxed text-brand-ink"
              >
                <span
                  className="mt-[0.2em] grid size-6 shrink-0 place-items-center rounded-full bg-brand/10 text-brand"
                  aria-hidden="true"
                >
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <span>
                  <Rich text={item} />
                </span>
              </li>
            ))}
          </ul>
        </aside>
      );
    case "stats":
      return (
        <dl
          className={cn(
            "my-10 grid overflow-hidden rounded-sm border border-border bg-white",
            block.items.length === 2
              ? "grid-cols-2"
              : block.items.length >= 3
                ? "sm:grid-cols-3"
                : "",
            block.items.length === 4 && "sm:grid-cols-2 lg:grid-cols-4",
          )}
        >
          {block.items.map((item, i) => (
            <div
              key={i}
              className="border-border px-5 py-5 text-center [&:not(:first-child)]:border-t sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-t-0"
            >
              <dd className="font-display text-[2.3rem] font-bold leading-none tracking-[-0.01em] text-brand sm:text-[2.6rem]">
                {item.value}
              </dd>
              <dt className="mt-2 font-display text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {item.label}
              </dt>
            </div>
          ))}
        </dl>
      );
    case "image":
      return (
        <figure className={cn("my-10", block.wide && "lg:-mx-16 xl:-mx-24")}>
          <img
            src={block.src}
            srcSet={srcSetFor(block.src)}
            sizes="(min-width: 768px) 720px, 100vw"
            alt={block.alt}
            loading={index < 3 ? "eager" : "lazy"}
            decoding="async"
            className="aspect-[3/2] w-full rounded-sm bg-mist-soft object-cover"
          />
          {block.caption ? (
            <figcaption className="mt-3 flex gap-3 font-sans text-[0.92rem] leading-snug text-muted-foreground">
              <span className="mt-[0.55em] h-px w-6 shrink-0 bg-brand" aria-hidden="true" />
              <span>{block.caption}</span>
            </figcaption>
          ) : null}
        </figure>
      );
    case "table":
      return (
        <div className="my-9">
          {/* Phones: one card per row. */}
          <div className="space-y-3 sm:hidden">
            {block.rows.map((row, r) => (
              <dl key={r} className="rounded-sm border border-border bg-white">
                {row.map((cell, c) => (
                  <div
                    key={c}
                    className={cn("px-4 py-2.5", c ? "border-t border-border" : "bg-tint")}
                  >
                    <dt className="font-display text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-eyebrow">
                      {block.head[c]}
                    </dt>
                    <dd
                      className={cn(
                        "mt-0.5 font-sans text-[0.98rem] leading-snug",
                        c ? "text-foreground" : "font-semibold text-brand-ink",
                      )}
                    >
                      <Rich text={cell} />
                    </dd>
                  </div>
                ))}
              </dl>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-sm border border-border sm:block">
            <table className="w-full border-collapse text-left font-sans text-[0.97rem]">
              <thead>
                <tr className="bg-navy-deep text-white">
                  {block.head.map((cell, c) => (
                    <th
                      key={c}
                      scope="col"
                      className="px-4 py-3 font-display text-[0.8rem] font-semibold uppercase tracking-[0.14em]"
                    >
                      <Rich text={cell} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r} className="border-t border-border even:bg-tint">
                    {row.map((cell, c) =>
                      c === 0 ? (
                        <th
                          key={c}
                          scope="row"
                          className="px-4 py-3 align-top font-semibold text-brand-ink"
                        >
                          <Rich text={cell} />
                        </th>
                      ) : (
                        <td key={c} className="px-4 py-3 align-top leading-snug">
                          <Rich text={cell} />
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    case "cta":
      return (
        <ArticleCta
          cta={block.variant ? { variant: block.variant, headline: "", text: "" } : cta}
          placement="Article · Inline CTA"
        />
      );
    case "hr":
      return (
        <div className="my-12 flex justify-center gap-3" role="separator" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 rotate-45 bg-brand/50" />
          ))}
        </div>
      );
  }
}

/** The article body: serif reading column with brand-styled components. */
export function ArticleBody({
  body,
  cta,
  blocks: parsed,
  className,
}: {
  body: string;
  cta: BlogPost["cta"];
  blocks?: Block[];
  className?: string;
}) {
  // Credential tokens are filled on the server for the public site; the admin
  // preview fills them here from the same live records.
  const { phrases } = useCredentials();
  const blocks = parsed ?? parseArticle(fillMarkdown(body, phrases));
  const firstParagraph = blocks.findIndex((block) => block.type === "p");
  let section = 0;
  return (
    <div
      className={cn(
        "font-serif text-[1.13rem] leading-[1.78] text-[#1d2433] sm:text-[1.19rem]",
        className,
      )}
    >
      {blocks.map((block, index) => {
        if (block.type === "h2") section++;
        return (
          <BlockView
            key={index}
            block={block}
            index={index}
            first={index === firstParagraph && index < 3}
            cta={cta}
            sectionNumber={section}
          />
        );
      })}
    </div>
  );
}
