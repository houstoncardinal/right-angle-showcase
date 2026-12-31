/**
 * Finds where every image appears by reading the website's own pages, the
 * same HTML a visitor gets: each page in the sitemap is fetched from this
 * site, and every <img> is recorded with its page, the section it sits in
 * (that section's heading or label), its order on the page and whether it
 * is in the first section a visitor sees. Runs in the admin's browser; the
 * result is saved so everyone sees it.
 */
import { foldSitewide, imagePath, type UsageReport } from "@/lib/images/model";

const CONCURRENCY = 6;

const clean = (text: string | null | undefined, max = 80) => {
  const value = (text ?? "").replace(/\s+/g, " ").trim();
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
};

/** The pages to scan: everything in the sitemap, as paths on this site. */
async function sitemapPaths(): Promise<string[]> {
  const response = await fetch("/sitemap.xml", { cache: "no-store" });
  if (!response.ok) throw new Error("The sitemap couldn’t be read.");
  const xml = await response.text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => {
    try {
      return new URL(match[1]!.replace(/&amp;/g, "&")).pathname;
    } catch {
      return match[1]!;
    }
  });
  return [...new Set(["/", ...paths])];
}

const BLOCKS = "section, article, aside, nav, figure, [role=region]";

/** Text of an element with a space between its parts ("contractor." + "A long-term…"). */
const textOf = (element: Element | null | undefined) => {
  if (!element) return "";
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  while (walker.nextNode()) parts.push(walker.currentNode.nodeValue ?? "");
  return parts.join(" ").replace(/\s+([.,;:!?])/g, "$1");
};

function sectionName(image: Element, doc: Document): string {
  if (image.closest("header") && !image.closest("main")) return "Site header";
  if (image.closest("footer") && !image.closest("main")) return "Footer";
  let block = image.closest(BLOCKS);
  while (block) {
    const label = block.getAttribute("aria-label");
    if (label) return clean(label);
    const labelledBy = block.getAttribute("aria-labelledby");
    if (labelledBy) {
      const text = labelledBy
        .split(/\s+/)
        .map((id) => textOf(doc.getElementById(id)))
        .join(" ");
      if (clean(text)) return clean(text);
    }
    const heading = block.querySelector("h1, h2, h3, figcaption");
    if (heading && clean(textOf(heading))) return clean(textOf(heading));
    block = block.parentElement?.closest(BLOCKS) ?? null;
  }
  return "Page content";
}

type Found = Parameters<typeof foldSitewide>[0];

function readPage(page: string, html: string): Found {
  const doc = new DOMParser().parseFromString(html, "text/html");
  // "Safety Division | Right Angle Solutions" → "Safety Division".
  const title = clean(doc.title.split(" | ")[0], 90) || page;
  const main = doc.querySelector("main");
  // The hero: the innermost section around an image that also holds the page title.
  const heading = main?.querySelector("h1");
  const found: Found = [];
  let position = 0;
  for (const image of doc.querySelectorAll("img")) {
    if (image.closest("noscript, template")) continue;
    const raw = image.getAttribute("data-img") || image.getAttribute("src") || "";
    if (!raw || raw.startsWith("data:")) continue;
    const inMain = Boolean(main?.contains(image));
    if (inMain) position += 1;
    found.push({
      page,
      title,
      src: imagePath(raw),
      section: sectionName(image, doc),
      position: inMain ? position : 0,
      top: Boolean(heading && image.closest(BLOCKS)?.contains(heading)),
    });
  }
  return found;
}

export async function scanSite({
  by,
  previous,
  keep,
  onProgress,
  signal,
}: {
  by: string;
  /** The last report, to keep where hidden logos were (they no longer render). */
  previous: UsageReport;
  keep: string[];
  onProgress: (done: number, total: number) => void;
  signal?: AbortSignal;
}): Promise<UsageReport> {
  const paths = await sitemapPaths();
  const found: Found = [];
  const failed: string[] = [];
  let next = 0;
  let done = 0;
  onProgress(0, paths.length);

  const worker = async () => {
    while (next < paths.length) {
      if (signal?.aborted) return;
      const page = paths[next++]!;
      try {
        const response = await fetch(page, {
          headers: { accept: "text/html" },
          cache: "no-store",
          ...(signal ? { signal } : {}),
        });
        if (!response.ok) throw new Error(String(response.status));
        found.push(...readPage(page, await response.text()));
      } catch {
        if (!signal?.aborted) failed.push(page);
      }
      done += 1;
      onProgress(done, paths.length);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (signal?.aborted) throw new DOMException("Scan stopped", "AbortError");

  const scanned = paths.length - failed.length;
  const uses = foldSitewide(found, scanned);
  for (const src of keep)
    if (!uses[src]?.length && previous.uses[src]) uses[src] = previous.uses[src]!;
  return { scannedAt: new Date().toISOString(), scannedBy: by, pages: scanned, uses, failed };
}
