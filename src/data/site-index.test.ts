import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { seedAsAdmin } from "@/lib/credentials/seed";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/lib/llms";
import { IMAGE_ALT } from "./image-catalog";
import { serviceLines } from "./service-lines";
import { publicPages } from "./site-index";

const ROUTES = join(process.cwd(), "src/routes");

/** Every public, indexable page route: the pages a visitor or Google can land on. */
function routePaths(): string[] {
  return readdirSync(ROUTES)
    .filter((file) => file.endsWith(".tsx"))
    .filter((file) => !file.startsWith("__") && !file.startsWith("admin"))
    .filter((file) => !file.includes("$")) // articles and jobs are added at request time
    .filter((file) => {
      const source = readFileSync(join(ROUTES, file), "utf8");
      // Redirects (old URLs) and private tools (noindex) don't belong in the sitemap.
      return !source.includes("throw redirect(") && !source.includes("noindex");
    })
    .map((file) => {
      const name = file.replace(/\.tsx$/, "").replace(/(^|\.)index$/, "");
      return `/${name.split(".").join("/")}`.replace(/\/$/, "") || "/";
    })
    .sort();
}

describe("site index (sitemap.xml + llms.txt)", () => {
  it("lists every public page route — add new pages to searchItems in src/data/site.ts", () => {
    // Service lines share one dynamic route; they are checked below.
    const indexed = publicPages
      .filter((page) => page.group !== "service")
      .map((page) => page.path)
      .sort();
    expect(indexed).toEqual(routePaths());
  });

  it("lists a page for every division service line", () => {
    const services = publicPages.filter((page) => page.group === "service");
    expect(services.length).toBe(serviceLines.length);
    for (const line of serviceLines) expect(services.map((page) => page.path)).toContain(line.path);
  });

  it("has no duplicate pages and a description for each", () => {
    const paths = publicPages.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const page of publicPages) expect(page.description.length, page.path).toBeGreaterThan(20);
  });

  it("only lists images that exist in the image catalog", () => {
    for (const page of publicPages)
      if (page.image) expect(IMAGE_ALT[page.image], `${page.path} → ${page.image}`).toBeTruthy();
  });

  it("builds llms.txt with the summary, facts and a link to every core page", () => {
    const text = buildLlmsTxt({ credentials: seedAsAdmin() });
    expect(text.startsWith("# Right Angle Solutions, Inc. (RAS)\n\n> ")).toBe(true);
    for (const needle of [
      "Unique Entity ID (UEI) TZGZZKMX8T44",
      "CAGE Code 6BTA7",
      "561210",
      "California Contractor License 946386",
      "(855) 218-0440",
    ])
      expect(text).toContain(needle);
    for (const page of publicPages.filter((item) => item.group !== "legal"))
      expect(text, page.path).toContain(
        `https://www.rightanglesolutionsinc.com${page.path === "/" ? "" : page.path})`,
      );
    // Client contract values stay off the site; the only dollar figure is bonding capacity.
    expect(text.replace(/\$3,000,000/g, "")).not.toMatch(/\$\s?\d/);
  });

  it("builds llms-full.txt with every division service and the FAQs", () => {
    const text = buildLlmsFullTxt({ credentials: seedAsAdmin() });
    expect(text).toContain("## Frequently asked questions");
    expect(text).toContain("Confined Space Entry & Rescue");
    expect(text).toContain("EPA ID CAR000276337");
    // Contract values stay off the site; the only dollar figure is bonding capacity.
    expect(text.replace(/\$3,000,000/g, "")).not.toMatch(/\$\s?\d/);
    expect(text).toContain("bonding capacity of $3,000,000 per contract");
    expect(text).not.toContain("{{");
    expect(buildLlmsFullTxt()).not.toContain("{{");
  });

  it("leaves credential facts out of llms.txt when there are no live records", () => {
    const text = buildLlmsTxt();
    expect(text).not.toContain("TZGZZKMX8T44");
    expect(text).not.toMatch(/\{\{|\(\)|, ,/);
  });
});
