/**
 * /admin › Blog › Insights: daily readership, the articles people read and act
 * on, how the library spreads across topics, and each article's quality score.
 * Every article row opens it in the editor.
 */
import { BLOG_CATEGORIES, BLOG_PATH, type BlogPost } from "@/data/blog";
import { BarList, Columns, SegmentBar } from "./charts";
import { SERIES, VIZ, dayLabel } from "./chart-utils";

type Result = { views: number; seconds: number; reads: number; leads: number };

export function BlogInsights({
  posts,
  days,
  stats,
  scores,
  onOpen,
}: {
  posts: BlogPost[];
  days: { date: string; pages: Record<string, number> }[];
  stats: (post: BlogPost) => Result;
  scores: Map<string, number>;
  onOpen: (post: BlogPost) => void;
}) {
  const daily = days.map((day) => {
    let articles = 0;
    for (const [path, count] of Object.entries(day.pages))
      if (path.startsWith(`${BLOG_PATH}/`)) articles += count;
    return {
      label: dayLabel(day.date),
      title: new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      values: [articles, day.pages[BLOG_PATH] ?? 0],
    };
  });

  const ranked = posts
    .map((post) => ({ post, result: stats(post) }))
    .sort((a, b) => b.result.views - a.result.views)
    .slice(0, 6);

  // Five topic colours at most; the rest fold into "Other".
  const byCategory = BLOG_CATEGORIES.map((category) => ({
    label: category.label,
    value: posts.filter((post) => post.category === category.id).length,
  }))
    .filter((row) => row.value)
    .sort((a, b) => b.value - a.value);
  const topics = [
    ...byCategory.slice(0, 5).map((row, index) => ({ ...row, color: SERIES[index]! })),
    ...(byCategory.length > 5
      ? [
          {
            label: "Other",
            value: byCategory.slice(5).reduce((sum, row) => sum + row.value, 0),
            color: VIZ.slate,
          },
        ]
      : []),
  ];

  const quality = [...posts]
    .sort((a, b) => (scores.get(a.id) ?? 0) - (scores.get(b.id) ?? 0))
    .slice(0, 6);
  const tone = (score: number) =>
    score >= 80 ? VIZ.good : score >= 60 ? VIZ.warning : VIZ.critical;

  return (
    <div className="space-y-6 p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
      <section aria-label="Daily readership">
        <h3 className="mb-2 text-[0.72rem] font-semibold text-slate-500">
          Views per day, last {days.length} days
        </h3>
        <Columns
          label="Blog views per day"
          height={160}
          data={daily}
          series={[
            { name: "Articles", color: VIZ.brand },
            { name: "Blog page", color: VIZ.teal },
          ]}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section aria-label="Most read articles">
          <h3 className="mb-1.5 text-[0.72rem] font-semibold text-slate-500">Most read, 30 days</h3>
          <BarList
            empty="No article views yet"
            rows={ranked.map(({ post, result }) => ({
              key: post.id,
              label: post.title,
              value: result.views,
              hint: result.leads ? `${result.leads} lead${result.leads === 1 ? "" : "s"}` : "",
              onClick: () => onOpen(post),
            }))}
          />
        </section>
        <section aria-label="Quality scores">
          <h3 className="mb-1.5 text-[0.72rem] font-semibold text-slate-500">
            Quality score, lowest first
          </h3>
          <BarList
            max={100}
            empty="No articles yet"
            rows={quality.map((post) => {
              const score = scores.get(post.id) ?? 0;
              return {
                key: post.id,
                label: post.title,
                value: score,
                display: `${score}`,
                hint: score >= 80 ? "Strong" : score >= 60 ? "Fair" : "Needs work",
                color: tone(score),
                onClick: () => onOpen(post),
              };
            })}
          />
        </section>
      </div>

      <section aria-label="Articles by topic">
        <h3 className="mb-2 text-[0.72rem] font-semibold text-slate-500">Articles by topic</h3>
        <SegmentBar label="Articles by topic" parts={topics} />
      </section>
    </div>
  );
}
