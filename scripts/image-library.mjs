#!/usr/bin/env node
/**
 * Writes src/data/image-library.json: every image file the site can show
 * (public/images and public/brand, not the generated /r/ copies or share
 * cards), with its pixel size and file size. /admin › Images uses it to draw
 * the gallery, and its replacement suggestions match shape (landscape,
 * portrait, square) from these sizes.
 *
 *   npm run images:library
 *
 * Re-run after adding or removing an image; src/lib/images/library.test.ts
 * fails when the file is out of date.
 */
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { format } from "prettier";
import sharp from "sharp";

const root = new URL("..", import.meta.url).pathname;
const publicDir = join(root, "public");
const IMAGE = /\.(jpe?g|png|svg|webp|gif|avif)$/i;
const SKIP = [join(publicDir, "images", "r"), join(publicDir, "og")];

const files = [];
const walk = (dir) => {
  if (SKIP.includes(dir)) return;
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (IMAGE.test(name)) files.push(path);
  }
};
walk(join(publicDir, "images"));
walk(join(publicDir, "brand"));

const library = [];
for (const path of files) {
  const src = `/${relative(publicDir, path).split("\\").join("/")}`;
  let width = 0;
  let height = 0;
  try {
    const meta = await sharp(path).metadata();
    width = meta.width ?? 0;
    height = meta.height ?? 0;
  } catch {
    // Unreadable file: listed without a size.
  }
  library.push({ src, width, height, bytes: statSync(path).size });
}

const out = join(root, "src/data/image-library.json");
writeFileSync(out, await format(JSON.stringify(library), { parser: "json", filepath: out }));
console.log(`${library.length} images → src/data/image-library.json`);
