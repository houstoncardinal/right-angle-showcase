import { createFileRoute } from "@tanstack/react-router";

import { postPath } from "@/data/blog";
import { SITE_URL } from "@/data/site";
import { BUILD_DATE, publicPages } from "@/data/site-index";

const absolute = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);
const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Entry = {
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: number;
  images: string[];
};

const urlXml = (entry: Entry) =>
  [
    "  <url>",
    `    <loc>${escape(absolute(entry.loc))}</loc>`,
    `    <lastmod>${entry.lastmod}</lastmod>`,
    `    <changefreq>${entry.changefreq}</changefreq>`,
    `    <priority>${entry.priority.toFixed(1)}</priority>`,
    ...entry.images.map(
      (src) => `    <image:image><image:loc>${escape(absolute(src))}</image:loc></image:image>`,
    ),
    "  </url>",
  ].join("\n");

/**
 * /sitemap.xml — every public page, open job and live article, generated on
 * request so the file you submit to Google Search Console is always current:
 * publish a post or a job in /admin and it is listed here immediately.
 * Static pages come from src/data/site-index.ts.
 */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const [{ livePosts }, { all }, { isLive }, images] = await Promise.all([
          import("@/lib/blog-store"),
          import("@/lib/store"),
          import("@/data/careers"),
          import("@/lib/images/repo.server").then(({ readPublic }) => readPublic()),
        ]);
        // Photos removed in /admin › Images are listed as their replacement.
        const shown = (src: string) => {
          const swap = images.swaps[src];
          return swap ? swap.src : src;
        };
        const [posts, jobs] = await Promise.all([
          livePosts().catch(() => []),
          all<import("@/data/careers").Job>("jobs/")
            .then((list) => list.filter((job) => isLive(job)))
            .catch(() => []),
        ]);

        const newestPost = posts
          .map((post) => post.updatedAt)
          .sort()
          .at(-1)
          ?.slice(0, 10);
        const newestJob = jobs
          .map((job) => job.updatedAt ?? job.createdAt)
          .sort()
          .at(-1)
          ?.slice(0, 10);
        const latest = (date: string | undefined) =>
          date && date > BUILD_DATE ? date : BUILD_DATE;

        const entries: Entry[] = [
          ...publicPages.map((page) => ({
            loc: page.path,
            lastmod:
              page.path === "/blog"
                ? latest(newestPost)
                : page.path === "/careers"
                  ? latest(newestJob)
                  : BUILD_DATE,
            changefreq: page.changefreq,
            priority: page.priority,
            images: [page.image ? shown(page.image) : null].filter((src): src is string => !!src),
          })),
          ...jobs.map((job) => ({
            loc: `/careers/${job.slug}`,
            lastmod: (job.updatedAt ?? job.createdAt).slice(0, 10),
            changefreq: "weekly",
            priority: 0.6,
            images: [],
          })),
          ...posts.map((post) => ({
            loc: postPath(post),
            lastmod: post.updatedAt.slice(0, 10),
            changefreq: "monthly",
            priority: 0.7,
            images: [post.cover.src ? shown(post.cover.src) : null].filter(
              (src): src is string => !!src,
            ),
          })),
        ];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(urlXml).join("\n")}
</urlset>
`;
        return new Response(xml, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=900",
          },
        });
      },
    },
  },
});
