/**
 * /admin › Licenses & Credentials: the compliance overview above the list.
 * One compact strip: how much of the record is verified and current, the
 * counts that need action (each opens the matching view), and a 12-month
 * renewal timeline. Click a month to list what renews then and open any of it.
 */
import { AlertTriangle, CalendarClock, CheckCircle2, Eye, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";

import {
  daysUntil,
  formatDate,
  isExpired,
  licensedStates,
  type AdminCredential,
} from "@/lib/credentials/model";
import { cn } from "@/lib/utils";
import { websiteState } from "./credentials-data";

type Alerts = {
  expired: AdminCredential[];
  expiring: AdminCredential[];
  unchecked: AdminCredential[];
};

const MONTHS = 12;

export function CredentialsOverview({
  items,
  alerts,
  today,
  onAttention,
  onOpen,
}: {
  /** Active (not removed) credentials. */
  items: AdminCredential[];
  alerts: Alerts;
  today: string;
  onAttention: () => void;
  onOpen: (item: AdminCredential) => void;
}) {
  const [month, setMonth] = useState<number | null>(null);

  const stats = useMemo(() => {
    const published = items.filter((item) => item.isPublished);
    const showing = items.filter((item) => websiteState(item, today).showing);
    const current = published.filter(
      (item) => item.private.verificationStatus === "verified" && !isExpired(item, today),
    );
    return {
      showing: showing.length,
      total: items.length,
      states: licensedStates(showing).length,
      health: published.length ? Math.round((current.length / published.length) * 100) : 100,
      current: current.length,
      published: published.length,
    };
  }, [items, today]);

  /** Index 0 = overdue, 1…12 = this month onward. */
  const buckets = useMemo(() => {
    const [year, mon] = today.split("-").map(Number) as [number, number];
    const list: { label: string; sub: string; items: AdminCredential[] }[] = [
      { label: "Overdue", sub: "", items: [] },
    ];
    for (let i = 0; i < MONTHS; i++) {
      const date = new Date(Date.UTC(year, mon - 1 + i, 1));
      list.push({
        label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
        sub: i === 0 || date.getUTCMonth() === 0 ? String(date.getUTCFullYear()) : "",
        items: [],
      });
    }
    for (const item of items) {
      if (!item.expirationDate) continue;
      if (isExpired(item, today)) {
        list[0]!.items.push(item);
        continue;
      }
      const [y, m] = item.expirationDate.split("-").map(Number) as [number, number];
      const offset = (y - year) * 12 + (m - mon);
      if (offset >= 0 && offset < MONTHS) list[offset + 1]!.items.push(item);
    }
    for (const bucket of list)
      bucket.items.sort((a, b) => (a.expirationDate ?? "").localeCompare(b.expirationDate ?? ""));
    return list;
  }, [items, today]);

  const peak = Math.max(1, ...buckets.map((bucket) => bucket.items.length));
  const renewing = buckets.slice(1).reduce((sum, bucket) => sum + bucket.items.length, 0);
  const chosen = month !== null ? buckets[month] : undefined;
  const healthTone =
    stats.health >= 90
      ? "text-emerald-700"
      : stats.health >= 70
        ? "text-amber-700"
        : "text-rose-700";
  const needs = alerts.expired.length + alerts.expiring.length + alerts.unchecked.length;

  return (
    <section
      aria-label="Compliance overview"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04)]"
    >
      <div className="grid divide-y divide-slate-100 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
        {/* Health + counts */}
        <div className="grid grid-cols-2 gap-px bg-slate-100 sm:grid-cols-4">
          <Stat
            icon={<ShieldCheck />}
            label="Verified & current"
            value={<span className={healthTone}>{stats.health}%</span>}
            hint={`${stats.current} of ${stats.published} published`}
            meter={stats.health}
          />
          <Stat
            icon={<Eye />}
            label="On the website"
            value={stats.showing}
            hint={
              stats.total - stats.showing
                ? `${stats.total - stats.showing} hidden`
                : `${stats.states} states licensed`
            }
          />
          <Stat
            icon={<CalendarClock />}
            label="Expire in 90 days"
            value={alerts.expiring.length + alerts.expired.length}
            hint={
              alerts.expired.length
                ? `${alerts.expired.length} already expired`
                : alerts.expiring[0]
                  ? `Next: ${alerts.expiring[0].shortLabel || alerts.expiring[0].name}`
                  : "Nothing due soon"
            }
            tone={alerts.expired.length ? "red" : alerts.expiring.length ? "amber" : "default"}
            onClick={alerts.expired.length + alerts.expiring.length ? onAttention : undefined}
          />
          <Stat
            icon={needs ? <AlertTriangle /> : <CheckCircle2 />}
            label="Not checked yet"
            value={alerts.unchecked.length}
            hint={alerts.unchecked.length ? "Confirm with the issuer" : "All confirmed"}
            tone={alerts.unchecked.length ? "amber" : "default"}
            onClick={alerts.unchecked.length ? onAttention : undefined}
          />
        </div>

        {/* Renewal timeline */}
        <div className="min-w-0 px-4 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[0.75rem] font-medium text-slate-500">Renewals, next 12 months</p>
            <p className="text-[0.72rem] tabular-nums text-slate-400">
              {renewing} renewal{renewing === 1 ? "" : "s"}
            </p>
          </div>
          <ol className="mt-2 grid grid-cols-[repeat(13,minmax(0,1fr))] items-end gap-1">
            {buckets.map((bucket, index) => {
              const count = bucket.items.length;
              const overdue = index === 0;
              const soon = index >= 1 && index <= 3;
              const selected = month === index;
              return (
                <li key={`${bucket.label}-${index}`} className="min-w-0">
                  <button
                    type="button"
                    disabled={!count}
                    aria-pressed={selected}
                    aria-label={`${overdue ? "Overdue" : `${bucket.label} ${bucket.sub}`}: ${count} credential${count === 1 ? "" : "s"}`}
                    onClick={() => setMonth(selected ? null : index)}
                    className={cn(
                      "group flex w-full flex-col items-center gap-1 rounded-md pt-1 transition-colors",
                      count ? "hover:bg-slate-50" : "cursor-default",
                      selected && "bg-slate-100",
                    )}
                  >
                    <span className="text-[0.66rem] font-semibold tabular-nums text-slate-600">
                      {count || ""}
                    </span>
                    <span className="flex h-9 w-full items-end justify-center">
                      <span
                        className={cn(
                          "w-[70%] max-w-6 rounded-t-[3px] transition-[height]",
                          !count
                            ? "h-[3px] bg-slate-200"
                            : overdue
                              ? "bg-rose-500"
                              : soon
                                ? "bg-amber-400"
                                : "bg-brand/70 group-hover:bg-brand",
                        )}
                        style={
                          count ? { height: `${Math.max(18, (count / peak) * 100)}%` } : undefined
                        }
                      />
                    </span>
                    <span
                      className={cn(
                        "w-full truncate text-center text-[0.64rem] leading-tight",
                        overdue ? "font-medium text-rose-700" : "text-slate-500",
                      )}
                    >
                      {overdue ? "Late" : bucket.label}
                      <span className="block h-3 text-[0.58rem] text-slate-400">{bucket.sub}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {chosen && chosen.items.length ? (
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
          <p className="text-[0.74rem] font-medium text-slate-600">
            {month === 0 ? "Expired" : `Renewing in ${chosen.label} ${chosen.sub}`.trim()}
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {chosen.items.map((item) => {
              const days = item.expirationDate ? daysUntil(item.expirationDate, today) : 0;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(item)}
                    className="inline-flex min-h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-[0.78rem] text-slate-700 hover:border-brand hover:text-brand-ink"
                  >
                    <span className="font-medium">{item.shortLabel || item.name}</span>
                    <span
                      className={cn(
                        "tabular-nums",
                        days < 0
                          ? "text-rose-700"
                          : days <= 90
                            ? "text-amber-700"
                            : "text-slate-400",
                      )}
                    >
                      {formatDate(item.expirationDate, "short")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
  tone = "default",
  meter,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  hint: string;
  tone?: "default" | "amber" | "red";
  meter?: number;
  onClick?: (() => void) | undefined;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex items-center gap-1.5 text-[0.72rem] font-medium [&_svg]:size-3.5",
          tone === "red" ? "text-rose-700" : tone === "amber" ? "text-amber-700" : "text-slate-500",
        )}
      >
        {icon}
        {label}
      </span>
      <span
        className={cn(
          "mt-1 block text-[1.45rem] font-semibold leading-none tabular-nums tracking-tight",
          tone === "red" ? "text-rose-700" : tone === "amber" ? "text-amber-800" : "text-slate-900",
        )}
      >
        {value}
      </span>
      {meter !== undefined ? (
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100">
          <span
            className={cn(
              "block h-full rounded-full",
              meter >= 90 ? "bg-emerald-500" : meter >= 70 ? "bg-amber-400" : "bg-rose-500",
            )}
            style={{ width: `${meter}%` }}
          />
        </span>
      ) : null}
      <span className="mt-1 block truncate text-[0.7rem] text-slate-500">{hint}</span>
    </>
  );
  const className =
    "flex min-w-0 flex-col items-stretch justify-start bg-white px-3.5 py-3 text-left";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(className, "transition-colors hover:bg-slate-50 focus-visible:bg-slate-50")}
    >
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}
