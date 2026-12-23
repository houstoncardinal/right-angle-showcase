/**
 * A live SEO audit of the public site, run from the browser in /admin.
 *
 * It reads the sitemaps (the list of pages Google is told about), then loads
 * each page's server-rendered HTML — exactly what search engines receive —
 * and checks what they look at: status and redirects, title and description
 * (measured in pixels, the way Google truncates them), canonical, robots,
 * heading outline, content depth and readability, keyword placement, image
 * alt text and sizing, social preview and structured data (including the
 * fields Google requires for rich results).
 *
 * Across pages it maps the internal links (orphan and weakly linked pages,
 * broken links, linked pages missing from the sitemap), and finds duplicate
 * titles and pages competing for the same keyword. Nothing is guessed from
 * source files, so the numbers always match the site as it is right now.
 */
import { SBA_KEYWORDS } from "@/data/keywords";
import { keywordCoverage, sitePages } from "./seo-pages";

export type CheckLevel = "error" | "warning" | "pass";
export type Check = { id: string; level: CheckLevel; label: string; detail?: string | undefined };

export type KeywordUse = {
  phrase: string;
  name: string;
  /** In the title or description. */
  found: boolean;
  inTitle: boolean;
  inDescription: boolean;
  inH1: boolean;
  /** Times it appears in the page's main content. */
  inBody: number;
};

export type PageAudit = {
  path: string;
  group: string;
  name: string;
  status: number;
  /** The sitemap address redirects somewhere else. */
  redirectedTo: string;
  ms: number;
  bytes: number;
  title: string;
  description: string;
  /** Rendered width in Google's desktop result fonts (Arial 20px / 14px). */
  titlePx: number;
  descriptionPx: number;
  canonical: string;
  robots: string;
  lang: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: string;
  schemaTypes: string[];
  /** Required rich-result fields that are missing, e.g. "Article: author". */
  schemaGaps: string[];
  h1: string[];
  h2: number;
  /** The heading outline of the main content, e.g. [[1, "About us"], [2, "Our story"]]. */
  outline: [number, string][];
  /** Heading levels that skip one (an H2 followed by an H4). */
  skippedLevels: string[];
  words: number;
  /** Flesch reading ease, 0–100 (60+ reads easily). */
  readability: number;
  /** The most used two- and three-word phrases in the main content. */
  topPhrases: { phrase: string; count: number }[];
  images: number;
  imagesNoAlt: number;
  /** Images without width and height, which make the page jump as it loads. */
  imagesNoSize: number;
  internalLinks: number;
  /** Every page this one links to (paths). */
  links: string[];
  /** Links inside the main content (not the header, footer or breadcrumbs). */
  contentLinks: string[];
  /** Pages in the audit that link here, and how many do it from their content. */
  inbound: number;
  inboundContent: number;
  externalLinks: number;
  /** http:// images, scripts or styles on an https page. */
  insecure: number;
  keywords: KeywordUse[];
  checks: Check[];
  score: number;
};

export type SiteCheck = { id: string; label: string; ok: boolean; detail: string; href: string };

export type BrokenLink = { href: string; status: number; from: string[] };
export type Competition = { phrase: string; name: string; pages: string[] };

export type AuditResult = {
  at: string;
  pages: PageAudit[];
  site: SiteCheck[];
  score: number;
  /** Internal links that don't load. */
  broken: BrokenLink[];
  /** Pages that load and are linked, but aren't in the sitemap. */
  unlisted: { path: string; from: string[] }[];
  /** Several pages whose main target is the same keyword. */
  competing: Competition[];
};

export const GROUP_ORDER = [
  "Core",
  "Divisions",
  "Service lines",
  "Capabilities",
  "Markets",
  "Blog",
  "Careers",
];

export function groupOf(path: string) {
  if (/^\/divisions\/[^/]+\/[^/]+/.test(path)) return "Service lines";
  if (path.startsWith("/divisions/")) return "Divisions";
  if (path.startsWith("/capabilities/")) return "Capabilities";
  if (path.startsWith("/markets/")) return "Markets";
  if (path.startsWith("/blog")) return "Blog";
  if (path.startsWith("/careers")) return "Careers";
  return "Core";
}

const TITLE_MAX = 60;
const TITLE_MIN = 30;
const DESC_MAX = 160;
const DESC_MIN = 70;
/**
 * Google's desktop result is 600px wide for titles (Arial 20px) and trims
 * descriptions past about 985px of Arial 14px (the limit SEO crawlers such
 * as Screaming Frog use).
 */
export const TITLE_PX = 600;
export const DESC_PX = 985;

/** The lengths Google shows, for the length meters in /admin › Website & SEO. */
export const SEO_LIMITS = {
  title: { min: TITLE_MIN, max: TITLE_MAX },
  description: { min: DESC_MIN, max: DESC_MAX },
} as const;

/** A plain name for each kind of issue, for site-wide summaries. */
export const ISSUE_NAMES: Record<string, string> = {
  status: "Page doesn’t load",
  redirect: "Sitemap address redirects",
  title: "Title cut off or short",
  description: "Description cut off or short",
  robots: "Hidden from search",
  canonical: "Canonical link",
  h1: "Main heading (H1)",
  outline: "Heading levels skipped",
  words: "Thin content",
  readability: "Hard to read",
  alt: "Images without alt text",
  "img-size": "Images without a size",
  og: "No share image",
  social: "Incomplete social preview",
  schema: "Structured data",
  "schema-fields": "Rich result fields missing",
  keyword: "Main keyword not in the snippet",
  "keyword-h1": "Keyword not in the H1",
  "keyword-body": "Keyword barely in the content",
  orphan: "No links to this page",
  "few-links": "Few links from other pages",
  "dup-title": "Duplicate title",
  "dup-desc": "Duplicate description",
  competing: "Competes with another page",
  slow: "Slow server response",
  heavy: "Large page",
  insecure: "Insecure resources",
  lang: "Language not set",
};
const THIN = 250;
const SLOW_MS = 1500;
const HEAVY_BYTES = 600 * 1024;

async function fetchText(path: string) {
  const started = performance.now();
  const response = await fetch(path, { cache: "no-store", headers: { accept: "text/html,*/*" } });
  const text = await response.text();
  let redirectedTo = "";
  if (response.redirected) {
    try {
      redirectedTo = new URL(response.url).pathname;
    } catch {
      redirectedTo = response.url;
    }
  }
  return {
    status: response.status,
    text,
    ms: Math.round(performance.now() - started),
    redirectedTo,
  };
}

const trim = (value: string) => value.replace(/\/+$/, "") || "/";

const locs = (xml: string) =>
  [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => {
    try {
      return new URL(match[1]!).pathname;
    } catch {
      return match[1]!;
    }
  });

/** Every page in the sitemaps, in sitemap order, plus the site-wide checks. */
async function discover(): Promise<{ paths: string[]; site: SiteCheck[] }> {
  const [main, blog, robots, llms] = await Promise.all(
    ["/sitemap.xml", "/blog/sitemap.xml", "/robots.txt", "/llms.txt"].map((path) =>
      fetchText(path).catch(() => ({ status: 0, text: "", ms: 0, redirectedTo: "" })),
    ),
  );
  const mainPaths = main!.status === 200 ? locs(main!.text) : [];
  const blogPaths = blog!.status === 200 ? locs(blog!.text) : [];
  const paths = [...new Set([...mainPaths, ...blogPaths])];
  const robotsText = robots!.status === 200 ? robots!.text : "";
  const blocksAll = /^\s*Disallow:\s*\/\s*$/im.test(robotsText);
  const site: SiteCheck[] = [
    {
      id: "sitemap",
      label: "Sitemap",
      ok: mainPaths.length > 0,
      detail: mainPaths.length ? `${mainPaths.length} pages listed` : "Missing or empty",
      href: "/sitemap.xml",
    },
    {
      id: "blog-sitemap",
      label: "Blog sitemap",
      ok: blog!.status === 200,
      detail: blog!.status === 200 ? `${blogPaths.length} pages listed` : "Missing",
      href: "/blog/sitemap.xml",
    },
    {
      id: "robots",
      label: "robots.txt",
      ok: robots!.status === 200 && !blocksAll && /sitemap:/i.test(robotsText),
      detail:
        robots!.status !== 200
          ? "Missing"
          : blocksAll
            ? "Blocks every search engine"
            : /sitemap:/i.test(robotsText)
              ? "Open to search engines, points to the sitemaps"
              : "Doesn’t point to the sitemap",
      href: "/robots.txt",
    },
    {
      id: "llms",
      label: "AI profile (llms.txt)",
      ok: llms!.status === 200 && llms!.text.length > 200,
      detail:
        llms!.status === 200
          ? `${Math.round(llms!.text.length / 100) / 10}k characters for AI assistants`
          : "Missing",
      href: "/llms.txt",
    },
  ];
  return { paths, site };
}

const meta = (doc: Document, selector: string) =>
  doc.querySelector(selector)?.getAttribute("content")?.trim() ?? "";

/* ----------------------------------------------------- structured data -- */

/**
 * Fields Google needs before it shows a rich result for each type
 * (developers.google.com/search/docs/appearance/structured-data).
 * "a|b" passes with either.
 */
const REQUIRED_FIELDS: Record<string, string[]> = {
  Organization: ["name", "url"],
  LocalBusiness: ["name", "address"],
  GeneralContractor: ["name", "address"],
  ProfessionalService: ["name", "address"],
  Article: ["headline", "image", "datePublished", "author"],
  BlogPosting: ["headline", "image", "datePublished", "author"],
  NewsArticle: ["headline", "image", "datePublished", "author"],
  BreadcrumbList: ["itemListElement"],
  FAQPage: ["mainEntity"],
  JobPosting: ["title", "description", "datePosted", "hiringOrganization", "jobLocation"],
  Service: ["name", "provider|areaServed"],
  WebSite: ["name", "url"],
};

function readSchema(doc: Document) {
  const types = new Set<string>();
  const gaps = new Set<string>();
  const visit = (node: unknown, top: boolean) => {
    if (Array.isArray(node)) return node.forEach((item) => visit(item, top));
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    const raw = record["@type"];
    const list = typeof raw === "string" ? [raw] : Array.isArray(raw) ? raw : [];
    // Only whole entities are checked (not references like { "@id": … }).
    const entity = Object.keys(record).some((key) => !key.startsWith("@"));
    for (const type of list) {
      if (typeof type !== "string") continue;
      types.add(type);
      if (!entity || !top) continue;
      for (const field of REQUIRED_FIELDS[type] ?? []) {
        const has = field.split("|").some((name) => {
          const value = record[name];
          return Array.isArray(value) ? value.length > 0 : value !== undefined && value !== "";
        });
        if (!has) gaps.add(`${type}: ${field.replace("|", " or ")}`);
      }
    }
    if (record["@graph"]) visit(record["@graph"], true);
    for (const [key, value] of Object.entries(record))
      if (key !== "@graph" && value && typeof value === "object") visit(value, false);
  };
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
    try {
      visit(JSON.parse(script.textContent ?? ""), true);
    } catch {
      types.add("Invalid JSON-LD");
    }
  });
  return { types: [...types], gaps: [...gaps] };
}

/* ------------------------------------------------------------ text -- */

let measurer: CanvasRenderingContext2D | null = null;
/** Pixel width of text in Google's result font, or a character estimate. */
function textWidth(text: string, size: number) {
  if (!text) return 0;
  try {
    measurer ??= document.createElement("canvas").getContext("2d");
    if (measurer) {
      measurer.font = `${size}px Arial, Helvetica, sans-serif`;
      return Math.round(measurer.measureText(text).width);
    }
  } catch {
    /* no canvas */
  }
  return Math.round(text.length * size * 0.5);
}

const syllables = (word: string) => {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (clean.length <= 3) return 1;
  const groups = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "")
    .match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
};

/** Flesch reading ease of a block of text. */
function readingEase(text: string) {
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) ?? []).length);
  const words = text.split(/\s+/).filter((word) => /[a-z]/i.test(word));
  if (words.length < 30) return 100;
  const syll = words.reduce((sum, word) => sum + syllables(word), 0);
  const score = 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syll / words.length);
  return Math.max(0, Math.min(100, Math.round(score)));
}

const STOP = new Set(
  "a an and are as at be by for from has have in into is it its of on or our that the their this to we with you your us all can more will not any each than but also who what how when where which they them was were been being do does did such per via about over across".split(
    " ",
  ),
);

/** The phrases a page leans on most, from its main content. */
function topPhrases(text: string) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9&\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const counts = new Map<string, number>();
  for (const size of [2, 3]) {
    for (let index = 0; index + size <= words.length; index++) {
      const gram = words.slice(index, index + size);
      if (STOP.has(gram[0]!) || STOP.has(gram[size - 1]!)) continue;
      if (gram.some((word) => word.length < 2 || /^\d+$/.test(word))) continue;
      const phrase = gram.join(" ");
      counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
    }
  }
  const sorted = [...counts.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
  // Drop two-word phrases already covered by a three-word one used as often.
  const kept: { phrase: string; count: number }[] = [];
  for (const [phrase, count] of sorted) {
    if (kept.some((item) => item.phrase.includes(phrase) && item.count >= count)) continue;
    kept.push({ phrase, count });
    if (kept.length >= 8) break;
  }
  return kept;
}

const normalize = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")} `;

const occurrences = (haystack: string, needle: string) => {
  const target = normalize(needle).trim();
  if (!target) return 0;
  let count = 0;
  let index = haystack.indexOf(` ${target} `);
  while (index !== -1) {
    count++;
    index = haystack.indexOf(` ${target} `, index + target.length);
  }
  return count;
};

/* ------------------------------------------------------------ links -- */

/** A same-site page path from an href, or null for files, anchors and other sites. */
function internalPath(href: string | null): string | null {
  if (!href || href.startsWith("#") || /^(mailto|tel|sms|javascript):/i.test(href)) return null;
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    const path = trim(decodeURI(url.pathname));
    if (/\.(pdf|jpe?g|png|webp|avif|svg|gif|zip|docx?|xlsx?|txt|xml|ico|json)$/i.test(path))
      return null;
    if (/^\/(admin|api|media|_server|site-review)(\/|$)/.test(path)) return null;
    return path;
  } catch {
    return null;
  }
}

const names = new Map(sitePages.map((page) => [page.path, page.title]));

function auditHtml(
  path: string,
  status: number,
  html: string,
  ms: number,
  redirectedTo = "",
): PageAudit {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const title = doc.querySelector("title")?.textContent?.trim() ?? "";
  const description = meta(doc, 'meta[name="description"]');
  const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "";
  const robots = meta(doc, 'meta[name="robots"]');
  // Text as it reads on screen: nested spans and line breaks become spaces.
  const clean = (node: Element) => {
    const copy = node.cloneNode(true) as Element;
    copy.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
    copy.querySelectorAll("*").forEach((child) => child.append(" "));
    return (copy.textContent ?? "")
      .replace(/\s+/g, " ")
      .replace(/\s+([.,;:!?’”)])/g, "$1")
      .trim();
  };
  const h1 = [...doc.querySelectorAll("h1")].map(clean);
  const outline = [...doc.querySelectorAll("main h1, main h2, main h3, main h4, main h5, main h6")]
    .map((node): [number, string] => [Number(node.tagName.slice(1)), clean(node)])
    .filter(([, text]) => text);
  const skippedLevels: string[] = [];
  outline.reduce((previous, [level, text]) => {
    if (previous && level > previous + 1)
      skippedLevels.push(`H${previous} → H${level} (“${text.slice(0, 50)}”)`);
    return level;
  }, 0);

  const images = [...doc.querySelectorAll("body img")];
  const imagesNoAlt = images.filter((img) => !img.hasAttribute("alt")).length;
  const imagesNoSize = images.filter(
    (img) =>
      !(img.hasAttribute("width") && img.hasAttribute("height")) &&
      // Sized by its box instead (aspect ratio, fixed size, or filling a frame).
      !/\baspect-|\bsize-|\bh-\d|\bh-full|\binset-0|\babsolute\b/.test(
        `${img.getAttribute("class") ?? ""} ${img.parentElement?.getAttribute("class") ?? ""}`,
      ),
  ).length;

  const anchors = [...doc.querySelectorAll("a[href]")];
  const links = [
    ...new Set(
      anchors
        .map((link) => internalPath(link.getAttribute("href")))
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  const mainEl = doc.querySelector("main") ?? doc.body;
  const contentLinks = [
    ...new Set(
      [...(mainEl?.querySelectorAll("a[href]") ?? [])]
        .filter((link) => !link.closest("nav, header, footer"))
        .map((link) => internalPath(link.getAttribute("href")))
        .filter((value): value is string => Boolean(value) && value !== trim(path)),
    ),
  ];
  const externalLinks = new Set(
    anchors
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => /^https?:\/\//.test(href) && !href.includes(window.location.host)),
  ).size;
  const insecure = [...doc.querySelectorAll("img[src], script[src], link[rel=stylesheet][href]")]
    .map((node) => node.getAttribute("src") ?? node.getAttribute("href") ?? "")
    .filter((url) => url.startsWith("http://")).length;

  const main = mainEl?.cloneNode(true) as HTMLElement | undefined;
  main
    ?.querySelectorAll("script, style, noscript, svg, nav, footer, header")
    .forEach((node) => node.remove());
  // Words in separate elements stay separate; blocks end a sentence (for readability).
  main?.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
  main?.querySelectorAll("*").forEach((node) => node.append(" "));
  main
    ?.querySelectorAll("h1, h2, h3, h4, h5, h6, p, li, dt, dd, td, th, figcaption, blockquote")
    .forEach((node) => node.append(". "));
  const rawText = (main?.textContent ?? "").replace(/\s+/g, " ").trim();
  const bodyText = rawText.replace(/(\.\s*){2,}/g, ". ").replace(/([.!?])\s*\.\s/g, "$1 ");
  const words = bodyText.split(/\s+/).filter((word) => /\w/.test(word)).length;
  const schema = readSchema(doc);

  const body = normalize(bodyText);
  const titleText = normalize(title);
  const descText = normalize(description);
  const h1Text = normalize(h1.join(" "));
  const keywords: KeywordUse[] = keywordCoverage({
    group: "",
    title: "",
    path,
    metaTitle: title,
    description,
  }).map((keyword) => {
    const also = SBA_KEYWORDS.find((item) => item.phrase === keyword.phrase)?.also ?? [];
    const variants = [keyword.phrase, ...also];
    const any = (text: string) => variants.some((variant) => occurrences(text, variant) > 0);
    return {
      ...keyword,
      inTitle: any(titleText),
      inDescription: any(descText),
      inH1: any(h1Text),
      inBody: variants.reduce((sum, variant) => sum + occurrences(body, variant), 0),
    };
  });

  const audit: PageAudit = {
    path,
    group: groupOf(path),
    name: names.get(path) ?? h1[0] ?? title.split("|")[0]?.trim() ?? path,
    status,
    redirectedTo: redirectedTo && trim(redirectedTo) !== trim(path) ? redirectedTo : "",
    ms,
    bytes: html.length,
    title,
    description,
    titlePx: textWidth(title, 20),
    descriptionPx: textWidth(description, 14),
    canonical,
    robots,
    lang: doc.documentElement.getAttribute("lang") ?? "",
    ogTitle: meta(doc, 'meta[property="og:title"]'),
    ogDescription: meta(doc, 'meta[property="og:description"]'),
    ogImage: meta(doc, 'meta[property="og:image"]'),
    twitterCard: meta(doc, 'meta[name="twitter:card"]'),
    schemaTypes: schema.types,
    schemaGaps: schema.gaps,
    h1,
    h2: doc.querySelectorAll("h2").length,
    outline,
    skippedLevels,
    words,
    readability: readingEase(bodyText),
    topPhrases: topPhrases(rawText),
    images: images.length,
    imagesNoAlt,
    imagesNoSize,
    internalLinks: links.length,
    links,
    contentLinks,
    inbound: 0,
    inboundContent: 0,
    externalLinks,
    insecure,
    keywords,
    checks: [],
    score: 0,
  };
  audit.checks = pageChecks(audit);
  return audit;
}

function pageChecks(page: PageAudit): Check[] {
  const checks: Check[] = [];
  const add = (id: string, level: CheckLevel, label: string, detail?: string) =>
    checks.push({ id, level, label, detail });

  if (page.status !== 200) {
    add(
      "status",
      "error",
      `Page returns ${page.status || "no response"}`,
      "Search engines drop pages that don’t load.",
    );
    return checks;
  }
  add("status", "pass", "Page loads (200 OK)");

  if (page.redirectedTo)
    add(
      "redirect",
      "error",
      "The sitemap lists an address that redirects",
      `Goes to ${page.redirectedTo}. List the final address in the sitemap instead.`,
    );

  if (!page.title) add("title", "error", "No page title");
  else if (page.titlePx > TITLE_PX)
    add(
      "title",
      "warning",
      `Title gets cut off in Google (${page.titlePx}px of ${TITLE_PX}px)`,
      `${page.title.length} characters. Google trims the end with “…”.`,
    );
  else if (page.title.length < TITLE_MIN)
    add(
      "title",
      "warning",
      `Title is short (${page.title.length} characters)`,
      "Use the space to describe the service and place.",
    );
  else add("title", "pass", `Title fits in Google (${page.titlePx}px, ${page.title.length} chars)`);

  if (!page.description)
    add("description", "error", "No meta description", "Google will make up its own snippet.");
  else if (page.descriptionPx > DESC_PX)
    add(
      "description",
      "warning",
      `Description gets cut off (${page.descriptionPx}px of ${DESC_PX}px)`,
      `${page.description.length} characters. Keep the key point in the first 120.`,
    );
  else if (page.description.length < DESC_MIN)
    add(
      "description",
      "warning",
      `Description is short (${page.description.length} characters)`,
      `Aim for ${DESC_MIN}–${DESC_MAX}.`,
    );
  else add("description", "pass", `Description fits in Google (${page.description.length} chars)`);

  if (/noindex/i.test(page.robots))
    add(
      "robots",
      "error",
      "Page is set to noindex",
      "It’s in the sitemap but tells Google not to list it.",
    );
  else add("robots", "pass", "Search engines may list it");

  let canonicalPath = "";
  try {
    canonicalPath = page.canonical ? new URL(page.canonical, "https://x").pathname : "";
  } catch {
    canonicalPath = "";
  }
  if (!page.canonical)
    add("canonical", "warning", "No canonical link", "Helps Google pick the right address.");
  else if (trim(canonicalPath) !== trim(page.path))
    add("canonical", "error", "Canonical points to another page", page.canonical);
  else add("canonical", "pass", "Canonical link is correct");

  if (!page.h1.length) add("h1", "error", "No main heading (H1)");
  else if (page.h1.length > 1)
    add("h1", "warning", `${page.h1.length} main headings (H1)`, "Use one H1 per page.");
  else add("h1", "pass", "One main heading (H1)", page.h1[0]);

  if (page.skippedLevels.length)
    add(
      "outline",
      "warning",
      `Heading levels skip ${page.skippedLevels.length === 1 ? "once" : `${page.skippedLevels.length} times`}`,
      `${page.skippedLevels.slice(0, 2).join("; ")}. Google and screen readers read headings as an outline.`,
    );
  else if (page.outline.length > 1) add("outline", "pass", "Headings form a clean outline");

  if (page.words < THIN)
    add(
      "words",
      "warning",
      `Thin content (${page.words} words)`,
      `Pages with ${THIN}+ words rank more reliably.`,
    );
  else add("words", "pass", `${page.words.toLocaleString()} words of content`);

  if (page.words >= THIN && page.readability < 20)
    add(
      "readability",
      "warning",
      `Hard to read (reading ease ${page.readability}/100)`,
      "Shorter sentences and plainer words help visitors and AI summaries.",
    );
  else if (page.words >= THIN) add("readability", "pass", `Reading ease ${page.readability}/100`);

  if (page.imagesNoAlt)
    add(
      "alt",
      "warning",
      `${page.imagesNoAlt} image${page.imagesNoAlt === 1 ? "" : "s"} without alt text`,
    );
  else if (page.images) add("alt", "pass", `All ${page.images} images have alt text`);

  if (page.imagesNoSize > 2)
    add(
      "img-size",
      "warning",
      `${page.imagesNoSize} images without a set size`,
      "The page shifts as they load, which counts against Core Web Vitals (CLS).",
    );

  if (!page.ogImage)
    add(
      "og",
      "warning",
      "No social share image",
      "Links shared on LinkedIn or texts show a blank card.",
    );
  else add("og", "pass", "Social share image set");
  if (page.ogImage && (!page.ogTitle || !page.ogDescription || !page.twitterCard))
    add(
      "social",
      "warning",
      "Social preview is incomplete",
      [
        !page.ogTitle && "og:title",
        !page.ogDescription && "og:description",
        !page.twitterCard && "twitter:card",
      ]
        .filter(Boolean)
        .join(", ") + " missing.",
    );

  if (!page.schemaTypes.length)
    add("schema", "warning", "No structured data", "Structured data earns rich results in Google.");
  else if (page.schemaTypes.includes("Invalid JSON-LD"))
    add("schema", "error", "Structured data has a syntax error");
  else
    add(
      "schema",
      "pass",
      `Structured data: ${page.schemaTypes.slice(0, 4).join(", ")}${page.schemaTypes.length > 4 ? "…" : ""}`,
    );
  if (page.schemaGaps.length)
    add(
      "schema-fields",
      "warning",
      `${page.schemaGaps.length} required rich-result field${page.schemaGaps.length === 1 ? "" : "s"} missing`,
      page.schemaGaps.slice(0, 4).join(", "),
    );

  const mainKeyword = page.keywords[0];
  if (mainKeyword) {
    if (!mainKeyword.found)
      add(
        "keyword",
        "warning",
        `Main keyword “${mainKeyword.phrase}” isn’t in the title or description`,
      );
    else add("keyword", "pass", `Main keyword “${mainKeyword.phrase}” is in the snippet`);
    if (!mainKeyword.inH1 && page.h1.length)
      add(
        "keyword-h1",
        "warning",
        "Main keyword isn’t in the H1",
        `“${page.h1[0]}” doesn’t mention “${mainKeyword.phrase}”.`,
      );
    if (page.words >= THIN && mainKeyword.inBody < 2)
      add(
        "keyword-body",
        "warning",
        `“${mainKeyword.phrase}” appears ${mainKeyword.inBody === 0 ? "nowhere" : "once"} in the content`,
        "Use it naturally in the opening paragraph and a subheading.",
      );
  }

  if (page.ms > SLOW_MS)
    add(
      "slow",
      "warning",
      `Slow server response (${(page.ms / 1000).toFixed(1)}s)`,
      "Measured from your browser. Under 0.8s is good.",
    );
  if (page.bytes > HEAVY_BYTES)
    add(
      "heavy",
      "warning",
      `Large HTML (${Math.round(page.bytes / 1024)} KB)`,
      "Heavier pages load slower on phones.",
    );
  if (page.insecure)
    add(
      "insecure",
      "error",
      `${page.insecure} insecure (http://) resource${page.insecure === 1 ? "" : "s"}`,
    );

  if (!page.lang) add("lang", "warning", "Page language isn’t set");

  return checks;
}

const scoreOf = (checks: Check[]) =>
  Math.max(
    0,
    100 -
      checks.filter((check) => check.level === "error").length * 15 -
      checks.filter((check) => check.level === "warning").length * 4,
  );

async function pool<T>(items: T[], size: number, work: (item: T, index: number) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        await work(items[index]!, index);
      }
    }),
  );
}

/** Runs the audit, reporting progress as pages come back. */
export async function runAudit(
  onProgress: (done: number, total: number) => void,
): Promise<AuditResult> {
  const { paths, site } = await discover();
  const list = paths.length ? paths : sitePages.map((page) => page.path);
  const pages: PageAudit[] = new Array(list.length);
  let done = 0;
  onProgress(0, list.length);
  await pool(list, 4, async (path, index) => {
    try {
      const { status, text, ms, redirectedTo } = await fetchText(path);
      pages[index] = auditHtml(path, status, text, ms, redirectedTo);
    } catch {
      pages[index] = auditHtml(path, 0, "", 0);
    }
    onProgress(++done, list.length);
  });

  /* Internal links: who links where. */
  const known = new Set(pages.map((page) => trim(page.path)));
  const inbound = new Map<string, Set<string>>();
  const inboundContent = new Map<string, Set<string>>();
  for (const page of pages) {
    for (const link of page.links) {
      if (link === trim(page.path)) continue;
      if (!inbound.has(link)) inbound.set(link, new Set());
      inbound.get(link)!.add(page.path);
    }
    for (const link of page.contentLinks) {
      if (!inboundContent.has(link)) inboundContent.set(link, new Set());
      inboundContent.get(link)!.add(page.path);
    }
  }
  for (const page of pages) {
    const key = trim(page.path);
    page.inbound = inbound.get(key)?.size ?? 0;
    page.inboundContent = inboundContent.get(key)?.size ?? 0;
    if (page.status !== 200 || key === "/") continue;
    if (!page.inbound)
      page.checks.push({
        id: "orphan",
        level: "error",
        label: "No other page links here",
        detail: "Google finds and values pages through links. Link to it from a related page.",
      });
    else if (page.inboundContent < 2 && page.group !== "Core")
      page.checks.push({
        id: "few-links",
        level: "warning",
        label: `Linked from the content of ${page.inboundContent === 0 ? "no pages" : "only 1 page"}`,
        detail: `${page.inbound} pages link here, mostly from menus. Links inside related pages carry more weight.`,
      });
    else
      page.checks.push({
        id: "few-links",
        level: "pass",
        label: `Linked from ${page.inbound} pages (${page.inboundContent} in the content)`,
      });
  }

  /* Links to pages outside the sitemap: broken, or missing from it. */
  const outside = [...inbound.keys()].filter((path) => !known.has(path)).slice(0, 80);
  const broken: BrokenLink[] = [];
  const unlisted: AuditResult["unlisted"] = [];
  await pool(outside, 4, async (path) => {
    const from = [...(inbound.get(path) ?? [])];
    try {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) broken.push({ href: path, status: response.status, from });
      else if (!response.redirected) unlisted.push({ path, from });
    } catch {
      broken.push({ href: path, status: 0, from });
    }
  });
  broken.sort((a, b) => b.from.length - a.from.length);
  unlisted.sort((a, b) => b.from.length - a.from.length);

  /* Duplicate titles and descriptions compete with each other in Google. */
  const count = (pick: (page: PageAudit) => string) => {
    const seen = new Map<string, number>();
    for (const page of pages) {
      const value = pick(page).toLowerCase();
      if (value) seen.set(value, (seen.get(value) ?? 0) + 1);
    }
    return seen;
  };
  const titles = count((page) => page.title);
  const descriptions = count((page) => page.description);

  /* Pages whose main target keyword is the same. */
  const byKeyword = new Map<string, PageAudit[]>();
  for (const page of pages) {
    const phrase = page.keywords[0]?.phrase;
    if (!phrase || page.status !== 200) continue;
    byKeyword.set(phrase, [...(byKeyword.get(phrase) ?? []), page]);
  }
  const competing: Competition[] = [...byKeyword.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([phrase, list]) => ({
      phrase,
      name: list[0]!.keywords[0]!.name,
      pages: list.map((page) => page.path),
    }));

  for (const page of pages) {
    if (page.status === 200 && (titles.get(page.title.toLowerCase()) ?? 0) > 1)
      page.checks.push({ id: "dup-title", level: "error", label: "Same title as another page" });
    if (page.status === 200 && (descriptions.get(page.description.toLowerCase()) ?? 0) > 1)
      page.checks.push({
        id: "dup-desc",
        level: "warning",
        label: "Same description as another page",
      });
    const rivals = competing.find((entry) => entry.pages.includes(page.path));
    if (rivals)
      page.checks.push({
        id: "competing",
        level: "warning",
        label: `${rivals.pages.length - 1} other page${rivals.pages.length > 2 ? "s" : ""} target “${rivals.phrase}”`,
        detail: `${rivals.pages
          .filter((path) => path !== page.path)
          .slice(0, 3)
          .join(", ")}. Give each page its own main keyword so they don’t split rankings.`,
      });
    page.score = scoreOf(page.checks);
  }

  const score = pages.length
    ? Math.floor(pages.reduce((sum, page) => sum + page.score, 0) / pages.length)
    : 0;
  return { at: new Date().toISOString(), pages, site, score, broken, unlisted, competing };
}

const CACHE = "ras-seo-audit-v2";

export function cachedAudit(): AuditResult | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE);
    return raw ? (JSON.parse(raw) as AuditResult) : null;
  } catch {
    return null;
  }
}

export function cacheAudit(result: AuditResult) {
  try {
    window.sessionStorage.setItem(CACHE, JSON.stringify(result));
  } catch {
    /* full or private mode */
  }
}
