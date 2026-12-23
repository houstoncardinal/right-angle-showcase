/**
 * Building blocks for showing credentials. Every one reads live records
 * (see ./context) and renders nothing when it has nothing to show, so empty
 * sections disappear instead of leaving gaps.
 */
import {
  Award,
  BadgeCheck,
  Biohazard,
  Building2,
  Copy,
  FileBadge,
  GraduationCap,
  HardHat,
  Hash,
  HeartPulse,
  IdCard,
  Landmark,
  Leaf,
  LifeBuoy,
  Lock,
  MapPin,
  ScrollText,
  ShieldCheck,
  Siren,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState, type ElementType } from "react";

import { ArrowUpRight, Check } from "@/components/site/icons";
import {
  CATEGORY_LABELS,
  fillText,
  formatDate,
  groupByState,
  isRegistration,
  label,
  shownNumber,
  type PublicCredential,
} from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { useCredentials } from "./context";

type Tone = "light" | "dark";

/* ----------------------------------------------------------------- Icons -- */

const ICON_MAP: Record<string, LucideIcon> = {
  "shield-check": ShieldCheck,
  "badge-check": BadgeCheck,
  landmark: Landmark,
  building: Building2,
  "hard-hat": HardHat,
  "file-badge": FileBadge,
  "id-card": IdCard,
  lock: Lock,
  biohazard: Biohazard,
  "heart-pulse": HeartPulse,
  siren: Siren,
  "life-buoy": LifeBuoy,
  truck: Truck,
  leaf: Leaf,
  hash: Hash,
  users: Users,
  award: Award,
  "graduation-cap": GraduationCap,
  scroll: ScrollText,
  "map-pin": MapPin,
};

export function CredentialIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] ?? BadgeCheck;
  return <Icon className={className} aria-hidden="true" />;
}

/* ---------------------------------------------------------- Small parts -- */

/** The number with a copy button (UEI, CAGE, license numbers). */
export function CopyValue({
  value,
  label: name,
  tone = "light",
  className,
}: {
  value: string;
  label: string;
  tone?: Tone;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          });
        }}
        className={cn(
          "-my-1 grid size-7 shrink-0 place-items-center rounded transition-colors focus-visible:outline-none focus-visible:ring-2",
          tone === "dark"
            ? "text-mist hover:bg-white/10 hover:text-white focus-visible:ring-mist"
            : "text-brand/70 hover:bg-mist-soft hover:text-brand focus-visible:ring-brand",
        )}
        aria-label={copied ? `${name} copied` : `Copy ${name} ${value}`}
        title={copied ? "Copied" : `Copy ${name}`}
      >
        {copied ? (
          <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? `${name} copied` : ""}
      </span>
    </span>
  );
}

/** "Valid through April 30, 2028", only when the record says to show it. */
export function ExpiryNote({ item, className }: { item: PublicCredential; className?: string }) {
  if (!item.showExpiration || !item.expirationDate) return null;
  return <span className={className}>Valid through {formatDate(item.expirationDate)}</span>;
}

/** A live count (never invented). Renders nothing when the count is zero. */
export function CredentialStat({
  value,
  label: text,
  tone = "light",
  className,
}: {
  value: number;
  label: string;
  tone?: Tone;
  className?: string;
}) {
  if (!value) return null;
  return (
    <div className={className}>
      <dt className="sr-only">{text}</dt>
      <dd
        className={cn(
          "font-display text-[2.6rem] font-bold leading-none tabular-nums sm:text-[3rem]",
          tone === "dark" ? "text-white" : "text-brand-ink",
        )}
      >
        {value}
      </dd>
      <dd
        className={cn(
          "mt-2 text-[0.92rem] leading-snug",
          tone === "dark" ? "text-on-dark-muted" : "text-muted-foreground",
        )}
      >
        {text}
      </dd>
    </div>
  );
}

/**
 * Site copy with {{tokens}} filled from live records. Sentences whose
 * credential isn't live are dropped; nothing renders when none are left.
 */
export function CredentialText({
  text,
  as: Tag = "p",
  className,
}: {
  text: string;
  as?: ElementType;
  className?: string;
}) {
  const { phrases } = useCredentials();
  const filled = fillText(text, phrases);
  if (!filled) return null;
  return <Tag className={className}>{filled}</Tag>;
}

/* ----------------------------------------------------------------- Lists -- */

/** Name, number (with copy) and issuer for each credential. */
export function CredentialList({
  items,
  tone = "light",
  className,
}: {
  items: PublicCredential[];
  tone?: Tone;
  className?: string;
}) {
  if (!items.length) return null;
  const dark = tone === "dark";
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {items.map((item) => {
        const number = shownNumber(item);
        return (
          <li
            key={item.id}
            className={cn(
              "flex gap-3.5 rounded-lg border p-4",
              dark ? "border-white/12 bg-white/[0.04]" : "border-border bg-card",
            )}
          >
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-md",
                dark ? "bg-white/10 text-mist" : "bg-mist-soft text-brand",
              )}
            >
              <CredentialIcon name={item.icon} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "font-display text-[1.05rem] font-bold uppercase leading-tight tracking-[0.03em]",
                  dark ? "text-white" : "text-brand-ink",
                )}
              >
                {item.name}
              </p>
              {number ? (
                <p
                  className={cn(
                    "mt-1 font-display text-[1rem] font-semibold tracking-[0.04em]",
                    dark ? "text-on-dark" : "text-brand-ink",
                  )}
                >
                  <CopyValue value={number} label={label(item)} tone={tone} />
                </p>
              ) : null}
              {item.issuer || item.description ? (
                <p
                  className={cn(
                    "mt-1 text-[0.92rem] leading-snug",
                    dark ? "text-on-dark-muted" : "text-muted-foreground",
                  )}
                >
                  {item.issuer || item.description}
                </p>
              ) : null}
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[0.88rem]">
                <ExpiryNote
                  item={item}
                  className={dark ? "text-on-dark-muted" : "text-muted-foreground"}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Logos for memberships and credentials that have one. */
export function CredentialBadgeStrip({
  items,
  className,
  tileClassName,
}: {
  items: PublicCredential[];
  className?: string;
  tileClassName?: string;
}) {
  const withLogos = items.filter((item) => item.logoUrl);
  if (!withLogos.length) return null;
  return (
    <ul
      className={cn("grid grid-cols-2 gap-2.5 sm:grid-cols-4", className)}
      aria-label="Credential and membership logos"
    >
      {withLogos.map((item) => (
        <li
          key={item.id}
          className={cn(
            "flex h-16 items-center justify-center rounded-md border border-border bg-white px-3",
            tileClassName,
          )}
          title={item.name}
        >
          <img
            src={item.logoUrl}
            alt={item.logoAlt || item.name}
            loading="lazy"
            decoding="async"
            className="max-h-10 w-auto max-w-full object-contain"
          />
        </li>
      ))}
    </ul>
  );
}

/** Contractor licenses and registrations, grouped by state. */
export function LicenseTable({
  items,
  tone = "light",
  className,
}: {
  items: PublicCredential[];
  tone?: Tone;
  className?: string;
}) {
  if (!items.length) return null;
  const dark = tone === "dark";
  const groups = groupByState(items);
  return (
    <div className={cn("space-y-6", className)}>
      {groups.map((group) => (
        <section key={group.state} aria-label={group.state}>
          <h4
            className={cn(
              "flex items-center gap-2 font-display text-[0.88rem] font-semibold uppercase tracking-[0.2em]",
              dark ? "text-mist" : "text-brand",
            )}
          >
            <MapPin className="size-3.5" aria-hidden="true" />
            {group.state}
          </h4>
          <ul
            className={cn(
              "mt-2.5 divide-y overflow-hidden rounded-lg border",
              dark ? "divide-white/10 border-white/12" : "divide-border border-border bg-card",
            )}
          >
            {group.items.map((item) => {
              const number = shownNumber(item);
              const kind =
                item.category === "contractor_license"
                  ? isRegistration(item)
                    ? "Registration"
                    : "License"
                  : null;
              return (
                <li
                  key={item.id}
                  className="grid gap-x-6 gap-y-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:px-5"
                >
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "font-semibold leading-snug",
                        dark ? "text-white" : "text-brand-ink",
                      )}
                    >
                      {item.name}
                    </p>
                    {item.issuer ? (
                      <p
                        className={cn(
                          "mt-0.5 text-[0.92rem] leading-snug",
                          dark ? "text-on-dark-muted" : "text-muted-foreground",
                        )}
                      >
                        {item.issuer}
                      </p>
                    ) : null}
                    {item.classifications.length ? (
                      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Classifications">
                        {item.classifications.map((classification) => (
                          <li
                            key={classification}
                            className={cn(
                              "rounded px-2 py-0.5 text-[0.86rem] font-medium",
                              dark ? "bg-white/10 text-on-dark" : "bg-tint text-brand-ink",
                            )}
                          >
                            {classification}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-1 sm:items-end sm:text-right">
                    {number ? (
                      <p
                        className={cn(
                          "font-display text-[1.05rem] font-bold tracking-[0.04em]",
                          dark ? "text-white" : "text-brand-ink",
                        )}
                      >
                        {kind ? (
                          <span
                            className={cn(
                              "mr-2 text-[0.78rem] font-semibold uppercase tracking-[0.16em]",
                              dark ? "text-mist" : "text-muted-foreground",
                            )}
                          >
                            {kind}
                          </span>
                        ) : null}
                        <CopyValue value={number} label={`${item.name} number`} tone={tone} />
                      </p>
                    ) : null}
                    <ExpiryNote
                      item={item}
                      className={cn(
                        "text-[0.88rem]",
                        dark ? "text-on-dark-muted" : "text-muted-foreground",
                      )}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** NAICS codes with their titles. */
export function NaicsList({
  items,
  tone = "light",
  className,
}: {
  items: PublicCredential[];
  tone?: Tone;
  className?: string;
}) {
  if (!items.length) return null;
  const dark = tone === "dark";
  return (
    <ul className={cn("grid gap-x-8 sm:grid-cols-2", className)}>
      {items.map((item) => (
        <li
          key={item.id}
          className={cn(
            "flex items-baseline gap-4 border-b py-2.5",
            dark ? "border-white/10" : "border-border",
          )}
        >
          <span
            className={cn(
              "w-16 shrink-0 font-display text-[1.05rem] font-bold tabular-nums tracking-[0.04em]",
              dark ? "text-white" : "text-brand-ink",
            )}
          >
            {item.number}
          </span>
          <span
            className={cn("text-[1.04rem] leading-snug", dark ? "text-on-dark" : "text-foreground")}
          >
            {item.name}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Identifier tiles (UEI, CAGE, SAM…): label over value, numbers copyable. */
export function RegistrationNumbers({
  items,
  tone = "light",
  className,
}: {
  items: PublicCredential[];
  tone?: Tone;
  className?: string;
}) {
  if (!items.length) return null;
  const dark = tone === "dark";
  return (
    <dl className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((item) => {
        const number = shownNumber(item);
        return (
          <div
            key={item.id}
            className={cn(
              "flex min-w-0 flex-col rounded-lg border px-4 py-3.5",
              dark ? "border-white/12 bg-white/[0.04]" : "border-border bg-card",
            )}
          >
            <dt
              className={cn(
                "flex items-center gap-2 font-display text-[0.82rem] font-semibold uppercase tracking-[0.18em]",
                dark ? "text-mist" : "text-muted-foreground",
              )}
            >
              <CredentialIcon name={item.icon} className="size-3.5" />
              {number ? label(item) : item.issuer || CATEGORY_LABELS[item.category].one}
            </dt>
            <dd
              className={cn(
                "mt-1.5 font-display text-[1.2rem] font-bold leading-tight tracking-[0.03em]",
                dark ? "text-white" : "text-brand-ink",
              )}
            >
              {number ? <CopyValue value={number} label={label(item)} tone={tone} /> : item.name}
            </dd>
            {number && item.name !== label(item) ? (
              <dd
                className={cn(
                  "mt-1 text-[0.92rem] leading-snug",
                  dark ? "text-on-dark-muted" : "text-muted-foreground",
                )}
              >
                {item.name}
              </dd>
            ) : null}
            <dd className="mt-auto flex flex-wrap items-center gap-x-4 pt-1 text-[0.88rem]">
              <ExpiryNote
                item={item}
                className={dark ? "text-on-dark-muted" : "text-muted-foreground"}
              />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
