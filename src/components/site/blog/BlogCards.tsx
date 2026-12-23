/** Article cards and metadata shared by /blog, articles and the admin preview. */
import { Link } from "@tanstack/react-router";
import { Clock3 } from "lucide-react";
import { ArrowUpRight } from "@/components/site/icons";

import { categoryLabel, postDate, type BlogPost } from "@/data/blog";
import { cn } from "@/lib/utils";

import { srcSetFor } from "@/data/image-catalog";
export type CardPost = Pick<
  BlogPost,
  "slug" | "title" | "dek" | "excerpt" | "category" | "cover" | "publishAt" | "featured"
> & { minutes: number };

export function PostMeta({
  post,
  className,
  dark = false,
}: {
  post: Pick<CardPost, "publishAt" | "minutes">;
  className?: string;
  dark?: boolean;
}) {
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2.5 gap-y-1 font-display text-[0.8rem] font-semibold uppercase tracking-[0.14em]",
        dark ? "text-white/75" : "text-muted-foreground/80",
        className,
      )}
    >
      <time dateTime={post.publishAt}>{postDate(post.publishAt)}</time>
      <span
        className={cn("size-1 rounded-full", dark ? "bg-white/50" : "bg-brand/40")}
        aria-hidden="true"
      />
      <span className="inline-flex items-center gap-1.5">
        <Clock3 className="size-3.5" aria-hidden="true" />
        {post.minutes} min read
      </span>
    </p>
  );
}

export function CategoryKicker({
  category,
  dark = false,
  link = true,
  className,
}: {
  category: string;
  dark?: boolean;
  link?: boolean;
  className?: string;
}) {
  const classes = cn(
    "relative z-10 inline-flex items-center gap-2 font-display text-[0.8rem] font-semibold uppercase tracking-[0.2em] transition-colors",
    dark ? "text-mist hover:text-white" : "text-eyebrow hover:text-brand",
    className,
  );
  const content = (
    <>
      <span className={cn("h-[2px] w-5", dark ? "bg-mist" : "bg-brand")} aria-hidden="true" />
      {categoryLabel(category)}
    </>
  );
  return link ? (
    <Link to="/blog" search={{ topic: category }} className={classes}>
      {content}
    </Link>
  ) : (
    <span className={classes}>{content}</span>
  );
}

const PostLink = ({
  post,
  className,
  children,
}: {
  post: CardPost;
  className?: string;
  children: React.ReactNode;
}) => (
  <Link
    to="/blog/$slug"
    params={{ slug: post.slug }}
    className={cn(
      "outline-none after:absolute after:inset-0 after:z-0 focus-visible:underline",
      className,
    )}
  >
    {children}
  </Link>
);

/** The lead story: a split card — photo beside headline, standfirst and a clear read link. */
export function FeatureCard({ post }: { post: CardPost }) {
  return (
    <article className="group relative grid overflow-hidden rounded-md border border-border bg-white shadow-card lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="relative overflow-hidden bg-mist-soft lg:min-h-[27rem]">
        <img
          src={post.cover.src}
          srcSet={srcSetFor(post.cover.src)}
          sizes="(min-width: 1024px) 58vw, 100vw"
          alt={post.cover.alt}
          fetchPriority="high"
          className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
          style={{ objectPosition: post.cover.focus }}
        />
        <span className="absolute left-4 top-4 rounded-sm bg-white/95 px-2.5 py-1 font-display text-[0.7rem] font-bold uppercase tracking-[0.2em] text-navy-deep shadow-sm">
          {post.featured ? "Featured" : "Latest"}
        </span>
      </div>
      <div className="flex flex-col p-5 sm:p-7 lg:p-9 xl:p-10">
        <CategoryKicker category={post.category} />
        <h2 className="mt-3 font-display text-[1.75rem] font-bold leading-[1.04] text-brand-ink sm:text-[2.2rem] xl:text-[2.45rem]">
          <PostLink
            post={post}
            className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px]"
          >
            {post.title}
          </PostLink>
        </h2>
        <p className="mt-3 font-serif text-[1.05rem] leading-relaxed text-[#2b3345] sm:text-[1.12rem]">
          {post.dek || post.excerpt}
        </p>
        <span className="min-h-6 flex-1" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <PostMeta post={post} />
          <span className="inline-flex items-center gap-1.5 font-display text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-brand">
            Read the article
            <ArrowUpRight
              className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </article>
  );
}

/** A grid card. */
export function PostCard({
  post,
  headingLevel = "h3",
}: {
  post: CardPost;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-md border border-border bg-white transition-[border-color,box-shadow] duration-300 hover:border-brand/30 hover:shadow-[0_22px_44px_-28px_rgb(15_23_42/0.45)]">
      <div className="overflow-hidden bg-mist-soft">
        <img
          src={post.cover.src}
          srcSet={srcSetFor(post.cover.src)}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          alt={post.cover.alt}
          loading="lazy"
          decoding="async"
          className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          style={{ objectPosition: post.cover.focus }}
        />
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <CategoryKicker category={post.category} />
        <Heading className="mt-2 font-display text-[1.35rem] font-bold leading-[1.08] text-brand-ink sm:text-[1.45rem]">
          <PostLink post={post} className="transition-colors group-hover:text-brand">
            {post.title}
          </PostLink>
        </Heading>
        <p className="mt-2 line-clamp-3 font-serif text-[1rem] leading-relaxed text-[#2b3345]">
          {post.excerpt}
        </p>
        <span className="min-h-5 flex-1" aria-hidden="true" />
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5">
          <PostMeta post={post} />
          <ArrowUpRight
            className="size-5 shrink-0 text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </div>
    </article>
  );
}

/** A compact numbered row (the "Latest" column). */
export function PostRow({ post, number }: { post: CardPost; number?: number }) {
  return (
    <article className="group relative grid grid-cols-[minmax(0,1fr)_6.5rem] gap-4 py-5 sm:grid-cols-[minmax(0,1fr)_8rem]">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          {number !== undefined ? (
            <span
              className="font-display text-[1.5rem] font-bold leading-none text-brand/30 tabular-nums"
              aria-hidden="true"
            >
              {String(number).padStart(2, "0")}
            </span>
          ) : null}
          <CategoryKicker category={post.category} />
        </div>
        <h3 className="mt-2 font-display text-[1.3rem] font-bold leading-[1.1] text-brand-ink">
          <PostLink post={post} className="transition-colors group-hover:text-brand">
            {post.title}
          </PostLink>
        </h3>
        <PostMeta post={post} className="mt-2.5" />
      </div>
      <img
        src={post.cover.src}
        srcSet={srcSetFor(post.cover.src)}
        sizes="(min-width: 1024px) 15vw, 30vw"
        alt={post.cover.alt}
        loading="lazy"
        className="aspect-square w-full rounded-sm object-cover"
        style={{ objectPosition: post.cover.focus }}
      />
    </article>
  );
}
