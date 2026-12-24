/**
 * /admin › Careers › Hiring insights: how applicants move through the
 * pipeline, how many arrive each week, and which listings turn views into
 * applications. Built from the same careers data as the other tabs.
 */
import { useMemo } from "react";

import { APPLICATION_STAGES, type Application, type Job } from "@/data/careers";
import { BarList, Columns, Funnel, Gauge, SegmentBar } from "./charts";
import { VIZ, countByDay, lastDays } from "./chart-utils";
import { Panel } from "./kit";

const WEEKS = 12;
/** Order of the open pipeline; a later stage means every earlier one was passed. */
const ORDER = ["new", "reviewing", "screen", "interview", "offer", "hired"] as const;

export function CareersInsights({
  jobs,
  applications,
  views,
  onApplicants,
}: {
  jobs: Job[];
  applications: Application[];
  views: Record<string, number>;
  onApplicants: (jobId: string) => void;
}) {
  const real = useMemo(() => applications.filter((item) => !item.spam), [applications]);

  /**
   * The furthest open stage each applicant reached: their current stage, or for
   * a closed one the furthest stage named in their history ("In review → Offer").
   */
  const furthest = useMemo(() => {
    const byLabel = new Map<string, number>(
      APPLICATION_STAGES.map((stage) => [
        stage.label,
        ORDER.indexOf(stage.id as (typeof ORDER)[number]),
      ]),
    );
    return real.map((item) => {
      let best = ORDER.indexOf(item.stage as (typeof ORDER)[number]);
      for (const event of item.history ?? []) {
        if (event.kind !== "stage") continue;
        for (const part of event.text.split("→"))
          best = Math.max(best, byLabel.get(part.trim()) ?? -1);
      }
      return Math.max(0, best);
    });
  }, [real]);
  const reached = (stage: (typeof ORDER)[number]) =>
    furthest.filter((at) => at >= ORDER.indexOf(stage)).length;

  const weeks = useMemo(() => {
    const days = lastDays(WEEKS * 7);
    const counts = countByDay(real, (item) => item.createdAt, days);
    return Array.from({ length: WEEKS }, (_, week) => {
      const start = new Date(`${days[week * 7]}T12:00:00`);
      return {
        label: start.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        title: `Week of ${start.toLocaleDateString(undefined, { month: "long", day: "numeric" })}`,
        values: [counts.slice(week * 7, week * 7 + 7).reduce((sum, n) => sum + n, 0)],
      };
    });
  }, [real]);

  const listings = jobs
    .map((job) => {
      const count = real.filter((item) => item.jobId === job.id).length;
      const seen = views[`/careers/${job.slug}`] ?? 0;
      return { job, count, seen };
    })
    .filter((row) => row.count || row.seen)
    .sort((a, b) => b.count - a.count || b.seen - a.seen)
    .slice(0, 6);

  const totalViews = Object.values(views).reduce((sum, n) => sum + n, 0);
  const hired = real.filter((item) => item.stage === "hired").length;
  const decided = real.filter((item) =>
    APPLICATION_STAGES.some((stage) => stage.id === item.stage && stage.closed),
  ).length;
  const stageColor: Record<string, string> = {
    new: VIZ.brand,
    reviewing: VIZ.violet,
    screen: VIZ.teal,
    interview: VIZ.brass,
    offer: VIZ.coral,
    hired: VIZ.good,
    declined: VIZ.slate,
    withdrawn: "#dde2ea",
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-12">
      <div className="grid gap-4 lg:col-span-7">
        <Panel
          title="Where applicants are now"
          subtitle={`${real.length} applicant${real.length === 1 ? "" : "s"} in all`}
        >
          <SegmentBar
            label="Applicants by stage"
            parts={APPLICATION_STAGES.map((stage) => ({
              label: stage.label,
              value: real.filter((item) => item.stage === stage.id).length,
              color: stageColor[stage.id] ?? VIZ.slate,
            }))}
          />
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="mb-2 text-[0.72rem] font-semibold text-slate-500">
              How far applicants get
            </h3>
            <Funnel
              stages={[
                { label: "Applied", value: real.length },
                { label: "Reviewed", value: reached("reviewing") },
                { label: "Phone screen", value: reached("screen") },
                { label: "Interview", value: reached("interview") },
                { label: "Offer", value: reached("offer") },
                { label: "Hired", value: hired },
              ]}
            />
          </div>
        </Panel>
        <Panel title="Applications per week" subtitle={`Last ${WEEKS} weeks`}>
          <Columns
            label="Applications per week"
            height={170}
            data={weeks}
            series={[{ name: "Applications", color: VIZ.brand }]}
          />
        </Panel>
      </div>
      <div className="grid gap-4 lg:col-span-5">
        <Panel title="Hiring health" subtitle="All time">
          <div className="grid grid-cols-2 gap-2">
            <Gauge
              size={104}
              value={real.length ? decided / real.length : 0}
              label="Applicants answered"
              detail={`${decided} of ${real.length} decided`}
              color={VIZ.brand}
            />
            <Gauge
              size={104}
              value={totalViews ? Math.min(1, real.length / totalViews) : 0}
              label="Views to applications"
              detail={`${real.length} from ${totalViews.toLocaleString()} views (30 days)`}
              color={VIZ.teal}
            />
          </div>
        </Panel>
        <Panel title="Listings" subtitle="Applicants, with views in 30 days">
          <BarList
            empty="No listing has views or applicants yet"
            rows={listings.map(({ job, count, seen }) => ({
              key: job.id,
              label: job.title,
              value: count,
              hint: `${seen.toLocaleString()} views`,
              onClick: () => onApplicants(job.id),
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}
