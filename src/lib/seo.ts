import { OG_IMAGE_SIZE, OG_IMAGES } from "@/data/og-images";
import { SITE_URL } from "@/data/site";

export const SITE_NAME = "Right Angle Solutions, Inc.®";
const DEFAULT_IMAGE = "/images/hero-site-lead.jpg";

export const absoluteUrl = (path: string) =>
  path.startsWith("http") ? path : `${SITE_URL}${path}`;

/** Canonical URL for a route path (no trailing slash except the root). */
export const canonicalUrl = (path: string) =>
  absoluteUrl(path === "/" ? "/" : path.replace(/\/$/, ""));

type JsonLd = Record<string, unknown>;

/**
 * JSON for an inline <script> tag. Script contents are raw HTML to the
 * browser, so a value containing "</script>" (a credential name, job or
 * article title typed in the dashboard) would end the tag and run whatever
 * follows. Escaping <, > and & as \u escapes keeps the JSON identical to
 * parsers while making it inert as HTML; U+2028/2029 are escaped too.
 */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * The page's branded share card (scripts/og-images.mjs), if it has one. Job
 * postings share the Careers card; blog articles use their own cover photo.
 */
export function ogCardFor(path: string): { src: string; alt: string; title?: string } | undefined {
  const clean = path === "/" ? "/" : path.replace(/\/$/, "");
  return OG_IMAGES[clean] ?? (clean.startsWith("/careers/") ? OG_IMAGES["/careers"] : undefined);
}

/**
 * Builds a route's <head>: title, description, canonical, robots, Open Graph,
 * Twitter card and (optionally) a JSON-LD @graph for the page.
 */
export function pageHead({
  title,
  description,
  path,
  image = DEFAULT_IMAGE,
  imageAlt,
  type = "website",
  schema = [],
  noindex = false,
  card: explicitCard,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  schema?: JsonLd[];
  noindex?: boolean;
  /** A branded share card to use instead of the page's default (articles). */
  card?: { src: string; alt: string } | undefined;
}) {
  const url = canonicalUrl(path);
  // Articles keep their cover photo; every other page uses its branded card.
  const card = explicitCard ?? (type === "article" ? undefined : ogCardFor(path));
  const img = absoluteUrl(card?.src ?? image);
  const alt = card?.alt ?? imageAlt ?? title;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      {
        name: "robots",
        content: noindex
          ? "noindex, follow"
          : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      { property: "og:image", content: img },
      ...(card
        ? [
            { property: "og:image:width", content: String(OG_IMAGE_SIZE.width) },
            { property: "og:image:height", content: String(OG_IMAGE_SIZE.height) },
            { property: "og:image:type", content: "image/jpeg" },
          ]
        : []),
      { property: "og:image:alt", content: alt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: img },
      { name: "twitter:image:alt", content: alt },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: schema.length
      ? [
          {
            type: "application/ld+json",
            children: scriptJson({ "@context": "https://schema.org", "@graph": schema }),
          },
        ]
      : [],
  };
}
