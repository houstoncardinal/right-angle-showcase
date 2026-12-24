/**
 * The compact credentials band, stacked: a heading row (headline, with the
 * lead beside it on desktop), then one full-width card — the key identifiers
 * in a single strip (copyable numbers), crew training and registrations &
 * licenses as tidy chips, and a link to the full list on Why Choose Us. Everything is live from /admin › Credentials, filtered
 * by `placement`; the band disappears when that placement is empty.
 *
 * - variant "compact" (default): light band (home, capability pages, contact).
 * - variant "full": navy band that also lists why federal clients choose RAS
 *   (government markets).
 */
import { Link } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { ArrowRight, Check } from "@/components/site/icons";
import { useState, type ReactNode } from "react";

import { federalReasons } from "@/data/company";
import {
  identifierCell,
  inPlacement,
  leadIdentifiers,
  label,
  shownNumber,
  type PlacementKey,
  type PublicCredential,
} from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { useCredentials } from "./credentials/context";
import { Reveal } from "./Shared";

/** Up to five identifiers lead the band; the rest become chips. */
function split(items: PublicCredential[]) {
  const strip = leadIdentifiers(items, 5);
  const rest = items.filter((item) => !strip.includes(item));
  return {
    strip,
    crew: rest.filter((item) => item.category === "training"),
    other: rest.filter((item) => !["training", "naics", "membership"].includes(item.category)),
  };
}

export function FederalCredentials({
  variant = "compact",
  placement,
  id = "federal-credentials",
  eyebrow,
  title,
  lead,
  className,
}: {
  variant?: "full" | "compact";
  placement: PlacementKey;
  id?: string;
  eyebrow?: string;
  title?: string;
  lead?: string;
  className?: string;
}) {
  const { items } = useCredentials();
  const placed = inPlacement(items, placement);
  if (!placed.length) return null;
  const { strip, crew, other } = split(placed);
  const dark = variant === "full";
  const titleId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={cn(
        "scroll-mt-28",
        dark ? "surface-dark relative isolate overflow-hidden bg-navy-deep" : "bg-tint",
        className,
      )}
    >
      {dark ? (
        <div className="diagonal-lines absolute inset-0 -z-10 opacity-[0.12]" aria-hidden="true" />
      ) : null}
      <Reveal className="site-container py-12 sm:py-14 lg:py-16">
        {/* Heading row: headline : lead = 1.618 : 1 on desktop, stacked below. */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.618fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <p className="eyebrow tracking-[0.24em]">
              {eyebrow ?? (dark ? "Federal & government" : "Credentials & compliance")}
            </p>
            <h2
              id={titleId}
              className={cn(
                "display-title mt-2 text-[2.45rem] sm:text-[3.15rem] lg:text-[3.5rem]",
                dark ? "text-on-dark" : "text-brand-ink",
              )}
            >
              {title ?? (dark ? "Why federal clients choose RAS." : "Contract-ready.")}
            </h2>
          </div>
          <p
            className={cn(
              "max-w-2xl border-l-2 pl-5 text-[1.12rem] leading-relaxed sm:pl-6 sm:text-[1.2rem]",
              dark ? "border-mist/50 text-on-dark-muted" : "border-brand/50 text-muted-foreground",
            )}
          >
            {lead ??
              "Registrations, licenses and crew training, ready for contracting officers and prime contractors to check."}
          </p>
        </div>

        {/* Credentials */}
        <div className="mt-8 flex flex-col gap-8 sm:mt-10">
          <div
            className={cn(
              "surface-light overflow-hidden rounded-xl border bg-white text-brand-ink",
              dark
                ? "border-on-dark/15 shadow-2xl shadow-black/30"
                : "border-[#dde2ec] shadow-card",
            )}
          >
            {strip.length ? <Identifiers items={strip} /> : null}
            {crew.length || other.length ? (
              <div className="grid gap-7 p-5 sm:p-7 md:grid-cols-2 md:gap-10 lg:px-9 lg:py-8">
                {crew.length ? (
                  <Group title="Crew training & credentials">
                    {crew.map((item) => (
                      <Chip key={item.id}>{label(item)}</Chip>
                    ))}
                  </Group>
                ) : null}
                {other.length ? (
                  <Group
                    title={
                      other.some((item) => item.category === "coverage")
                        ? "Registrations, licenses & bonding"
                        : "Registrations & licenses"
                    }
                  >
                    {other.map((item) => {
                      const number = shownNumber(item);
                      const text = number ? `${label(item)} ${number}` : label(item);
                      return <Chip key={item.id}>{text}</Chip>;
                    })}
                  </Group>
                ) : null}
              </div>
            ) : null}
            {/* Every published record lives on Why Choose Us; this is the shortlist. */}
            <div className="flex flex-col gap-2 border-t border-[#e3e7f0] bg-[#f7f8fb] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-7 lg:px-9">
              <p className="text-[1rem] leading-snug text-[#4a5670]">
                Highlights from {items.length} credentials on record, updated as they renew.
              </p>
              <Link
                to="/why-choose-us"
                hash="credentials"
                className="group inline-flex min-h-10 shrink-0 items-center gap-2 font-display text-[0.88rem] font-semibold uppercase tracking-[0.14em] text-brand transition-colors hover:text-brand-ink"
              >
                View all certifications, licenses &amp; training
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
          {dark ? (
            <div>
              <h3 className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.18em] text-mist">
                What sets RAS apart
              </h3>
              <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {federalReasons.map((reason) => (
                  <li
                    key={reason}
                    className="flex items-start gap-2.5 text-[1.04rem] leading-snug text-on-dark"
                  >
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-mist"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Reveal>
    </section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-display text-[0.92rem] font-semibold uppercase tracking-[0.18em] text-[#4a5670]">
        {title}
      </h3>
      <ul className="mt-3.5 flex flex-wrap gap-2">{children}</ul>
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-2 rounded-md border border-[#e3e7f0] bg-[#f7f8fb] px-3 py-1.5 text-[1rem] font-medium leading-tight text-brand-ink">
      <Check className="size-3.5 shrink-0 text-brand" strokeWidth={2.75} aria-hidden="true" />
      {children}
    </li>
  );
}

/* ------------------------------------------------------- Identifiers -- */

/** The identifiers contracting officers look up, in one strip. */
function Identifiers({ items }: { items: PublicCredential[] }) {
  const columns = [
    "lg:grid-cols-1",
    "lg:grid-cols-2",
    "lg:grid-cols-3",
    "lg:grid-cols-4",
    "lg:grid-cols-5",
  ];
  return (
    <dl
      className={cn(
        "surface-dark grid grid-cols-2 gap-px bg-white/10 sm:grid-cols-3",
        columns[items.length - 1],
      )}
    >
      {items.map((item, index) => {
        const cell = identifierCell(item);
        return (
          <div
            key={item.id}
            title={item.name}
            className={cn(
              "min-w-0 bg-navy-deep px-4 py-4 sm:px-5 lg:px-6 lg:py-5",
              index === 0 && items.length % 2 === 1 && "max-sm:col-span-2",
            )}
          >
            <dt className="font-display text-[0.86rem] font-semibold uppercase tracking-[0.18em] text-mist">
              {cell.label}
            </dt>
            <dd className="mt-1.5 flex items-center gap-2 font-display text-[1.1rem] font-bold leading-none tracking-[0.02em] text-white sm:text-[1.25rem] sm:tracking-[0.04em] lg:text-[1.4rem]">
              <span className="truncate">{cell.value}</span>
              {cell.copy ? <CopyButton label={cell.label} value={cell.value} /> : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function CopyButton({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      className="-my-1 grid size-6 shrink-0 place-items-center rounded text-mist transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mist"
      aria-label={copied ? `${label} copied` : `Copy ${label} ${value}`}
      title={copied ? "Copied" : `Copy ${label}`}
    >
      {copied ? (
        <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <Copy className="size-3.5" aria-hidden="true" />
      )}
    </button>
  );
}
