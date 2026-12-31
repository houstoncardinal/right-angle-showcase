import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { IMAGE_ALT } from "@/data/image-catalog";
import { photoPool, suggestReplacements } from "./match";
import {
  IMAGE_LIBRARY,
  actionFor,
  foldSitewide,
  imagePath,
  kindOf,
  resolveImage,
  toPublic,
  type ImageOverride,
  type ImageSet,
} from "./model";

const override = (src: string, replacement: string | null): ImageOverride => ({
  src,
  replacement,
  mode: "manual",
  alt: "",
  reason: "",
  at: "2026-12-31T00:00:00.000Z",
  by: "Test",
});

const CRANE = "/images/field/crane-lift-wide.jpg";
const MOBILIZE = "/images/field/crane-mobilization.jpg";

describe("image library", () => {
  it("lists every image file (run npm run images:library after adding or removing one)", () => {
    const root = join(process.cwd(), "public");
    const files: string[] = [];
    const walk = (dir: string) => {
      if (["images/r", "og"].includes(relative(root, dir))) return;
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(jpe?g|png|svg|webp|gif|avif)$/i.test(name))
          files.push(`/${relative(root, path)}`);
      }
    };
    walk(join(root, "images"));
    walk(join(root, "brand"));
    expect(IMAGE_LIBRARY.map((image) => image.src).sort()).toEqual(files.sort());
  });

  it("knows what each kind of image can do", () => {
    expect(kindOf(CRANE)).toBe("photo");
    expect(kindOf("/images/hero-site-lead.jpg")).toBe("photo");
    expect(kindOf("/images/logos/partner-lvt.svg")).toBe("logo");
    expect(kindOf("/images/badges/nsc.svg")).toBe("badge");
    expect(kindOf("/images/divisions/safety-dark.svg")).toBe("icon");
    expect(kindOf("/brand/ras-logo.svg")).toBe("brand");
    expect(actionFor("photo")).toBe("replace");
    expect(actionFor("logo")).toBe("hide");
    expect(actionFor("brand")).toBe("locked");
  });

  it("reads responsive copies as their original", () => {
    expect(imagePath("/images/r/field/crane-lift-wide-800.webp")).toBe(CRANE);
    expect(imagePath(`https://example.com${CRANE}?v=2`)).toBe(CRANE);
  });
});

describe("image swaps", () => {
  it("follows replacements to the photo that shows, without looping", () => {
    const overrides = {
      a: override("a", "b"),
      b: override("b", "c"),
      x: override("x", "y"),
      y: override("y", "x"),
    };
    expect(resolveImage(overrides, "a").src).toBe("c");
    expect(resolveImage(overrides, "c").src).toBe("c");
    expect(["x", "y"]).toContain(resolveImage(overrides, "x").src);
    expect(resolveImage({ logo: override("logo", null) }, "logo").src).toBeNull();
  });

  it("publishes the replacement with its own description", () => {
    const set: ImageSet = {
      overrides: { [CRANE]: override(CRANE, MOBILIZE) },
      version: 1,
      updatedAt: "",
      updatedBy: "",
      history: [],
    };
    expect(toPublic(set).swaps[CRANE]).toEqual({ src: MOBILIZE, alt: IMAGE_ALT[MOBILIZE] });
  });
});

describe("best match", () => {
  it("suggests a photo of the same subject and never a removed one", () => {
    const suggestions = suggestReplacements(CRANE, { alt: IMAGE_ALT, usage: {}, overrides: {} });
    expect(suggestions[0]?.src).toMatch(/crane/);
    expect(suggestions[0]?.reasons.join(" ")).toMatch(/Same subject/);

    const removed = suggestions[0]!.src;
    const next = suggestReplacements(CRANE, {
      alt: IMAGE_ALT,
      usage: {},
      overrides: { [removed]: override(removed, CRANE) },
    });
    expect(next.map((suggestion) => suggestion.src)).not.toContain(removed);
    expect(next.map((suggestion) => suggestion.src)).not.toContain(CRANE);
  });

  it("avoids photos already on the same page", () => {
    const top = suggestReplacements(CRANE, { alt: IMAGE_ALT, usage: {}, overrides: {} })[0]!.src;
    const usage = {
      [CRANE]: [{ page: "/about", title: "About", section: "Hero", position: 1, top: true }],
      [top]: [{ page: "/about", title: "About", section: "Gallery", position: 4, top: false }],
    };
    const ranked = suggestReplacements(CRANE, { alt: IMAGE_ALT, usage, overrides: {}, limit: 500 });
    expect(ranked[0]!.src).not.toBe(top);
    expect(ranked.find((suggestion) => suggestion.src === top)?.caution).toMatch(/same page/);
  });

  it("only offers photos", () => {
    for (const suggestion of suggestReplacements(CRANE, {
      alt: IMAGE_ALT,
      usage: {},
      overrides: {},
      limit: 500,
    }))
      expect(kindOf(suggestion.src)).toBe("photo");
  });
});

describe("page scan", () => {
  it("folds header and footer images into one 'every page' entry", () => {
    const found = Array.from({ length: 10 }, (_, index) => [
      {
        page: `/p${index}`,
        title: `P${index}`,
        src: "/brand/ras-logo.svg",
        section: "Site header",
        position: 0,
        top: false,
      },
      {
        page: `/p${index}`,
        title: `P${index}`,
        src: index % 2 ? CRANE : MOBILIZE,
        section: "Hero",
        position: 1,
        top: true,
      },
    ]).flat();
    const uses = foldSitewide(found, 10);
    expect(uses["/brand/ras-logo.svg"]).toEqual([
      { page: "*", title: "Every page", section: "Site header", position: 0, top: false },
    ]);
    expect(uses[MOBILIZE]).toHaveLength(5);
  });
});

describe("descriptions and uploads", () => {
  it("publishes an edited description, and uses it for the photo that stands in", () => {
    const set: ImageSet = {
      overrides: { [CRANE]: override(CRANE, MOBILIZE) },
      alts: { [MOBILIZE]: { alt: "Crane rigged for a lift", at: "", by: "Test" } },
      version: 1,
      updatedAt: "",
      updatedBy: "",
      history: [],
    };
    const swaps = toPublic(set).swaps;
    expect(swaps[MOBILIZE]).toEqual({ src: MOBILIZE, alt: "Crane rigged for a lift" });
    expect(swaps[CRANE]).toEqual({ src: MOBILIZE, alt: "Crane rigged for a lift" });
  });

  it("offers uploaded photos as replacements, matched on their description", () => {
    const upload = {
      src: "/media/blog/abc123def.jpg",
      alt: "Mobile crane lifting crates at a water treatment plant",
      width: 1600,
      height: 1067,
      bytes: 300_000,
    };
    const pool = photoPool({}, [upload]);
    const ranked = suggestReplacements(CRANE, { ...pool, usage: {}, overrides: {}, limit: 10 });
    expect(ranked.map((suggestion) => suggestion.src)).toContain(upload.src);
    expect(actionFor(kindOf(upload.src))).toBe("replace");
  });
});
