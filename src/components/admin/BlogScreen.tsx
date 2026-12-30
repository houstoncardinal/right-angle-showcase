/**
 * /admin › Blog: every article with its status, quality score and results
 * (views, read time, leads), templates and topic ideas to start the next one,
 * and the full-screen editor (./BlogEditor).
 */
import { useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  ClipboardCheck,
  Clock3,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  HardHat,
  Lightbulb,
  ListChecks,
  Megaphone,
  MessageCircleQuestion,
  MousePointerClick,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  BLOG_CATEGORIES,
  BLOG_PATH,
  categoryLabel,
  isLivePost,
  isScheduled,
  postDate,
  postPath,
  serviceLink,
  type BlogCategory,
  type BlogPost,
  type PostInput,
} from "@/data/blog";
import { analyzePost } from "@/lib/blog-format";
import { cn } from "@/lib/utils";
import { BlogInsights } from "./BlogInsights";
import { useBlog, useDeletePost, useDuplicatePost, useSetPostStatus } from "./blog-data";
import { BlogEditor } from "./BlogEditor";
import { BLOG_TEMPLATES, type BlogTemplate } from "./blog-templates";
import {
  Button,
  Drawer,
  DrawerFooter,
  Empty,
  Field,
  FormSection,
  Fill,
  Kpi,
  KpiRow,
  Loading,
  PageHeader,
  Panel,
  Pill,
  Screen,
  Segmented,
  Tabs,
  inputClass,
  useAnalytics,
} from "./kit";

type Filter = "all" | "live" | "scheduled" | "draft" | "insights";

/** Articles prospects search for, mapped to the service each one sells. */
const IDEAS: { title: string; keyword: string; category: BlogCategory; related: string[] }[] = [
  {
    title: "Preventive vs. Reactive Maintenance: What Downtime Really Costs Industrial Facilities",
    keyword: "preventive maintenance program",
    category: "facility-operations",
    related: ["/capabilities/operations-maintenance", "/markets/commercial-industrial"],
  },
  {
    title: "Confined Space Rescue: What OSHA Requires and How to Staff It",
    keyword: "confined space rescue services",
    category: "safety-compliance",
    related: ["/divisions/safety"],
  },
  {
    title: "Industrial Stormwater Compliance: A Practical Guide for Facility Managers",
    keyword: "industrial stormwater compliance",
    category: "water-infrastructure",
    related: ["/capabilities/stormwater-water-systems", "/markets/sustainability"],
  },
  {
    title: "Tenant Improvements in an Occupied Building: How to Keep Operations Running",
    keyword: "tenant improvement contractor",
    category: "construction",
    related: ["/capabilities/construction-renovation"],
  },
  {
    title: "Supporting Remote and OCONUS Sites: Logistics Lessons From the Field",
    keyword: "OCONUS facility support",
    category: "government",
    related: ["/capabilities/expeditionary-oconus-support", "/markets/federal-defense"],
  },
  {
    title: "Multi-Site Facility Programs: How to Standardize Work Across Every Location",
    keyword: "multi-site facility program management",
    category: "facility-operations",
    related: ["/capabilities/program-project-management"],
  },
  {
    title: "Underground Utility Repairs Without Shutting Down Your Campus",
    keyword: "underground utility repair",
    category: "water-infrastructure",
    related: ["/capabilities/civil-utility-infrastructure", "/markets/infrastructure"],
  },
  {
    title: "Facility Support Services: What to Outsource and What to Keep In-House",
    keyword: "facility support services",
    category: "facility-operations",
    related: ["/capabilities/facility-support-services"],
  },
  {
    title: "Storm Readiness for Critical Facilities: A Pre-Season Checklist",
    keyword: "storm preparedness for facilities",
    category: "emergency-response",
    related: ["/capabilities/emergency-response"],
  },
  {
    title: "Distribution Center Maintenance During Peak Season",
    keyword: "distribution center maintenance",
    category: "facility-operations",
    related: ["/markets/commercial-industrial", "/capabilities/operations-maintenance"],
  },
  {
    title: "Industrial Water Reuse: Where Owners Should Start",
    keyword: "industrial water reuse",
    category: "sustainability",
    related: ["/markets/sustainability", "/divisions/sustainables"],
  },
  {
    title: "What Prime Contractors Look for in a Federal Subcontractor",
    keyword: "federal subcontractor",
    category: "government",
    related: ["/markets/federal-defense"],
  },
];

const STARTER = `Open with the problem your reader faces, in their words, and why it matters now. Two or three short sentences.

:::takeaways Key takeaways
- The single most important point
- A second point a busy reader should remember
- The action you recommend
:::

## Why this matters

Explain the risk or cost of getting it wrong.

## What good looks like

Describe the approach that works, step by step.

## Common mistakes to avoid

- Mistake and why it hurts
- Mistake and why it hurts

## A practical checklist

- [ ] First thing to check
- [ ] Second thing to check

[[cta]]

## How RAS helps

Connect the advice to the RAS service that delivers it, with a link.

## Next steps

Close with a clear invitation to talk to the team.
`;

export function BlogScreen({ startNew = false }: { startNew?: boolean }) {
  const { data, isLoading } = useBlog();
  const analytics = useAnalytics(30);
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<BlogPost | "new" | null>(null);
  const [seed, setSeed] = useState<Partial<PostInput> | null>(null);
  const [session, setSession] = useState(0);
  const [choosing, setChoosing] = useState(startNew);
  const [startFrom, setStartFrom] = useState<"templates" | "ideas">("templates");
  const setStatus = useSetPostStatus();
  const duplicate = useDuplicatePost();
  const remove = useDeletePost();

  const posts = data?.posts ?? [];
  const now = Date.now();

  /** Per-article results over the last 30 days. */
  const results = useMemo(() => {
    const days = analytics.data?.current ?? [];
    const out = new Map<string, { views: number; seconds: number; reads: number; leads: number }>();
    const row = (path: string) => {
      let found = out.get(path);
      if (!found) out.set(path, (found = { views: 0, seconds: 0, reads: 0, leads: 0 }));
      return found;
    };
    for (const day of days) {
      for (const [path, views] of Object.entries(day.pages))
        if (path.startsWith(`${BLOG_PATH}/`)) row(path).views += views;
      for (const [path, engagement] of Object.entries(day.engagement ?? {}))
        if (path.startsWith(`${BLOG_PATH}/`)) {
          row(path).seconds += engagement.seconds;
          row(path).reads += engagement.n;
        }
      for (const click of [...(day.contacts ?? []), ...(day.requests ?? [])])
        if (
          click.path.startsWith(`${BLOG_PATH}/`) &&
          (click.kind !== "request" || click.event === "request_service")
        )
          row(click.path).leads++;
    }
    return out;
  }, [analytics.data]);

  const stats = (post: BlogPost) =>
    [postPath(post), ...(post.previousSlugs ?? []).map((slug) => `${BLOG_PATH}/${slug}`)].reduce(
      (sum, path) => {
        const found = results.get(path);
        return found
          ? {
              views: sum.views + found.views,
              seconds: sum.seconds + found.seconds,
              reads: sum.reads + found.reads,
              leads: sum.leads + found.leads,
            }
          : sum;
      },
      { views: 0, seconds: 0, reads: 0, leads: 0 },
    );

  const scores = useMemo(
    () => new Map(posts.map((post) => [post.id, analyzePost(post).score])),
    [posts],
  );
  const live = posts.filter((post) => isLivePost(post, now));
  const scheduled = posts.filter((post) => isScheduled(post, now));
  const drafts = posts.filter((post) => post.status === "draft");
  const totals = [...results.values()].reduce(
    (sum, item) => ({
      views: sum.views + item.views,
      seconds: sum.seconds + item.seconds,
      reads: sum.reads + item.reads,
      leads: sum.leads + item.leads,
    }),
    { views: 0, seconds: 0, reads: 0, leads: 0 },
  );
  const indexViews = (analytics.data?.current ?? []).reduce(
    (sum, day) => sum + (day.pages[BLOG_PATH] ?? 0),
    0,
  );

  const shown = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return posts
      .filter((post) =>
        filter === "live"
          ? isLivePost(post, now)
          : filter === "scheduled"
            ? isScheduled(post, now)
            : filter === "draft"
              ? post.status === "draft"
              : true,
      )
      .filter((post) =>
        terms.every((term) =>
          `${post.title} ${post.slug} ${categoryLabel(post.category)} ${post.tags.join(" ")}`
            .toLowerCase()
            .includes(term),
        ),
      );
  }, [posts, filter, query, now]);

  const covered = new Set(posts.flatMap((post) => post.related));
  const ideas = IDEAS.filter(
    (idea) => !posts.some((post) => post.title.toLowerCase() === idea.title.toLowerCase()),
  )
    .map((idea) => ({ ...idea, gap: idea.related.filter((path) => !covered.has(path)).length }))
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 6);

  const open = (target: BlogPost | "new", template: Partial<PostInput> | null = null) => {
    setSeed(template);
    setSession((value) => value + 1);
    setEditing(target);
  };

  const startIdea = (idea: (typeof IDEAS)[number]) =>
    open("new", {
      title: idea.title,
      category: idea.category,
      related: idea.related,
      body: STARTER,
      seo: { title: "", description: "", keyword: idea.keyword },
    });

  const startTemplate = (template: BlogTemplate | null) =>
    template
      ? open("new", {
          body: template.body,
          ...(template.category ? { category: template.category } : {}),
          ...(template.dek ? { dek: template.dek } : {}),
        })
      : open("new");

  const closeEditor = () => {
    setEditing(null);
    setSeed(null);
    if (startNew) void navigate({ to: "/admin/blog", search: {} });
  };

  if (isLoading || !data) return <Loading label="Loading articles…" />;

  return (
    <Screen>
      <PageHeader
        title="Blog"
        description="Articles that answer what prospects search for and lead them to your services. Published articles go live on the website instantly."
        actions={
          <>
            <a
              href={BLOG_PATH}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="size-4" /> View blog
            </a>
            <Button onClick={() => setChoosing(true)}>
              <Plus className="size-4" /> New article
            </Button>
          </>
        }
      />

      <KpiRow>
        <Kpi
          label="Live articles"
          value={live.length}
          hint={`${scheduled.length} scheduled · ${drafts.length} drafts`}
          icon={<BookOpen className="size-4" />}
        />
        <Kpi
          label="Article views"
          value={totals.views.toLocaleString()}
          hint={`30 days · plus ${indexViews.toLocaleString()} on the blog home page`}
          icon={<Eye className="size-4" />}
        />
        <Kpi
          label="Avg. time reading"
          value={totals.reads ? `${Math.round(totals.seconds / totals.reads / 6) / 10} min` : "—"}
          hint="Per article visit"
          icon={<Clock3 className="size-4" />}
        />
        <Kpi
          label="Leads from articles"
          value={totals.leads}
          hint="Calls, emails & service requests"
          icon={<MousePointerClick className="size-4" />}
        />
      </KpiRow>

      <Fill className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Panel fill flush bodyClassName="flex flex-col lg:overflow-hidden">
          <div className="flex shrink-0 flex-col gap-2 border-b border-slate-100 px-4 pt-3 sm:flex-row sm:items-end sm:justify-between">
            <Tabs
              className="border-b-0"
              label="Article status"
              value={filter}
              onChange={setFilter}
              tabs={[
                { value: "all", label: "All", count: posts.length },
                { value: "live", label: "Live", count: live.length },
                { value: "scheduled", label: "Scheduled", count: scheduled.length },
                { value: "draft", label: "Drafts", count: drafts.length },
                { value: "insights", label: "Insights" },
              ]}
            />
            <label className={cn("relative mb-2 sm:w-64", filter === "insights" && "invisible")}>
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search articles"
                aria-label="Search articles"
                className={cn(inputClass, "py-1.5 pl-9")}
              />
            </label>
          </div>

          {filter === "insights" ? (
            <BlogInsights
              posts={posts}
              days={analytics.data?.current ?? []}
              stats={stats}
              scores={scores}
              onOpen={(post) => open(post)}
            />
          ) : shown.length ? (
            <ul className="divide-y divide-slate-100 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              {shown.map((post) => {
                const score = scores.get(post.id) ?? 0;
                const result = stats(post);
                const isLive = isLivePost(post, now);
                return (
                  <li
                    key={post.id}
                    className="group flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <button
                      type="button"
                      onClick={() => open(post)}
                      className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                    >
                      <img
                        src={post.cover.src}
                        alt=""
                        className="h-12 w-[4.5rem] shrink-0 rounded-md bg-slate-100 object-cover"
                        style={{ objectPosition: post.cover.focus }}
                      />
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-1.5">
                          {post.status === "draft" ? (
                            <Pill tone="slate" dot>
                              Draft
                            </Pill>
                          ) : isScheduled(post, now) ? (
                            <Pill tone="amber" dot>
                              Scheduled {postDate(post.publishAt, "short")}
                            </Pill>
                          ) : (
                            <Pill tone="green" dot>
                              Live
                            </Pill>
                          )}
                          {post.featured ? (
                            <Pill tone="brand">
                              <Star className="size-3" fill="currentColor" /> Featured
                            </Pill>
                          ) : null}
                          <span className="text-[0.72rem] text-slate-500">
                            {categoryLabel(post.category)}
                          </span>
                        </span>
                        <span className="mt-1 line-clamp-2 block text-[0.95rem] font-semibold leading-snug text-brand-ink group-hover:text-brand">
                          {post.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-slate-500">
                          {postPath(post)} ·{" "}
                          {post.status === "draft"
                            ? `edited ${postDate(post.updatedAt, "short")}`
                            : postDate(post.publishAt, "short")}
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center gap-3 sm:gap-4">
                      <span
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-full text-[0.8rem] font-bold tabular-nums ring-2 ring-inset",
                          score >= 90
                            ? "text-emerald-700 ring-emerald-200 bg-emerald-50"
                            : score >= 75
                              ? "text-brand ring-mist bg-mist-soft/50"
                              : score >= 50
                                ? "text-amber-700 ring-amber-200 bg-amber-50"
                                : "text-rose-700 ring-rose-200 bg-rose-50",
                        )}
                        title="Quality score"
                      >
                        {score}
                      </span>
                      <dl className="grid shrink-0 grid-cols-3 gap-3 text-center sm:gap-4">
                        {[
                          ["Views", result.views.toLocaleString()],
                          [
                            "Read",
                            result.reads
                              ? `${Math.round(result.seconds / result.reads / 6) / 10}m`
                              : "—",
                          ],
                          ["Leads", String(result.leads)],
                        ].map(([label, value]) => (
                          <div key={label} className="min-w-[2.5rem]">
                            <dt className="text-[0.64rem] font-semibold uppercase tracking-[0.12em] text-slate-400">
                              {label}
                            </dt>
                            <dd className="text-sm font-semibold tabular-nums text-brand-ink">
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <div className="ml-auto flex items-center gap-0.5 sm:ml-2">
                        <IconButton label="Edit" onClick={() => open(post)}>
                          <Pencil className="size-4" />
                        </IconButton>
                        {isLive ? (
                          <a
                            href={postPath(post)}
                            target="_blank"
                            rel="noreferrer"
                            title="View on site"
                            aria-label="View on site"
                            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-ink"
                          >
                            <ExternalLink className="size-4" />
                          </a>
                        ) : null}
                        <IconButton label="Duplicate" onClick={() => duplicate.mutate(post.id)}>
                          <Copy className="size-4" />
                        </IconButton>
                        <IconButton
                          label="Delete"
                          danger
                          onClick={() =>
                            window.confirm(`Delete “${post.title}”? This can’t be undone.`) &&
                            remove.mutate(post.id)
                          }
                        >
                          <Trash2 className="size-4" />
                        </IconButton>
                      </div>
                    </div>
                    {post.status === "draft" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setStatus.mutate({ id: post.id, status: "published", now: true })
                        }
                        className="self-start sm:self-center"
                      >
                        Publish
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-5">
              <Empty
                title={posts.length ? "No articles match." : "No articles yet."}
                icon={<FileText className="size-5" />}
              >
                {posts.length
                  ? "Try another filter or search."
                  : "Pick a template on the right to write your first article in minutes."}
              </Empty>
            </div>
          )}
        </Panel>

        <Panel
          fill
          flush
          title="Start an article"
          bodyClassName="flex flex-col lg:overflow-hidden"
          action={
            <Segmented
              label="Start from"
              value={startFrom}
              onChange={setStartFrom}
              options={[
                { value: "templates", label: "Templates" },
                { value: "ideas", label: "Topic ideas" },
              ]}
            />
          }
        >
          <div className="p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {startFrom === "templates" ? (
              <TemplateList onPick={startTemplate} />
            ) : (
              <ul className="-mx-1 space-y-1">
                {ideas.map((idea) => (
                  <li key={idea.title}>
                    <button
                      type="button"
                      onClick={() => startIdea(idea)}
                      className="group flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50"
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full",
                          idea.gap ? "bg-amber-50 text-amber-600" : "bg-slate-100 text-slate-400",
                        )}
                      >
                        <Lightbulb className="size-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[0.86rem] font-medium leading-snug text-slate-800 group-hover:text-brand">
                          {idea.title}
                        </span>
                        <span className="mt-0.5 block text-[0.72rem] text-slate-500">
                          {idea.related
                            .map((path) => serviceLink(path)?.title)
                            .filter(Boolean)
                            .join(" · ")}
                          {idea.gap ? (
                            <span className="ml-1.5 font-medium text-amber-700">
                              · not covered yet
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <Plus className="ml-auto mt-1 size-4 shrink-0 text-slate-300 group-hover:text-brand" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="shrink-0 border-t border-slate-100 px-4 py-2.5 text-xs leading-relaxed text-slate-500">
            Tip: paste from Word or Google Docs (formatting is kept), drag photos in, then press{" "}
            <strong className="font-medium text-slate-700">Auto-format</strong>.
          </p>
        </Panel>
      </Fill>

      {choosing ? (
        <NewArticleDrawer
          ideas={ideas}
          onClose={() => {
            setChoosing(false);
            if (startNew) void navigate({ to: "/admin/blog", search: {} });
          }}
          onStart={(input) => {
            setChoosing(false);
            open("new", input);
          }}
        />
      ) : null}

      {editing ? (
        <BlogEditor
          key={session}
          post={editing === "new" ? null : editing}
          template={seed}
          media={data.media}
          onClose={closeEditor}
          onSaved={(saved) => setEditing(saved)}
        />
      ) : null}
    </Screen>
  );
}

type Idea = (typeof IDEAS)[number] & { gap: number };

/**
 * The "New article" starter: name it (optional), pick an outline or a topic
 * idea, and the editor opens pre-filled. Two taps on a phone, Ctrl/⌘ + Enter
 * on a keyboard.
 */
function NewArticleDrawer({
  ideas,
  onClose,
  onStart,
}: {
  ideas: Idea[];
  onClose: () => void;
  onStart: (input: Partial<PostInput>) => void;
}) {
  const [title, setTitle] = useState("");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState<BlogCategory | "">("");
  const [picked, setPicked] = useState<string>(BLOG_TEMPLATES[0]?.id ?? "blank");
  const [idea, setIdea] = useState<Idea | null>(null);
  const template = BLOG_TEMPLATES.find((item) => item.id === picked) ?? null;

  const chooseIdea = (next: Idea) => {
    if (idea?.title === next.title) {
      setIdea(null);
      return;
    }
    setIdea(next);
    setTitle(next.title);
    setKeyword(next.keyword);
    setCategory(next.category);
  };

  const start = () => {
    const chosenCategory = category || template?.category;
    onStart({
      ...(template ? { body: template.body } : idea ? { body: STARTER } : {}),
      ...(template?.dek ? { dek: template.dek } : {}),
      ...(chosenCategory ? { category: chosenCategory } : {}),
      ...(title.trim() ? { title: title.trim() } : {}),
      ...(idea ? { related: idea.related } : {}),
      ...(keyword.trim() ? { seo: { title: "", description: "", keyword: keyword.trim() } } : {}),
    });
  };

  return (
    <Drawer
      title="New article"
      label="New article"
      icon={<Pencil />}
      subtitle="Name it and pick an outline. Everything can be changed in the editor."
      onClose={onClose}
      onSubmit={start}
      width="max-w-2xl"
      sections={[
        { id: "new-basics", label: "Basics", done: Boolean(title.trim()) },
        { id: "new-outline", label: "Outline", done: true },
        ...(ideas.length ? [{ id: "new-ideas", label: "Topic ideas", done: Boolean(idea) }] : []),
      ]}
      footer={
        <DrawerFooter shortcut>
          <Button variant="ghost" onClick={onClose} className="max-sm:hidden">
            Cancel
          </Button>
          <Button onClick={start}>
            <Pencil className="size-4" /> Start writing
          </Button>
        </DrawerFooter>
      }
    >
      <div className="space-y-4">
        <FormSection
          id="new-basics"
          title="Basics"
          description="Optional now. A title and keyword give the SEO checks something to score from the first line."
        >
          <Field label="Working title" className="sm:col-span-2">
            <input
              className={inputClass}
              value={title}
              autoFocus
              maxLength={160}
              placeholder="e.g. What a Spill Response Plan Needs Before Your Next Inspection"
              onChange={(event) => {
                setTitle(event.target.value);
                if (idea && event.target.value !== idea.title) setIdea(null);
              }}
            />
          </Field>
          <Field label="Focus keyword" hint="The phrase you want to be found for.">
            <input
              className={inputClass}
              value={keyword}
              maxLength={80}
              placeholder="e.g. spill response plan"
              onChange={(event) => setKeyword(event.target.value)}
            />
          </Field>
          <Field label="Category" hint="Templates suggest one.">
            <select
              className={inputClass}
              value={category}
              onChange={(event) => setCategory(event.target.value as BlogCategory | "")}
            >
              <option value="">
                {template?.category
                  ? `${categoryLabel(template.category)} (suggested)`
                  : "Choose later"}
              </option>
              {BLOG_CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
        </FormSection>

        <FormSection
          id="new-outline"
          title="Outline"
          description="Each outline is written as instructions. Replace them with your own words."
        >
          <div
            className="grid gap-2 sm:col-span-2 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Outline"
          >
            {[...BLOG_TEMPLATES, null].map((item) => {
              const id = item?.id ?? "blank";
              const Icon = item ? (TEMPLATE_ICONS[item.id] ?? FileText) : FileText;
              const active = picked === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPicked(id)}
                  onDoubleClick={start}
                  className={cn(
                    "group flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                    active
                      ? "border-brand bg-brand/[0.05] ring-1 ring-brand"
                      : item
                        ? "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        : "border-dashed border-slate-300 bg-white hover:bg-slate-50",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg transition-colors",
                      active ? "bg-brand text-white" : "bg-brand/[0.07] text-brand",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.86rem] font-semibold text-slate-900">
                      {item?.name ?? "Blank article"}
                    </span>
                    <span className="mt-0.5 block text-[0.76rem] leading-snug text-slate-500">
                      {item?.description ?? "Start from an empty page."}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </FormSection>

        {ideas.length ? (
          <FormSection
            id="new-ideas"
            title="Topic ideas"
            columns={1}
            description="Picked for pages that no article links to yet. Tap one to fill in the title, keyword and category."
          >
            <ul className="grid gap-1.5">
              {ideas.map((item) => {
                const active = idea?.title === item.title;
                return (
                  <li key={item.title}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => chooseIdea(item)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                        active
                          ? "border-brand bg-brand/[0.05] ring-1 ring-brand"
                          : "border-slate-200 bg-white hover:bg-slate-50",
                      )}
                    >
                      <Lightbulb
                        className={cn(
                          "mt-0.5 size-4 shrink-0",
                          active ? "text-brand" : "text-amber-500",
                        )}
                      />
                      <span className="min-w-0">
                        <span className="block text-[0.84rem] font-medium leading-snug text-slate-900">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-[0.74rem] text-slate-500">
                          {categoryLabel(item.category)} · “{item.keyword}”
                          {item.gap ? (
                            <span className="font-medium text-amber-700"> · fills a gap</span>
                          ) : null}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </FormSection>
        ) : null}
      </div>
    </Drawer>
  );
}

const TEMPLATE_ICONS: Record<string, typeof FileText> = {
  "how-to": ListChecks,
  project: HardHat,
  insight: TrendingUp,
  news: Megaphone,
  faq: MessageCircleQuestion,
  checklist: ClipboardCheck,
};

function TemplateList({
  onPick,
  withBlank = false,
}: {
  onPick: (template: BlogTemplate | null) => void;
  withBlank?: boolean;
}) {
  return (
    <ul className="grid gap-1.5">
      {BLOG_TEMPLATES.map((template) => {
        const Icon = TEMPLATE_ICONS[template.id] ?? FileText;
        return (
          <li key={template.id}>
            <button
              type="button"
              onClick={() => onPick(template)}
              className="group flex w-full items-start gap-3 rounded-lg border border-transparent px-2.5 py-2 text-left transition-colors hover:border-slate-200 hover:bg-slate-50"
            >
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-brand/[0.07] text-brand">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.86rem] font-medium text-slate-900 group-hover:text-brand">
                  {template.name}
                </span>
                <span className="block text-[0.75rem] leading-snug text-slate-500">
                  {template.description}
                </span>
              </span>
              <Plus className="mt-1.5 size-4 shrink-0 text-slate-300 group-hover:text-brand" />
            </button>
          </li>
        );
      })}
      {withBlank ? (
        <li>
          <button
            type="button"
            onClick={() => onPick(null)}
            className="group flex w-full items-center gap-3 rounded-lg border border-dashed border-slate-300 px-2.5 py-2.5 text-left hover:border-slate-400 hover:bg-slate-50"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
              <FileText className="size-4" />
            </span>
            <span className="text-[0.86rem] font-medium text-slate-700">Blank article</span>
          </button>
        </li>
      ) : null}
    </ul>
  );
}

function IconButton({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100",
        danger ? "hover:bg-rose-50 hover:text-rose-600" : "hover:text-brand-ink",
      )}
    >
      {children}
    </button>
  );
}
