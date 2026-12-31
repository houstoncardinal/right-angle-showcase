/**
 * Image swaps for the public site (/admin › Images).
 *
 * Every image file the site can show is listed in src/data/image-library.json
 * (scripts/image-library.mjs). When someone removes a photo in /admin, an
 * override is saved under the "site-images" key of the site store: the original
 * path and what to show instead. Pages look every image up through
 * <SiteImg> (components/site/images), so the swap shows everywhere that
 * photo appears, with no code change or redeploy.
 *
 * Photos are swapped for another photo (never left as a hole in a layout),
 * either in /admin or by the client in review mode on the live site.
 * New photos can be uploaded (they live in the media library, /media/...)
 * and every photo's description can be edited. Partner and community logos
 * can be hidden. Icons, the RAS logo and credential badges are not changed
 * here: they belong to the brand or to /admin › Licenses & Credentials.
 */
import { IMAGE_ALT } from "@/data/image-catalog";
import libraryFile from "@/data/image-library.json";

export type LibraryImage = { src: string; width: number; height: number; bytes: number };

/** Every image file in public/images and public/brand. */
export const IMAGE_LIBRARY: readonly LibraryImage[] = libraryFile;

const BY_SRC = new Map(IMAGE_LIBRARY.map((image) => [image.src, image]));
export const libraryImage = (src: string) => BY_SRC.get(src);

export type ImageKind = "photo" | "logo" | "icon" | "badge" | "brand" | "upload" | "other";

export const KIND_LABEL: Record<ImageKind, string> = {
  photo: "Photos",
  logo: "Partner & community logos",
  icon: "Icons",
  badge: "Credential badges",
  brand: "RAS logo & app icons",
  upload: "Uploaded images",
  other: "Other images",
};

/** Normalises any image URL the site renders to the path the library uses. */
export function imagePath(src: string): string {
  const path = src.replace(/^https?:\/\/[^/]+/, "").split(/[?#]/)[0] ?? "";
  // A responsive WebP copy under /images/r/ (name-640.webp) stands for its original.
  const copy = /^\/images\/r\/(.+)-\d+\.webp$/.exec(path);
  if (copy) {
    const stem = `/images/${copy[1]}`;
    for (const ext of [".jpg", ".jpeg", ".png"]) if (BY_SRC.has(stem + ext)) return stem + ext;
  }
  return path || src;
}

export function kindOf(src: string): ImageKind {
  if (/^https?:\/\//.test(src)) return /credential/i.test(src) ? "badge" : "other";
  if (src.startsWith("/media/")) return "upload";
  if (src.startsWith("/brand/")) return "brand";
  if (/^\/images\/(field|ras)\//.test(src) || /^\/images\/hero-[^/]+\.(jpe?g|png|webp)$/.test(src))
    return "photo";
  if (src.startsWith("/images/logos/")) return "logo";
  if (src.startsWith("/images/badges/")) return "badge";
  if (/^\/images\/(icons|divisions|pillars)\//.test(src)) return "icon";
  return "other";
}

/** What /admin can do with an image of this kind. */
export function actionFor(kind: ImageKind): "replace" | "hide" | "locked" {
  if (kind === "photo" || kind === "upload") return "replace";
  if (kind === "logo") return "hide";
  return "locked";
}

/** Where the images that can't be changed here are managed. */
export const LOCKED_REASON: Partial<Record<ImageKind, { text: string; to?: string }>> = {
  icon: { text: "Division and service icons are part of the site’s design." },
  brand: { text: "The RAS logo and app icons are part of the brand." },
  badge: {
    text: "Credential badges come from Licenses & Credentials. Change or hide them there.",
    to: "/admin/credentials",
  },
  other: { text: "This image comes from another website or service." },
};

/** "/images/field/crane-lift-wide.jpg" → "Crane lift wide". */
export function imageName(src: string): string {
  const file = imagePath(src).split("/").pop() ?? src;
  const words = file
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\bras\b/gi, "RAS")
    .trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : file;
}

export type Shape = "landscape" | "portrait" | "square" | "wide";

export function shapeOf(width: number, height: number): Shape | null {
  if (!width || !height) return null;
  const ratio = width / height;
  if (ratio >= 2.1) return "wide";
  if (ratio > 1.12) return "landscape";
  if (ratio < 0.89) return "portrait";
  return "square";
}

/* ------------------------------------------------------------- Overrides -- */

export type SwapMode = "auto" | "manual" | "upload";

/** Where a change was made: /admin, or the client in review mode on the live site. */
export type ChangeSource = "admin" | "review";

export type ImageOverride = {
  /** The original image path, as written in the site's code and data. */
  src: string;
  /** What shows instead, or null when the image is hidden (logos). */
  replacement: string | null;
  /** auto: the best match was picked for you; manual: chosen; upload: a new photo. */
  mode: SwapMode;
  /** Alt text for an uploaded replacement ("" uses the photo catalog). */
  alt: string;
  /** Why it was removed (optional, shown in /admin). */
  reason: string;
  at: string;
  by: string;
  via?: ChangeSource;
};

export type ImageChange = {
  at: string;
  by: string;
  src: string;
  summary: string;
  via?: ChangeSource;
  /** What showed before and after this change (for before/after previews). */
  from?: string | null;
  to?: string | null;
};

/** A description written in /admin, replacing the photo catalog's. */
export type ImageAlt = { alt: string; at: string; by: string };

export type ImageSet = {
  overrides: Record<string, ImageOverride>;
  /** Edited descriptions (alt text), by image path. */
  alts?: Record<string, ImageAlt>;
  version: number;
  updatedAt: string;
  updatedBy: string;
  history: ImageChange[];
};

export const EMPTY_SET: ImageSet = {
  overrides: {},
  version: 0,
  updatedAt: "",
  updatedBy: "",
  history: [],
};

/** What a page shows for an image: another photo, or nothing (null). */
export type Swap = { src: string | null; alt: string };

/** The published swaps, keyed by original path. Small: only changed images. */
export type PublicImages = {
  swaps: Record<string, Swap>;
  version: number;
  updatedAt: string;
  status: "live" | "unavailable";
};

export const EMPTY_PUBLIC: PublicImages = {
  swaps: {},
  version: 0,
  updatedAt: "",
  status: "live",
};

/**
 * Follows replacements to the image that actually shows: if photo A was
 * replaced by B and B was later removed in favour of C, A shows C. Never
 * loops, whatever is stored.
 */
export function resolveImage(
  overrides: Record<string, ImageOverride>,
  src: string,
): { src: string | null; via: ImageOverride | null } {
  let current: string = src;
  let via: ImageOverride | null = null;
  const seen = new Set<string>();
  for (;;) {
    const override = overrides[current];
    if (!override || seen.has(current)) return { src: current, via };
    seen.add(current);
    via = override;
    if (override.replacement === null) return { src: null, via };
    current = override.replacement;
  }
}

/** The description a photo is shown with: edited, given on upload, catalogued, or its name. */
export function describe(set: Pick<ImageSet, "alts">, src: string, given = ""): string {
  return set.alts?.[src]?.alt || given || IMAGE_ALT[src] || imageName(src);
}

export function toPublic(set: ImageSet): PublicImages {
  const swaps: Record<string, Swap> = {};
  for (const [src, edit] of Object.entries(set.alts ?? {})) swaps[src] = { src, alt: edit.alt };
  for (const src of Object.keys(set.overrides)) {
    const { src: shown, via } = resolveImage(set.overrides, src);
    swaps[src] = { src: shown, alt: shown === null ? "" : describe(set, shown, via?.alt) };
  }
  return { swaps, version: set.version, updatedAt: set.updatedAt, status: "live" };
}

/* ------------------------------------------------------------ Page usage -- */

/** One place an image appears, found by scanning the rendered pages. */
export type ImageUse = {
  /** Page path, or "*" for something on every page (header, footer). */
  page: string;
  title: string;
  /** The section's name (its heading or label). */
  section: string;
  /** 1-based order among the images on the page. */
  position: number;
  /** In the first section a visitor sees. */
  top: boolean;
};

export type UsageReport = {
  scannedAt: string;
  scannedBy: string;
  pages: number;
  /** Original image path → where it appears. */
  uses: Record<string, ImageUse[]>;
  failed: string[];
};

export const EMPTY_USAGE: UsageReport = {
  scannedAt: "",
  scannedBy: "",
  pages: 0,
  uses: {},
  failed: [],
};

/**
 * Folds an image that sits in the same section of (nearly) every page into
 * one "every page" entry, so the header and footer don't list 70 pages.
 */
export function foldSitewide(
  found: {
    page: string;
    title: string;
    src: string;
    section: string;
    position: number;
    top: boolean;
  }[],
  pages: number,
): Record<string, ImageUse[]> {
  const pagesOf = new Map<string, Set<string>>();
  for (const use of found) {
    const key = `${use.src}\u0000${use.section}`;
    if (!pagesOf.has(key)) pagesOf.set(key, new Set());
    pagesOf.get(key)!.add(use.page);
  }
  const sitewide = new Set(
    [...pagesOf]
      .filter(([, set]) => pages >= 8 && set.size >= Math.ceil(pages * 0.8))
      .map(([key]) => key),
  );
  const uses: Record<string, ImageUse[]> = {};
  const added = new Set<string>();
  for (const use of found) {
    const key = `${use.src}\u0000${use.section}`;
    const list = (uses[use.src] ??= []);
    if (sitewide.has(key)) {
      if (added.has(key)) continue;
      added.add(key);
      list.push({ page: "*", title: "Every page", section: use.section, position: 0, top: false });
    } else {
      list.push({
        page: use.page,
        title: use.title,
        section: use.section,
        position: use.position,
        top: use.top,
      });
    }
  }
  return uses;
}
