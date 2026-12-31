/** Site-wide views of the client website review: header & footer, media and links. */
import { ArrowRight, CheckCircle2, CircleAlert, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";

import { legacyDivisionRedirects } from "@/data/site";
import { cn } from "@/lib/utils";
import { FeedbackList, ImageGrid } from "./ReviewPage";
import type { PageScan, Section } from "./review-extract";
import { useComposer } from "./ReviewParts";
import { TextDocument } from "./ReviewText";
import { useReview } from "./useReview";

export type Chrome = {
  header: { sections: Section[] } | null;
  footer: { sections: Section[] } | null;
};

function Intro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h1 className="font-display text-[1.75rem] font-bold uppercase leading-tight text-brand-ink sm:text-[2.1rem]">
        {title}
      </h1>
      <div className="mt-2 max-w-3xl text-[0.95rem] leading-relaxed text-slate-600">{children}</div>
    </div>
  );
}

/* ----------------------------------------------------- Header & footer -- */

export function ChromeView({ chrome }: { chrome: Chrome | null }) {
  const compose = useComposer();
  const { feedback } = useReview();
  const siteFeedback = feedback.filter((item) => item.path === "site");
  return (
    <div className="space-y-5">
      <Intro title="Header & footer">
        These appear on every page of the site (except this review page). Review them once here. The
        header includes the main menu and its dropdowns; on phones the same links open from the menu
        button.
      </Intro>
      {!chrome ? <p className="text-sm text-slate-500">Reading the header and footer…</p> : null}
      {chrome?.header ? (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-600">
            Header &amp; menu
          </h2>
          <TextDocument
            sections={chrome.header.sections}
            feedback={siteFeedback}
            onComment={(quote) =>
              compose({ path: "site", kind: "change", quote: `Header: ${quote}` })
            }
          />
        </div>
      ) : null}
      {chrome?.footer ? (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-600">
            Footer
          </h2>
          <TextDocument
            sections={chrome.footer.sections}
            feedback={siteFeedback}
            toolbar={false}
            onComment={(quote) =>
              compose({ path: "site", kind: "change", quote: `Footer: ${quote}` })
            }
          />
        </div>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------- Media -- */

export function MediaLibrary({
  scans,
  onOpenPage,
}: {
  scans: PageScan[];
  onOpenPage: (path: string) => void;
}) {
  const [filter, setFilter] = useState<"photo" | "logo" | "icon" | "missing">("photo");
  const library = useMemo(() => {
    const map = new Map<string, { src: string; alt: string; kind: string; pages: string[] }>();
    for (const scan of scans)
      for (const image of scan.images) {
        const key = image.src.split("?")[0]!;
        const entry = map.get(key) ?? {
          src: image.src,
          alt: image.alt,
          kind: image.kind,
          pages: [],
        };
        if (!entry.alt && image.alt) entry.alt = image.alt;
        if (!entry.pages.includes(scan.path)) entry.pages.push(scan.path);
        map.set(key, entry);
      }
    return [...map.values()];
  }, [scans]);
  const videos = useMemo(() => {
    const map = new Map<string, { src: string; poster: string; pages: string[] }>();
    for (const scan of scans)
      for (const video of scan.videos) {
        const entry = map.get(video.src) ?? { ...video, pages: [] };
        entry.pages.push(scan.path);
        map.set(video.src, entry);
      }
    return [...map.values()];
  }, [scans]);
  const cards = useMemo(
    () =>
      scans
        .filter((scan) => scan.meta.ogImage)
        .map((scan) => ({
          src: scan.meta.ogImage,
          alt: scan.meta.ogAlt,
          kind: "photo",
          pages: [scan.path],
        })),
    [scans],
  );
  const missing = library.filter((image) => image.kind === "photo" && !image.alt);
  const shown = filter === "missing" ? missing : library.filter((image) => image.kind === filter);
  const filters = [
    {
      id: "photo",
      label: "Photos",
      count: library.filter((image) => image.kind === "photo").length,
    },
    {
      id: "logo",
      label: "Logos & badges",
      count: library.filter((image) => image.kind === "logo").length,
    },
    {
      id: "icon",
      label: "Icons & graphics",
      count: library.filter((image) => image.kind === "icon").length,
    },
    { id: "missing", label: "Photos without a description", count: missing.length },
  ] as const;

  return (
    <div className="space-y-6">
      <Intro title="All images & media">
        Every photo, logo, graphic and video used anywhere on the site, listed once with the pages
        it appears on. Confirm you have the rights to each one, that people pictured are OK being
        shown, and that nothing confidential is visible. Click any image to see it larger.
      </Intro>

      <a
        href="/?review&swap"
        target="_blank"
        rel="noreferrer"
        className="flex flex-col gap-3 rounded-xl border border-brand/20 bg-brand/5 p-4 text-sm text-slate-700 transition-colors hover:bg-brand/10 sm:flex-row sm:items-center sm:justify-between"
      >
        <span>
          <span className="block font-semibold text-navy-deep">Don’t like a photo? Swap it.</span>
          Open the site, click any photo, and pick a better one. The best matches are suggested for
          you, and the change goes live right away.
        </span>
        <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 font-semibold text-white">
          Swap photos on the site
        </span>
      </a>

      {videos.length ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-600">
            Video
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {videos.map((video) => (
              <figure
                key={video.src}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <video
                  src={video.src}
                  poster={video.poster}
                  controls
                  muted
                  playsInline
                  className="aspect-video w-full bg-black"
                />
                <figcaption className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs text-slate-500">
                  <span className="font-mono">{video.src}</span>
                  <span>· used on</span>
                  {video.pages.map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => onOpenPage(page)}
                      className="font-mono text-brand hover:underline"
                    >
                      {page}
                    </button>
                  ))}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                filter === item.id
                  ? "border-brand bg-brand text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-brand/40",
              )}
            >
              {item.label} <span className="opacity-70">({item.count})</span>
            </button>
          ))}
        </div>
        {shown.length ? (
          <ImageGrid images={shown} path="site" />
        ) : (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            {filter === "missing" ? "Every photo has a description." : "None found."}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-600">
          Share images <span className="text-slate-400">({cards.length})</span>
        </h2>
        <p className="text-sm text-slate-600">
          The picture shown when each page’s link is posted on LinkedIn, Facebook, X or sent in a
          text message.
        </p>
        <ImageGrid images={cards} path="site" />
      </section>
    </div>
  );
}

/* --------------------------------------------------------------- Links -- */

export function LinksView({
  scans,
  pages,
  onOpenPage,
}: {
  scans: PageScan[];
  pages: string[];
  onOpenPage: (path: string) => void;
}) {
  const known = useMemo(() => new Set(pages), [pages]);
  const { internal, external, contact } = useMemo(() => {
    const internal = new Map<string, Set<string>>();
    const external = new Map<string, { text: string; pages: Set<string> }>();
    const contact = new Map<string, { text: string; pages: Set<string> }>();
    for (const scan of scans)
      for (const link of scan.links) {
        if (link.kind === "page" && link.href.startsWith("/")) {
          const path = link.href.split(/[?#]/)[0]!;
          if (!internal.has(path)) internal.set(path, new Set());
          internal.get(path)!.add(scan.path);
        } else if (/\/(?:share|sharing|intent)\b|shareArticle/.test(link.href)) {
          continue; // social share buttons on articles
        } else if (link.kind === "external" || link.kind === "file") {
          const entry = external.get(link.href) ?? { text: link.text, pages: new Set<string>() };
          entry.pages.add(scan.path);
          external.set(link.href, entry);
        } else if (link.href.startsWith("mailto:?")) {
          continue; // "Share by email" buttons on articles
        } else if (link.kind === "phone" || link.kind === "email") {
          const entry = contact.get(link.href) ?? { text: link.text, pages: new Set<string>() };
          entry.pages.add(scan.path);
          contact.set(link.href, entry);
        }
      }
    return { internal, external, contact };
  }, [scans]);
  const special = new Set([
    "/rss.xml",
    "/sitemap.xml",
    "/blog/rss.xml",
    "/blog/sitemap.xml",
    "/llms.txt",
  ]);
  const unknown = [...internal.keys()].filter(
    (path) =>
      !known.has(path) &&
      !special.has(path) &&
      !path.startsWith("/admin") &&
      !/\.\w{2,4}$/.test(path),
  );

  return (
    <div className="space-y-6">
      <Intro title="Links & redirects">
        Every phone number, email and outside website the site links to, plus old addresses that now
        forward to new pages. Open each outside link once to make sure it still goes to the right
        place.
      </Intro>

      <div
        className={cn(
          "flex items-start gap-3 rounded-xl border p-4 text-sm",
          unknown.length
            ? "border-amber-200 bg-amber-50 text-amber-950"
            : "border-emerald-200 bg-emerald-50 text-emerald-900",
        )}
      >
        {unknown.length ? (
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
        ) : (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        )}
        <div>
          {unknown.length ? (
            <>
              <p className="font-semibold">Links to pages that aren’t in the page list:</p>
              <ul className="mt-1 font-mono text-xs">
                {unknown.map((path) => (
                  <li key={path}>
                    {path}{" "}
                    <span className="font-sans text-amber-800">
                      (from {[...internal.get(path)!].join(", ")})
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>
              All {internal.size} pages linked from within the site exist. No broken internal links
              found.
            </p>
          )}
        </div>
      </div>

      <LinkTable
        title="Phone & email links"
        hint="Tapping these calls or emails you. Confirm each number and inbox."
        rows={[...contact.entries()].map(([href, entry]) => ({
          href,
          text: entry.text,
          pages: [...entry.pages],
        }))}
        onOpenPage={onOpenPage}
      />
      <LinkTable
        title="Links to other websites"
        hint="Partner sites, licensing boards and certifications. Each should open the right page."
        rows={[...external.entries()].map(([href, entry]) => ({
          href,
          text: entry.text,
          pages: [...entry.pages],
        }))}
        onOpenPage={onOpenPage}
      />

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
          <p className="text-[0.78rem] font-semibold uppercase tracking-[0.12em] text-slate-700">
            Old addresses that forward
          </p>
          <p className="text-xs text-slate-500">
            Addresses from the previous website keep working and send visitors (and Google) to the
            new page.
          </p>
        </div>
        <ul className="divide-y divide-slate-100">
          {Object.entries(legacyDivisionRedirects).map(([from, to]) => (
            <li
              key={from}
              className="flex flex-wrap items-center gap-2 px-4 py-2.5 font-mono text-[0.78rem]"
            >
              <span className="text-slate-500">/divisions/{from}</span>
              <ArrowRight className="size-3.5 text-slate-400" />
              <button
                type="button"
                onClick={() => onOpenPage(to)}
                className="text-brand hover:underline"
              >
                {to}
              </button>
            </li>
          ))}
          <li className="flex flex-wrap items-center gap-2 px-4 py-2.5 font-mono text-[0.78rem]">
            <span className="text-slate-500">rightanglesolutionsinc.com</span>
            <ArrowRight className="size-3.5 text-slate-400" />
            <span className="text-slate-700">www.rightanglesolutionsinc.com</span>
          </li>
        </ul>
      </section>
    </div>
  );
}

function LinkTable({
  title,
  hint,
  rows,
  onOpenPage,
}: {
  title: string;
  hint: string;
  rows: { href: string; text: string; pages: string[] }[];
  onOpenPage: (path: string) => void;
}) {
  if (!rows.length) return null;
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
        <p className="text-[0.78rem] font-semibold uppercase tracking-[0.12em] text-slate-700">
          {title} <span className="text-slate-400">({rows.length})</span>
        </p>
        <p className="text-xs text-slate-500">{hint}</p>
      </div>
      <ul className="divide-y divide-slate-100">
        {rows.map((row) => (
          <li
            key={row.href}
            className="grid gap-1 px-4 py-2.5 text-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] md:gap-4"
          >
            <span className="text-slate-800">{row.text}</span>
            <a
              href={row.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 items-center gap-1 break-all font-mono text-[0.75rem] text-brand hover:underline"
            >
              {row.href.replace(/^mailto:|^tel:/, "")}
              {row.href.startsWith("http") ? <ExternalLink className="size-3 shrink-0" /> : null}
            </a>
            <span className="text-xs text-slate-500">
              {row.pages.length > 4 ? (
                `On ${row.pages.length} pages`
              ) : (
                <>
                  On{" "}
                  {row.pages.map((page, index) => (
                    <span key={page}>
                      {index ? ", " : ""}
                      <button
                        type="button"
                        onClick={() => onOpenPage(page)}
                        className="font-mono text-brand hover:underline"
                      >
                        {page}
                      </button>
                    </span>
                  ))}
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Site-wide feedback (header, footer, images, checklist). */
export function SiteFeedback() {
  const { feedback } = useReview();
  return (
    <FeedbackList
      path="site"
      title="Site-wide feedback"
      feedback={feedback.filter((item) => item.path === "site")}
    />
  );
}
