/**
 * Server-only storage for image swaps: one document under the "site-images"
 * key of the site store (Supabase `app_state` when connected), plus the
 * latest page scan under "site-images-usage". Changes go through
 * `store.update`, which re-reads and retries if two people save at the same
 * moment. Uploaded photos live in the media library (blog-store), the same
 * one the blog uses.
 */
import { kv } from "../store";
import {
  EMPTY_PUBLIC,
  EMPTY_SET,
  EMPTY_USAGE,
  actionFor,
  imageName,
  kindOf,
  libraryImage,
  resolveImage,
  toPublic,
  type ChangeSource,
  type ImageOverride,
  type ImageSet,
  type PublicImages,
  type SwapMode,
  type UsageReport,
} from "./model";

const KEY = "site-images";
const USAGE_KEY = "site-images-usage";
const HISTORY = 120;

/** The last swaps read successfully, served if a later read fails. */
let lastGood: PublicImages | null = null;

export async function readPublic(): Promise<PublicImages> {
  try {
    const set = await (await kv()).get<ImageSet>(KEY);
    lastGood = toPublic(set ?? EMPTY_SET);
    return lastGood;
  } catch (error) {
    console.warn("[images] read failed", error);
    return { ...(lastGood ?? EMPTY_PUBLIC), status: "unavailable" };
  }
}

const uploadsList = () =>
  import("../blog-store").then(({ mediaLibrary }) => mediaLibrary()).catch(() => []);

export async function readAdmin() {
  const store = await kv();
  const [set, usage, uploads] = await Promise.all([
    store.get<ImageSet>(KEY),
    store.get<UsageReport>(USAGE_KEY),
    uploadsList(),
  ]);
  return {
    set: set ?? EMPTY_SET,
    usage: usage ?? EMPTY_USAGE,
    uploads: uploads
      .filter((item) => !item.src.endsWith(".svg"))
      .map((item) => ({
        id: item.id,
        src: item.src,
        alt: item.alt,
        width: item.width ?? 0,
        height: item.height ?? 0,
        bytes: item.size,
        name: item.name,
        uploadedAt: item.uploadedAt,
      })),
    storage: store.mode,
  };
}

export class ImageError extends Error {}

async function change(
  actor: string,
  src: string,
  via: ChangeSource,
  apply: (set: ImageSet) => {
    set: ImageSet;
    summary: string;
    from?: string | null;
    to?: string | null;
  },
): Promise<ImageSet> {
  const next = await (
    await kv()
  ).update<ImageSet>(KEY, (current) => {
    const { set, summary, from, to } = apply(structuredClone(current ?? EMPTY_SET));
    const at = new Date().toISOString();
    return {
      ...set,
      version: (current?.version ?? 0) + 1,
      updatedAt: at,
      updatedBy: actor,
      history: [
        {
          at,
          by: actor,
          src,
          summary,
          via,
          ...(from !== undefined ? { from } : {}),
          ...(to !== undefined ? { to } : {}),
        },
        ...(current?.history ?? []),
      ].slice(0, HISTORY),
    };
  });
  lastGood = toPublic(next);
  return next;
}

/** A library photo or logo, or an uploaded photo. */
async function known(src: string) {
  if (libraryImage(src)) return true;
  if (kindOf(src) !== "upload") return false;
  return (await uploadsList()).some((item) => item.src === src);
}

/** Shows `replacement` wherever `src` appears, or hides `src` (logos only). */
export async function replace(
  input: {
    src: string;
    replacement: string | null;
    mode: SwapMode;
    alt: string;
    reason: string;
    via: ChangeSource;
  },
  actor: string,
) {
  const { src, replacement } = input;
  const action = actionFor(kindOf(src));
  if (action === "locked" || !(await known(src)))
    throw new ImageError("That image can’t be changed here.");
  if (replacement === null && action !== "hide")
    throw new ImageError("A photo needs another photo in its place, so the layout stays whole.");
  if (replacement !== null) {
    if (action !== "replace") throw new ImageError("Logos can be hidden, not replaced.");
    if (replacement === src) throw new ImageError("Pick a different photo.");
    if (actionFor(kindOf(replacement)) !== "replace" || !(await known(replacement)))
      throw new ImageError("That replacement isn’t in the photo library.");
  }

  return change(actor, src, input.via, (set) => {
    if (replacement !== null && set.overrides[replacement])
      throw new ImageError("That photo was taken off the site. Pick another one.");
    const was = set.overrides[src];
    const from = resolveImage(set.overrides, src).src;
    const override: ImageOverride = {
      src,
      replacement,
      mode: input.mode,
      alt: input.alt.trim(),
      reason: input.reason.trim(),
      at: new Date().toISOString(),
      by: actor,
      via: input.via,
    };
    set.overrides[src] = override;
    const name = imageName(src);
    const summary =
      replacement === null
        ? `Hid ${name}`
        : `${was ? "Changed the replacement for" : "Replaced"} ${name} with ${imageName(replacement)}${
            input.mode === "auto" ? " (best match)" : ""
          }`;
    return { set, summary, from, to: resolveImage(set.overrides, src).src };
  });
}

/** Puts the original image back everywhere. */
export function restore(src: string, actor: string, via: ChangeSource) {
  return change(actor, src, via, (set) => {
    if (!set.overrides[src]) throw new ImageError("That image is already showing.");
    const from = resolveImage(set.overrides, src).src;
    delete set.overrides[src];
    return { set, summary: `Restored ${imageName(src)}`, from, to: src };
  });
}

/** Saves a photo's description (alt text); empty puts the catalog's back. */
export async function setDescription(src: string, alt: string, actor: string) {
  if (actionFor(kindOf(src)) !== "replace" || !(await known(src)))
    throw new ImageError("Only photos have descriptions here.");
  const text = alt.trim();
  return change(actor, src, "admin", (set) => {
    const alts = { ...set.alts };
    if (text) alts[src] = { alt: text, at: new Date().toISOString(), by: actor };
    else delete alts[src];
    return {
      set: { ...set, alts },
      summary: text
        ? `Described ${imageName(src)}: “${text.slice(0, 80)}”`
        : `Reset the description of ${imageName(src)}`,
    };
  });
}

/** Deletes an uploaded photo that isn't shown anywhere. */
export async function deleteUpload(src: string, actor: string) {
  const store = await kv();
  const [uploads, usage, set] = await Promise.all([
    uploadsList(),
    store.get<UsageReport>(USAGE_KEY),
    store.get<ImageSet>(KEY),
  ]);
  const item = uploads.find((upload) => upload.src === src);
  if (!item) throw new ImageError("That photo was already deleted.");
  const overrides = set?.overrides ?? {};
  const standsIn = Object.keys(overrides).filter(
    (key) => key !== src && resolveImage(overrides, key).src === src,
  );
  if (standsIn.length)
    throw new ImageError(
      `It’s showing in place of ${imageName(standsIn[0]!)}. Choose another photo there first.`,
    );
  if (usage?.uses[src]?.length && !overrides[src])
    throw new ImageError(
      "It’s used on the website (for example as a blog cover). Replace it first, then delete it.",
    );
  await Promise.all([
    store.remove(`blog/media/${item.id}`),
    store.remove(`blog/media-index/${item.id}`),
  ]);
  return change(actor, src, "admin", (next) => {
    delete next.overrides[src];
    if (next.alts) delete next.alts[src];
    return { set: next, summary: `Deleted the uploaded photo ${item.name}` };
  });
}

export async function saveUsage(report: UsageReport) {
  await (await kv()).set(USAGE_KEY, report);
  return report;
}
