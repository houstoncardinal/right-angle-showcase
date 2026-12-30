import { createFileRoute } from "@tanstack/react-router";

import { BLOG_NAME, categoryLabel, postPath } from "@/data/blog";
import { SITE_URL } from "@/data/site";

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const absolute = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);

/** /blog/rss.xml — RSS 2.0 feed of live articles (for readers, LinkedIn tools and aggregators). */
export const Route = createFileRoute("/blog/rss.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { livePosts } = await import("@/lib/blog-store");
        const posts = (await livePosts()).slice(0, 50);
        const items = posts
          .map(
            (post) => `    <item>
      <title>${escape(post.title)}</title>
      <link>${escape(`${SITE_URL}${postPath(post)}`)}</link>
      <guid isPermaLink="true">${escape(`${SITE_URL}${postPath(post)}`)}</guid>
      <pubDate>${new Date(post.publishAt).toUTCString()}</pubDate>
      <category>${escape(categoryLabel(post.category))}</category>
      <description>${escape(post.excerpt || post.dek)}</description>
      <enclosure url="${escape(absolute(post.cover.src))}" type="${post.cover.src.endsWith(".png") ? "image/png" : "image/jpeg"}" length="0" />
    </item>`,
          )
          .join("\n");
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${BLOG_NAME} | Right Angle Solutions</title>
    <link>${SITE_URL}/blog</link>
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>Field-tested guidance on emergency response, federal facilities, water infrastructure and facility operations from Right Angle Solutions.</description>
    <language>en-us</language>
${posts[0] ? `    <lastBuildDate>${new Date(posts[0].updatedAt).toUTCString()}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;
        return new Response(xml, {
          headers: {
            "content-type": "application/rss+xml; charset=utf-8",
            "cache-control": "public, max-age=900",
          },
        });
      },
    },
  },
});
