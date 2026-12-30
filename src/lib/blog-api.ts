/**
 * Server functions for the blog: public reads for /blog, and the editor in
 * /admin › Blog (create, edit, schedule, duplicate, delete, image uploads).
 * Storage layout: ./blog-store.ts.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SiteScope } from "./live-updates";

import { uid } from "@/data/admin";
import {
  BLOG_CATEGORIES,
  CTA_VARIANTS,
  POST_STATUSES,
  isLivePost,
  slugify,
  type BlogPost,
} from "@/data/blog";
import { allPosts, livePosts, mediaLibrary, summarize, type MediaItem } from "./blog-store";
import { visibleError } from "./form-security";
import { kv } from "./store";
import { scanUpload } from "./upload-security";

/** Clears cached pages and tells open pages to reload (see lib/live-updates.ts). */
const announce = async (...scopes: SiteScope[]) =>
  (await import("./site-updates.server")).announceSiteChange(...scopes);

/* ------------------------------------------------------------ Public -- */

/** Every live article, newest first (without bodies). */
export const getPublicPosts = createServerFn({ method: "GET" }).handler(async () => {
  const posts = await livePosts();
  return { posts: posts.map(summarize) };
});

/**
 * One live article by URL, plus up to three more to read next (same
 * category first). `moved` when the URL is an earlier slug.
 */
export const getPublicPost = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data }) => {
    const posts = await livePosts();
    const post = posts.find((item) => item.slug === data.slug);
    if (!post) {
      const moved = posts.find((item) => item.previousSlugs?.includes(data.slug));
      return { post: null, moved: moved?.slug ?? null, more: posts.slice(0, 3).map(summarize) };
    }
    const others = posts.filter((item) => item.id !== post.id);
    const more = [
      ...others.filter((item) => item.category === post.category),
      ...others.filter((item) => item.category !== post.category),
    ]
      .slice(0, 3)
      .map(summarize);
    return { post, moved: null, more };
  });

/* ------------------------------------------------------------- Admin -- */

export const getBlogAdmin = createServerFn({ method: "GET" }).handler(async () => {
  const store = await kv();
  const [posts, media] = await Promise.all([allPosts(), mediaLibrary()]);
  return { posts, media, storage: store.mode };
});

const text = (max: number) => z.string().trim().max(max);
const imageSrc = z
  .string()
  .trim()
  .max(500)
  .regex(/^(\/(?!\/)[\w./%-]+|https:\/\/[^\s"'<>]+)$/, "Use a site image or an https:// link");

const postInput = z.object({
  id: z.string().max(64).optional(),
  slug: text(90).default(""),
  title: text(160).min(3),
  dek: text(400).default(""),
  excerpt: text(320).default(""),
  category: z.enum(
    BLOG_CATEGORIES.map((item) => item.id) as [BlogPost["category"], ...BlogPost["category"][]],
  ),
  tags: z.array(text(40).min(1)).max(12).default([]),
  cover: z.object({
    src: imageSrc,
    alt: text(240).default(""),
    caption: text(300).default(""),
    focus: z
      .string()
      .regex(/^\d{1,3}% \d{1,3}%$/)
      .default("50% 50%"),
  }),
  author: z.object({ name: text(80).min(1), role: text(120).default("") }),
  body: z.string().max(120_000),
  faqs: z
    .array(z.object({ question: text(240).min(3), answer: text(2000).min(3) }))
    .max(12)
    .default([]),
  related: z
    .array(z.string().regex(/^\/[a-z0-9/-]+$/))
    .max(6)
    .default([]),
  cta: z.object({
    variant: z.enum(
      CTA_VARIANTS.map((item) => item.id) as [
        BlogPost["cta"]["variant"],
        ...BlogPost["cta"]["variant"][],
      ],
    ),
    headline: text(140).default(""),
    text: text(400).default(""),
  }),
  seo: z.object({
    title: text(90).default(""),
    description: text(220).default(""),
    keyword: text(80).default(""),
  }),
  status: z.enum(
    POST_STATUSES.map((item) => item.id) as [BlogPost["status"], ...BlogPost["status"][]],
  ),
  publishAt: z.string().datetime({ offset: true }),
  featured: z.boolean(),
});

async function uniqueSlug(base: string, ignoreId?: string) {
  const posts = await allPosts();
  const taken = new Set(
    posts
      .filter((post) => post.id !== ignoreId)
      .flatMap((post) => [post.slug, ...(post.previousSlugs ?? [])]),
  );
  const root = base || "article";
  let slug = root;
  for (let n = 2; taken.has(slug); n++) slug = `${root}-${n}`;
  return slug;
}

/** Creates an article (no id) or saves changes to one. */
export const savePost = createServerFn({ method: "POST" })
  .validator(postInput)
  .handler(async ({ data }) => {
    const store = await kv();
    const now = new Date().toISOString();
    const { id, ...fields } = data;
    const existing = id ? await store.get<BlogPost>(`blog/posts/${id}`) : null;
    if (id && !existing) throw visibleError("That article no longer exists.");
    const postId = existing?.id ?? uid();
    const slug = await uniqueSlug(slugify(fields.slug || fields.title), postId);

    // Changing the URL of a live article keeps the old URL working (301).
    const previousSlugs = [...(existing?.previousSlugs ?? [])];
    if (existing && existing.slug !== slug && isLivePost(existing))
      previousSlugs.push(existing.slug);

    // Only one featured story at a time.
    if (fields.featured) {
      const others = (await allPosts()).filter((post) => post.featured && post.id !== postId);
      await Promise.all(
        others.map((post) => store.set(`blog/posts/${post.id}`, { ...post, featured: false })),
      );
    }

    const post: BlogPost = {
      ...fields,
      id: postId,
      slug,
      ...(previousSlugs.length
        ? { previousSlugs: [...new Set(previousSlugs)].filter((item) => item !== slug) }
        : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await store.set(`blog/posts/${post.id}`, post);
    await announce("posts");
    return post;
  });

export const setPostStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(["draft", "published"]),
      /** Publish now (instead of at the scheduled time). */
      now: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const store = await kv();
    const post = await store.get<BlogPost>(`blog/posts/${data.id}`);
    if (!post) throw visibleError("That article no longer exists.");
    const now = new Date().toISOString();
    const next: BlogPost = {
      ...post,
      status: data.status,
      ...(data.now ? { publishAt: now } : {}),
      updatedAt: now,
    };
    await store.set(`blog/posts/${post.id}`, next);
    await announce("posts");
    return next;
  });

/** A draft copy of an article (e.g. to start a similar one). */
export const duplicatePost = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    const store = await kv();
    const post = await store.get<BlogPost>(`blog/posts/${data.id}`);
    if (!post) throw visibleError("That article no longer exists.");
    const now = new Date().toISOString();
    const { previousSlugs: _previous, ...rest } = post;
    const copy: BlogPost = {
      ...rest,
      id: uid(),
      title: `${post.title} (copy)`,
      slug: await uniqueSlug(`${post.slug}-copy`),
      status: "draft",
      featured: false,
      publishAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await store.set(`blog/posts/${copy.id}`, copy);
    await announce("posts");
    return copy;
  });

export const deletePost = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    await (await kv()).remove(`blog/posts/${data.id}`);
    await announce("posts");
    return { ok: true };
  });

/* ------------------------------------------------------------- Media -- */

const MEDIA_MAX_BYTES = 8 * 1024 * 1024;
const WEB_IMAGES = new Set(["jpg", "png", "webp"]);

/**
 * An image for an article. Scanned like resumes (src/lib/upload-security.ts):
 * the bytes must really be a JPEG, PNG or WebP and carry no hidden payload.
 */
export const uploadBlogImage = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    return input;
  })
  .handler(async ({ data: form }) => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0)
      throw visibleError("Choose an image to upload.");
    const bytes = await file.arrayBuffer();
    const scan = await scanUpload(
      { name: file.name, size: file.size, data: bytes },
      { min: 100, max: MEDIA_MAX_BYTES },
    );
    if (!scan.ok) throw visibleError(scan.reason);
    if (!WEB_IMAGES.has(scan.type))
      throw visibleError(
        "Please upload a JPG, PNG or WebP image (photos are converted automatically).",
      );

    const store = await kv();
    const id = uid();
    const ext = scan.type === "jpg" ? "jpg" : scan.type;
    const width = Number(form.get("width")) || undefined;
    const height = Number(form.get("height")) || undefined;
    const item: MediaItem = {
      id,
      src: `/media/blog/${id}.${ext}`,
      name: scan.name,
      type: scan.mime,
      size: file.size,
      ...(width ? { width } : {}),
      ...(height ? { height } : {}),
      alt: String(form.get("alt") ?? "").slice(0, 240),
      uploadedAt: new Date().toISOString(),
    };
    await store.setFile(`blog/media/${id}`, bytes, { name: scan.name, type: scan.mime });
    await store.set(`blog/media-index/${id}`, item);
    return item;
  });

export const deleteBlogImage = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().regex(/^[a-z0-9]{6,40}$/) }))
  .handler(async ({ data }) => {
    const store = await kv();
    await Promise.all([
      store.remove(`blog/media/${data.id}`),
      store.remove(`blog/media-index/${data.id}`),
    ]);
    return { ok: true };
  });
