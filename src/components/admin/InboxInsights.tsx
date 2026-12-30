/**
 * /admin › Leads: the right-hand pane before a lead is opened. The pipeline
 * at a glance (how many leads sit in each stage), the last eight weeks of
 * leads, what people ask about and how they found the site. Every row filters
 * the list.
 */
import { useMemo } from "react";

import { SUBMISSION_TAGS, type Submission } from "@/data/admin";
import { LEAD_STAGES, followUp, leadStage, type LeadStage } from "@/data/leads";
import { BarList, Columns, Heatmap, SegmentBar } from "./charts";
import { VIZ, countByDay, lastDays } from "./chart-utils";
import { Panel } from "./kit";
import { STAGE_COLOR } from "./lead-ui";

const WEEKS = 8;

export function InboxInsights({
  submissions,
  onView,
  onSearch,
}: {
  submissions: Submission[];
  onView: (view: "all" | LeadStage | "follow" | "emergency") => void;
  onSearch: (query: string) => void;
}) {
  const real = useMemo(() => submissions.filter((item) => !item.spam), [submissions]);
  const spam = submissions.length - real.length;

  const weeks = useMemo(() => {
    const days = lastDays(WEEKS * 7);
    const counts = countByDay(real, (item) => item.createdAt, days);
    const emergency = countByDay(
      real.filter((item) => item.tags?.includes("emergency")),
      (item) => item.createdAt,
      days,
    );
    return Array.from({ length: WEEKS }, (_, week) => {
      const slice = days.slice(week * 7, week * 7 + 7);
      const start = new Date(`${slice[0]}T12:00:00`);
      const sum = (list: number[]) =>
        list.slice(week * 7, week * 7 + 7).reduce((total, n) => total + n, 0);
      const all = sum(counts);
      const urgent = sum(emergency);
      return {
        label: start.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        title: `Week of ${start.toLocaleDateString(undefined, { month: "long", day: "numeric" })}`,
        values: [all - urgent, urgent],
      };
    });
  }, [real]);

  const heat = useMemo(() => {
    const days = lastDays(26 * 7);
    const counts = countByDay(real, (item) => item.createdAt, days);
    return days.map((date, index) => ({ date, value: counts[index] ?? 0 }));
  }, [real]);

  const tally = (pick: (item: Submission) => string | undefined) => {
    const map = new Map<string, number>();
    for (const item of real) {
      const key = pick(item)?.trim();
      if (key) map.set(key, (map.get(key) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  };
  const interests = tally((item) => item.fields.interest);
  const sources = tally((item) => item.context?.source);

  const inStage = (id: LeadStage) => real.filter((item) => leadStage(item) === id).length;
  const waiting = real.filter((item) => followUp(item)).length;
  const recent = weeks
    .slice(-4)
    .reduce((sum, week) => sum + (week.values[0] ?? 0) + (week.values[1] ?? 0), 0);
  const tagged = (Object.keys(SUBMISSION_TAGS) as (keyof typeof SUBMISSION_TAGS)[])
    .map((tag) => ({ tag, count: real.filter((item) => item.tags?.includes(tag)).length }))
    .filter((row) => row.count);

  return (
    <Panel
      fill
      className="hidden lg:flex"
      title="Leads at a glance"
      subtitle={`${real.length} lead${real.length === 1 ? "" : "s"} in all · ${recent} in the last 4 weeks${spam ? ` · ${spam} caught as spam` : ""}`}
    >
      <div className="space-y-6">
        <section aria-label="Where the leads stand">
          <SegmentBar
            label="Leads by stage"
            parts={LEAD_STAGES.map((stage) => ({
              label: stage.label,
              value: inStage(stage.id),
              color: STAGE_COLOR[stage.id],
            }))}
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(
              [
                ["new", `New · ${inStage("new")}`],
                ...(waiting ? ([["follow", `Need a follow-up · ${waiting}`]] as const) : []),
                ["quoted", `Quoted · ${inStage("quoted")}`],
              ] as const
            ).map(([id, text]) => (
              <button
                key={id}
                type="button"
                onClick={() => onView(id)}
                className="lux-key rounded-full px-3 py-1 text-[0.72rem] font-semibold text-brand transition hover:text-brand-ink"
              >
                {text}
              </button>
            ))}
            {tagged.map((row) => (
              <button
                key={row.tag}
                type="button"
                onClick={() =>
                  row.tag === "emergency" ? onView("emergency") : onSearch(SUBMISSION_TAGS[row.tag])
                }
                className="lux-key rounded-full px-3 py-1 text-[0.72rem] font-semibold text-slate-600 transition hover:text-brand-ink"
              >
                {SUBMISSION_TAGS[row.tag]} · {row.count}
              </button>
            ))}
          </div>
        </section>

        <section aria-label="Leads per week">
          <h3 className="mb-2 text-[0.72rem] font-semibold text-slate-500">
            Leads per week, last {WEEKS} weeks
          </h3>
          <Columns
            label="Leads per week"
            height={150}
            data={weeks}
            series={[
              { name: "Standard", color: VIZ.brand },
              { name: "Emergency", color: VIZ.coral },
            ]}
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <section aria-label="What people ask about">
            <h3 className="mb-1.5 text-[0.72rem] font-semibold text-slate-500">What they need</h3>
            <BarList
              empty="No leads yet"
              rows={interests.map(([key, value]) => ({
                key,
                label: key,
                value,
                onClick: () => onSearch(key),
              }))}
            />
          </section>
          <section aria-label="How they found you">
            <h3 className="mb-1.5 text-[0.72rem] font-semibold text-slate-500">
              How they found you
            </h3>
            <BarList
              color={VIZ.teal}
              empty="No visit data yet"
              rows={sources.map(([key, value]) => ({
                key,
                label: key,
                value,
                onClick: () => onSearch(key),
              }))}
            />
          </section>
        </div>

        <section aria-label="Daily activity">
          <h3 className="mb-2 text-[0.72rem] font-semibold text-slate-500">
            Daily activity, last 6 months
          </h3>
          <Heatmap days={heat} label="Leads per day" unit="leads" />
        </section>
      </div>
    </Panel>
  );
}
