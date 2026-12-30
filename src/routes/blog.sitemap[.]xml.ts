import { createFileRoute } from "@tanstack/react-router";

import { postPath } from "@/data/blog";
import { SITE_URL } from "@/data/site";

const absolute = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);
const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/**
 * /blog/sitemap.xml — every live article, generated on request so new posts
 * from /admin › Blog are discoverable immediately (listed in robots.txt next
 * to the main sitemap).
 */
export const Route = createFileRoute("/blog/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { livePosts } = await import("@/lib/blog-store");
        const posts = await livePosts();
        const urls = posts
          .map(
            (post) => `  <url>
    <loc>${escape(`${SITE_URL}${postPath(post)}`)}</loc>
    <lastmod>${escape(post.updatedAt.slice(0, 10))}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
    <image:image><image:loc>${escape(absolute(post.cover.src))}</image:loc></image:image>
  </url>`,
          )
          .join("\n");
        const newest = posts
          .map((post) => post.updatedAt)
          .sort()
          .at(-1)
          ?.slice(0, 10);
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE_URL}/blog</loc>
${newest ? `    <lastmod>${newest}</lastmod>\n` : ""}    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
${urls}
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
