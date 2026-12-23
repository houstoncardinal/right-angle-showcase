import { ArrowUpRight, Check, Phone, Plus } from "@/components/site/icons";
import { useState, type ReactNode } from "react";

import { EMERGENCY_PHONE, EMERGENCY_TEL, SERVICE_REQUEST_URL } from "@/data/site";
import { fillText } from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { useCredentials } from "./credentials/context";
import { CheckList, Reveal, ContactText } from "./Shared";
import { altFor, srcSetFor } from "@/data/image-catalog";

/** Section wrapper that leaves room for the sticky header when jumped to. */
export function Anchor({
  id,
  className,
  children,
  label,
}: {
  id: string;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className={cn("scroll-mt-[calc(var(--header-h,7.5rem)+1rem)]", className)}
    >
      {children}
    </section>
  );
}

/* ------------------------------------------------------ Capability tiles -- */

/** Column count that divides the item count evenly (3 → 4 → 5 → 2); null when none fits. */
function evenColumns(count: number): 2 | 3 | 4 | 5 | null {
  for (const cols of [3, 4, 5, 2] as const) if (count >= cols && count % cols === 0) return cols;
  return null;
}

const gridCols = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-2 lg:grid-cols-5",
} as const;

/**
 * Numbered capability tiles. Rows always stay symmetrical: the grid picks a
 * column count that divides the items evenly, otherwise the last row is centred.
 */
export function CapabilityTiles({ items, dark = false }: { items: string[]; dark?: boolean }) {
  const cols = evenColumns(items.length);
  return (
    <ul
      className={cn("gap-3", cols ? cn("grid", gridCols[cols]) : "flex flex-wrap justify-center")}
    >
      {items.map((item, index) => (
        <Reveal
          as="li"
          key={item}
          delay={(index % 3) * 60}
          className={cn(
            "group relative flex items-start gap-4 overflow-hidden rounded-sm border p-5 transition-[border-color,background-color,transform] duration-300 hover:-translate-y-0.5",
            cols ? "h-full" : "w-full sm:w-[calc(50%-0.375rem)] lg:w-[calc(33.333%-0.5rem)]",
            dark
              ? "border-on-dark/12 bg-on-dark/[0.04] hover:border-mist/50 hover:bg-on-dark/[0.07]"
              : "border-border bg-card hover:border-brand/40 hover:shadow-card",
          )}
        >
          <span
            className={cn(
              "font-display text-2xl font-bold leading-none tabular-nums",
              dark ? "text-mist/70" : "text-brand/40",
            )}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <span
            className={cn(
              "flex-1 text-[1.02rem] leading-snug",
              dark ? "text-on-dark" : "text-foreground",
            )}
          >
            {item}
          </span>
          <span
            className={cn(
              "absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100",
              dark ? "bg-mist" : "bg-brand",
            )}
            aria-hidden="true"
          />
        </Reveal>
      ))}
    </ul>
  );
}

/* --------------------------------------------------------- Service lines -- */

export type ServiceLine = {
  title: string;
  paragraphs: string[];
  itemsTitle?: string;
  items?: string[];
  image?: string;
};

/** Tabs on large screens, accordion on small ones — every line of copy stays in the page. */
export function ServiceLines({ lines, label }: { lines: ServiceLine[]; label: string }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(0);
  const current = lines[active] ?? lines[0];
  if (!current) return null;

  return (
    <>
      {/* Desktop: vertical tabs + detail panel */}
      <div className="hidden overflow-hidden rounded-sm border border-border bg-card shadow-card lg:grid lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div
          role="tablist"
          aria-label={label}
          aria-orientation="vertical"
          className="flex flex-col border-r border-border bg-tint"
        >
          {lines.map((line, index) => (
            <button
              key={line.title}
              type="button"
              role="tab"
              id={`line-tab-${index}`}
              aria-selected={index === active}
              aria-controls="line-panel"
              onClick={() => setActive(index)}
              className={cn(
                "group relative flex items-center gap-4 border-b border-border px-6 py-5 text-left transition-colors last:border-b-0",
                index === active ? "bg-card" : "hover:bg-card/70",
              )}
            >
              <span
                className={cn(
                  "absolute inset-y-0 left-0 w-1 transition-colors",
                  index === active ? "bg-brand" : "bg-transparent group-hover:bg-brand/30",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "font-display text-2xl font-bold tabular-nums",
                  index === active ? "text-brand" : "text-brand/30",
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span
                className={cn(
                  "font-display text-lg font-semibold uppercase leading-tight",
                  index === active
                    ? "text-brand-ink"
                    : "text-muted-foreground group-hover:text-brand-ink",
                )}
              >
                {line.title}
              </span>
            </button>
          ))}
        </div>
        <div
          id="line-panel"
          role="tabpanel"
          aria-labelledby={`line-tab-${active}`}
          key={current.title}
          className="grid animate-in fade-in duration-500 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
        >
          {current.image ? (
            <div className="relative min-h-72 overflow-hidden bg-navy">
              <img
                src={current.image}
                srcSet={srcSetFor(current.image)}
                sizes="(min-width: 1024px) 50vw, 100vw"
                alt={`${current.title} by Right Angle Solutions`}
                className="absolute inset-0 size-full object-cover"
              />
              <span className="absolute left-0 top-0 bg-brand px-4 py-2 font-display text-lg font-bold text-primary-foreground">
                {String(active + 1).padStart(2, "0")} / {String(lines.length).padStart(2, "0")}
              </span>
            </div>
          ) : null}
          <div className="p-8 xl:p-10">
            <ServiceLineBody line={current} />
          </div>
        </div>
      </div>

      {/* Mobile / tablet: accordion */}
      <div className="divide-y divide-border overflow-hidden rounded-sm border border-border bg-card lg:hidden">
        {lines.map((line, index) => {
          const expanded = open === index;
          return (
            <div key={line.title}>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`line-acc-${index}`}
                onClick={() => setOpen(expanded ? null : index)}
                className="flex w-full items-center gap-4 px-5 py-5 text-left"
              >
                <span className="font-display text-xl font-bold tabular-nums text-brand/50">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 font-display text-lg font-semibold uppercase leading-tight text-brand-ink">
                  {line.title}
                </span>
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full border transition-all",
                    expanded
                      ? "rotate-45 border-brand bg-brand text-primary-foreground"
                      : "border-border text-brand",
                  )}
                >
                  <Plus className="size-4" aria-hidden="true" />
                </span>
              </button>
              <div
                id={`line-acc-${index}`}
                className={cn(
                  "grid transition-[grid-template-rows] duration-500",
                  expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="overflow-hidden">
                  <div className="px-5 pb-6">
                    {line.image ? (
                      <img
                        src={line.image}
                        srcSet={srcSetFor(line.image)}
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        alt={`${line.title} by Right Angle Solutions`}
                        loading="lazy"
                        className="mb-5 aspect-[16/9] w-full rounded-sm object-cover"
                      />
                    ) : null}
                    <ServiceLineBody line={line} compact />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function ServiceLineBody({ line, compact }: { line: ServiceLine; compact?: boolean }) {
  return (
    <>
      {!compact ? (
        <>
          <h3 className="display-title text-[2.2rem] text-brand-ink">{line.title}</h3>
          <div className="mt-3 h-1 w-12 bg-brand" aria-hidden="true" />
        </>
      ) : null}
      <div
        className={cn(
          "space-y-4 leading-relaxed text-muted-foreground",
          compact ? "text-base" : "mt-6 text-[1.05rem]",
        )}
      >
        {line.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      {line.items ? (
        <div className="mt-6">
          {line.itemsTitle ? (
            <p className="font-display text-base font-semibold uppercase tracking-[0.08em] text-brand-ink">
              {line.itemsTitle}
            </p>
          ) : null}
          <CheckList items={line.items} columns={2} className="mt-2" />
        </div>
      ) : null}
    </>
  );
}

/* --------------------------------------------------------- Response band -- */

export function ResponseBand({
  title = "Problems don’t arise on a schedule.",
  text,
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="surface-dark relative isolate overflow-hidden rounded-sm bg-navy-deep">
      <img
        src="/images/ras/environment-crew.jpg"
        srcSet={srcSetFor("/images/ras/environment-crew.jpg")}
        sizes="100vw"
        alt={altFor("/images/ras/environment-crew.jpg")}
        loading="lazy"
        className="absolute inset-0 -z-20 size-full object-cover opacity-30"
      />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--navy-deep)_25%,color-mix(in_oklab,var(--navy-deep)_55%,transparent))]"
        aria-hidden="true"
      />
      <div className="grid gap-8 p-8 sm:p-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-16">
        <div>
          <p className="eyebrow flex items-center gap-3">
            <span className="relative flex size-2.5" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ff4d5e] opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-[#ff4d5e]" />
            </span>
            24-Hour Emergency Service
          </p>
          <h2 className="display-title mt-3 text-4xl text-on-dark sm:text-5xl">{title}</h2>
          {text ? <p className="mt-4 max-w-xl text-lg text-on-dark">{text}</p> : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:w-[30rem]">
          <a
            href={EMERGENCY_TEL}
            className="group flex min-h-16 items-center justify-center gap-3 rounded-sm bg-safety-red px-6 font-display text-xl font-bold tracking-[0.04em] text-white transition-colors hover:bg-safety-red-hover sm:col-span-2"
          >
            <Phone className="size-5" aria-hidden="true" /> {EMERGENCY_PHONE}
          </a>
          <a
            href={SERVICE_REQUEST_URL}
            target="_blank"
            rel="noreferrer"
            className="group flex min-h-12 items-center justify-center gap-2 rounded-sm border border-on-dark/40 px-5 font-display text-sm font-semibold uppercase tracking-[0.12em] text-on-dark transition-colors hover:bg-on-dark/10 sm:col-span-2"
          >
            Request Service <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Glance list -- */

export function GlanceList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-on-dark/12 border-y border-on-dark/12">
      {items.map((item) => (
        <div key={item.label} className="flex items-start justify-between gap-6 py-3.5">
          <dt className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-on-dark-muted">
            {item.label}
          </dt>
          <dd className="text-right font-display text-[0.95rem] font-semibold uppercase tracking-[0.04em] text-on-dark">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function GlanceChecks({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-on-dark">
          <span
            className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-mist/15 text-mist"
            aria-hidden="true"
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span className="font-display text-[0.95rem] font-semibold uppercase tracking-[0.06em]">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* -------------------------------------------------------- Chapter heading -- */

/**
 * Numbered section header on a 12-column grid so every section of a page
 * aligns to the same rails: index | title | supporting copy.
 */
export function ChapterHeading({
  index,
  label,
  title,
  description,
  dark = false,
  id,
}: {
  index: number;
  label: string;
  title: ReactNode;
  description?: ReactNode;
  dark?: boolean;
  id?: string;
}) {
  return (
    <Reveal className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-8">
      <div className="flex items-center gap-4 lg:col-span-2 lg:flex-col lg:items-start lg:gap-2 lg:self-start lg:pt-2">
        <span
          className={cn(
            "font-display text-5xl font-bold leading-none tabular-nums",
            dark ? "text-mist/40" : "text-brand/25",
          )}
        >
          {String(index).padStart(2, "0")}
        </span>
        <span className={cn("eyebrow flex items-center gap-3", dark && "text-mist")}>
          <span className="h-px w-6 bg-current opacity-60" aria-hidden="true" />
          {label}
        </span>
      </div>
      <h2
        id={id}
        className={cn(
          "display-title text-[2.4rem] sm:text-5xl lg:col-span-6 lg:text-[3.4rem]",
          dark ? "text-on-dark" : "text-brand-ink",
        )}
      >
        {title}
      </h2>
      {description ? (
        <div
          className={cn(
            "text-lg leading-relaxed lg:col-span-4 lg:pb-1.5",
            dark ? "text-on-dark" : "text-muted-foreground",
          )}
        >
          {description}
        </div>
      ) : null}
    </Reveal>
  );
}

/* --------------------------------------------------------------- FAQ list -- */

export function FaqAccordion({
  faqs,
  limit,
}: {
  faqs: { question: string; answer: string }[];
  /** Show only the first few questions until the visitor asks for the rest. */
  limit?: number | undefined;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const [all, setAll] = useState(false);
  // Credential details come from the live records; answers left empty are dropped.
  const { phrases } = useCredentials();
  const filled = faqs.flatMap((faq) => {
    const answer = fillText(faq.answer, phrases);
    return answer ? [{ ...faq, answer }] : [];
  });
  const shown = limit && !all ? filled.slice(0, limit) : filled;
  return (
    <div className="divide-y divide-border overflow-hidden rounded-sm border border-border bg-card">
      {shown.map((faq, index) => {
        const expanded = open === index;
        return (
          <div key={faq.question}>
            <h3>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`faq-${index}`}
                onClick={() => setOpen(expanded ? null : index)}
                className="flex w-full items-center gap-5 px-6 py-5 text-left transition-colors hover:bg-mist-soft/40 sm:px-8"
              >
                <span className="font-display text-lg font-bold tabular-nums text-brand/40">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 font-display text-lg font-semibold uppercase leading-snug tracking-[0.02em] text-brand-ink sm:text-xl">
                  {faq.question}
                </span>
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-300",
                    expanded
                      ? "rotate-45 border-brand bg-brand text-primary-foreground"
                      : "border-border text-brand",
                  )}
                  aria-hidden="true"
                >
                  <Plus className="size-4" />
                </span>
              </button>
            </h3>
            <div
              id={`faq-${index}`}
              className={cn(
                "grid transition-[grid-template-rows] duration-500",
                expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-6 pb-6 pl-[4.25rem] text-[1.02rem] leading-relaxed text-muted-foreground sm:px-8 sm:pl-[4.75rem]">
                  <ContactText text={faq.answer} />
                </p>
              </div>
            </div>
          </div>
        );
      })}
      {shown.length < filled.length ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="flex min-h-14 w-full items-center justify-center gap-2 bg-tint font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand transition-colors hover:bg-mist-soft/60"
        >
          Show all {filled.length} questions
          <Plus className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------- Switcher rail -- */

export type SwitcherItem = {
  path: string;
  label: string;
  icon?: string;
  image?: string;
  current: boolean;
};

/**
 * Equal-width navigation rail at the foot of a hero for moving between
 * sibling pages (divisions, markets). Scrolls horizontally on phones.
 */
export function SwitcherRail({
  items,
  label,
  renderLink,
}: {
  items: SwitcherItem[];
  label: string;
  renderLink: (item: SwitcherItem, className: string, children: ReactNode) => ReactNode;
}) {
  return (
    <nav aria-label={label} className="border-t border-on-dark/12 bg-navy-deep/70 backdrop-blur-md">
      <ul
        className="site-container flex overflow-x-auto [scrollbar-width:none] lg:grid [&::-webkit-scrollbar]:hidden"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item, index) => (
          <li key={item.path} className="min-w-[12.5rem] shrink-0 lg:min-w-0">
            {renderLink(
              item,
              cn(
                "group relative flex h-full items-center gap-3 border-on-dark/12 px-4 py-4 transition-colors",
                index > 0 && "border-l",
                item.current ? "bg-on-dark/[0.07]" : "hover:bg-on-dark/[0.05]",
              ),
              <>
                <span
                  className={cn(
                    "absolute inset-x-0 top-0 h-0.5 transition-colors",
                    item.current ? "bg-mist" : "bg-transparent group-hover:bg-on-dark/30",
                  )}
                  aria-hidden="true"
                />
                {item.icon ? (
                  <img
                    src={item.icon}
                    alt=""
                    width={36}
                    height={50}
                    className={cn(
                      "h-7 w-auto shrink-0 transition-opacity",
                      item.current ? "opacity-100" : "opacity-55 group-hover:opacity-90",
                    )}
                  />
                ) : null}
                {item.image ? (
                  <img
                    src={item.image}
                    srcSet={srcSetFor(item.image)}
                    sizes="40px"
                    alt=""
                    className={cn(
                      "size-10 shrink-0 rounded-sm object-cover transition-opacity",
                      item.current ? "opacity-100" : "opacity-60 group-hover:opacity-90",
                    )}
                  />
                ) : null}
                <span
                  className={cn(
                    "font-display text-[0.82rem] font-semibold uppercase leading-tight tracking-[0.06em]",
                    item.current ? "text-on-dark" : "text-on-dark/60 group-hover:text-on-dark",
                  )}
                >
                  {item.label}
                </span>
              </>,
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* -------------------------------------------------------------- Header row -- */

/** Section header on two equal columns: eyebrow + title left, supporting copy right. */
export function HeaderRow({
  eyebrow,
  title,
  description,
  dark = false,
  id,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  dark?: boolean;
  id?: string;
}) {
  return (
    <Reveal
      className={cn(
        "grid gap-5 border-b pb-10 lg:grid-cols-2 lg:items-end lg:gap-16",
        dark ? "border-on-dark/12" : "border-border",
      )}
    >
      <div>
        <p className={cn("eyebrow flex items-center gap-3", dark && "text-mist")}>
          <span className="h-px w-8 bg-current opacity-60" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2
          id={id}
          className={cn(
            "display-title mt-3 text-[2.3rem] sm:text-5xl lg:text-[3.3rem]",
            dark ? "text-on-dark" : "text-brand-ink",
          )}
        >
          {title}
        </h2>
      </div>
      {description ? (
        <div
          className={cn(
            "text-[1.05rem] leading-relaxed lg:pb-1.5 lg:text-lg",
            dark ? "text-on-dark" : "text-muted-foreground",
          )}
        >
          {description}
        </div>
      ) : null}
    </Reveal>
  );
}

/* ------------------------------------------------------------ Spec list -- */

/** Numbered capability list with hairline dividers — reads like a capability statement. */
export function SpecList({
  items,
  columns = 1,
  start = 1,
}: {
  items: string[];
  columns?: 1 | 2;
  start?: number;
}) {
  return (
    <ol className={cn("grid gap-x-10", columns === 2 && "md:grid-cols-2")}>
      {items.map((item, index) => (
        <li
          key={item}
          className="group flex items-baseline gap-5 border-b border-border py-4 transition-colors hover:border-brand/40"
        >
          <span className="w-7 shrink-0 font-display text-sm font-bold tabular-nums text-brand/60 transition-colors group-hover:text-brand">
            {String(index + start).padStart(2, "0")}
          </span>
          <span className="text-[1.02rem] leading-snug text-foreground">{item}</span>
        </li>
      ))}
    </ol>
  );
}
