/**
 * Picks the best photo to show in place of one that was removed.
 *
 * Each candidate photo is scored on:
 *  - subject: how much its description (the photo catalog) and file name
 *    share with the removed photo, weighting rare words (crane, rescue)
 *    above common ones (crew, site);
 *  - shape: landscape for landscape, portrait for portrait, so the layout
 *    crops it the same way;
 *  - size: big enough for where the removed photo was shown;
 *  - variety: not already on the same pages, and ideally not used at all;
 *  - collection: an RAS project photo for an RAS project photo.
 *
 * Removed and hidden images are never suggested. The same inputs always give
 * the same answer, and every suggestion says why it was chosen.
 */
import { IMAGE_ALT } from "@/data/image-catalog";
import {
  IMAGE_LIBRARY,
  imageName,
  kindOf,
  libraryImage,
  resolveImage,
  shapeOf,
  type ImageOverride,
  type ImageSet,
  type ImageUse,
  type LibraryImage,
} from "./model";

export type Suggestion = {
  src: string;
  /** 0–100, how well it fits. */
  match: number;
  /** Plain-language reasons, best first. */
  reasons: string[];
  /** Something to know before choosing it. */
  caution?: string;
};

const STOP = new Set(
  `a an the and or with without in on of at to for from by into onto over under beside near during
  inside outside its their his her two three four five ras team member members site large small new
  newly being while after before above below around this that front back side view wide close
  closeup panorama shot photo image scene overall behind nearby ready staged work
  working perform performing`.split(/\s+/),
);

/** Two-word terms kept together, and how they read in a reason. */
const PHRASES: Record<string, string> = {
  hardhats: "hard hats",
  safetyvests: "safety vests",
  hivis: "high-visibility gear",
};

function stem(word: string) {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** The words that describe a photo, with the readable form of each. */
function wordsOf(src: string, alt: Record<string, string>) {
  const text = `${alt[src] ?? ""} ${imageName(src)}`
    .toLowerCase()
    .replace(/\bhard hats?\b/g, "hardhats")
    .replace(/\bsafety vests?\b/g, "safetyvests")
    .replace(/\bhigh[- ]visibility\b/g, "hivis");
  const words = new Map<string, string>();
  for (const raw of text.split(/[^a-z]+/)) {
    if (raw.length < 3 || STOP.has(raw)) continue;
    const key = stem(raw);
    if (!words.has(key)) words.set(key, PHRASES[raw] ?? raw);
  }
  return words;
}

type Usage = Record<string, ImageUse[]>;

/** The pages each image currently shows on, taking saved swaps into account. */
export function shownPages(usage: Usage, overrides: Record<string, ImageOverride>) {
  const pages = new Map<string, Set<string>>();
  for (const [original, uses] of Object.entries(usage)) {
    const shown = resolveImage(overrides, original).src;
    if (!shown) continue;
    const set = pages.get(shown) ?? new Set<string>();
    for (const use of uses) set.add(use.page);
    pages.set(shown, set);
  }
  return pages;
}

export function suggestReplacements(
  target: string,
  {
    alt,
    usage,
    overrides,
    library = IMAGE_LIBRARY,
    limit = 12,
  }: {
    alt: Record<string, string>;
    usage: Usage;
    overrides: Record<string, ImageOverride>;
    library?: readonly LibraryImage[];
    limit?: number;
  },
): Suggestion[] {
  const photos = library.filter((image) => ["photo", "upload"].includes(kindOf(image.src)));
  const vocab = new Map(photos.map((image) => [image.src, wordsOf(image.src, alt)]));
  const df = new Map<string, number>();
  for (const words of vocab.values())
    for (const key of words.keys()) df.set(key, (df.get(key) ?? 0) + 1);
  const idf = (key: string) => Math.log((photos.length + 1) / ((df.get(key) ?? 0) + 1)) + 1;
  const norm = (words: Map<string, string>) =>
    Math.sqrt([...words.keys()].reduce((sum, key) => sum + idf(key) ** 2, 0)) || 1;

  const targetWords = vocab.get(target) ?? wordsOf(target, alt);
  const targetNorm = norm(targetWords);
  const targetImage = library.find((image) => image.src === target) ?? libraryImage(target);
  const targetRatio = targetImage?.height ? targetImage.width / targetImage.height : 1.5;
  const folder = (src: string) => src.split("/")[2] ?? "";

  const shown = shownPages(usage, overrides);
  const targetPages = new Set((usage[target] ?? []).map((use) => use.page));

  const scored = photos
    .filter((image) => image.src !== target && !(image.src in overrides))
    .map((image): Suggestion & { score: number } => {
      const words = vocab.get(image.src)!;
      const shared = [...words.keys()].filter((key) => targetWords.has(key));
      const subject =
        shared.reduce((sum, key) => sum + idf(key) ** 2, 0) / (targetNorm * norm(words));

      const ratio = image.height ? image.width / image.height : 1.5;
      const shape = Math.max(0, 1 - Math.abs(Math.log(ratio / targetRatio)) / Math.log(2));
      const size = targetImage?.width ? Math.min(1, image.width / (targetImage.width * 0.75)) : 1;

      const pages = shown.get(image.src) ?? new Set<string>();
      const clash = [...pages].filter((page) => targetPages.has(page) || page === "*");
      const elsewhere = [...pages].filter((page) => !targetPages.has(page)).length;
      const variety = clash.length ? 0 : 1 / (1 + elsewhere);
      const sameFolder = folder(image.src) === folder(target) ? 1 : 0;

      // Descriptions of the same scene rarely overlap more than ~55%, so that counts as a full match.
      const subjectScore = Math.min(1, subject / 0.55);
      const score =
        0.6 * subjectScore +
        0.17 * shape +
        0.08 * size +
        0.1 * variety +
        0.05 * sameFolder -
        (clash.length ? 0.35 : 0);

      const reasons: string[] = [];
      const topics = shared
        .sort((a, b) => idf(b) - idf(a))
        .slice(0, 3)
        .map((key) => words.get(key)!);
      if (topics.length && subject >= 0.08) reasons.push(`Same subject: ${topics.join(", ")}`);
      const imageShape = shapeOf(image.width, image.height);
      if (shape >= 0.85 && imageShape) reasons.push(`Same ${imageShape} shape`);
      else if (shape >= 0.55) reasons.push("Similar shape");
      if (!clash.length)
        reasons.push(
          pages.size === 0
            ? "Not used anywhere on the site yet"
            : `Not on the same page (used on ${pages.size} other ${pages.size === 1 ? "page" : "pages"})`,
        );
      if (sameFolder)
        reasons.push(
          folder(image.src) === "ras"
            ? "Also an RAS project photo"
            : folder(image.src) === "blog"
              ? "Also an uploaded photo"
              : "From the same photo set",
        );

      let caution: string | undefined;
      if (clash.length) caution = "Already shown on the same page";
      else if (shape < 0.55)
        caution = `${imageShape === "portrait" ? "Tall" : "Different"} shape: it will be cropped more`;
      else if (size < 0.7) caution = "Smaller than the original: may look soft on big screens";

      return {
        src: image.src,
        score,
        match: Math.max(1, Math.min(99, Math.round(100 * score))),
        reasons: reasons.length ? reasons : ["Closest available photo"],
        ...(caution ? { caution } : {}),
      };
    })
    .sort((a, b) => b.score - a.score || a.src.localeCompare(b.src));

  return scored.slice(0, limit).map(({ score: _score, ...rest }) => rest);
}

/**
 * Every photo that can stand in for another: the library's photos plus the
 * uploaded ones, each with its current description (edited in /admin,
 * written on upload, or from the photo catalog).
 */
export function photoPool(
  set: Pick<ImageSet, "alts">,
  uploads: readonly {
    src: string;
    alt: string;
    width: number;
    height: number;
    bytes: number;
    name?: string;
  }[],
) {
  const alt: Record<string, string> = { ...IMAGE_ALT };
  // An upload without a description is matched on its file name ("crane-lift.jpg").
  for (const upload of uploads)
    if (upload.alt || upload.name) alt[upload.src] = upload.alt || imageName(upload.name ?? "");
  for (const [src, edit] of Object.entries(set.alts ?? {})) alt[src] = edit.alt;
  const library: LibraryImage[] = [
    ...IMAGE_LIBRARY,
    ...uploads.map(({ src, width, height, bytes }) => ({ src, width, height, bytes })),
  ];
  return { alt, library };
}
