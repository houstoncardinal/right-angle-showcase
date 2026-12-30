import { describe, expect, it } from "vitest";

import { bump, csvEscape, trackedPath } from "./admin";

describe("bump", () => {
  it("counts ordinary keys", () => {
    const map: Record<string, number> = {};
    bump(map, "/contact");
    bump(map, "/contact", 2);
    expect(map).toEqual({ "/contact": 3 });
  });

  it("never touches the built-in object machinery", () => {
    const map: Record<string, number> = {};
    for (const key of ["__proto__", "constructor", "prototype"]) bump(map, key);
    bump(map, "toString");
    expect(Object.getPrototypeOf(map)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>)["n"]).toBeUndefined();
    expect(map).toEqual({ toString: 1 });
    expect(Object.keys(map)).toEqual(["toString"]);
  });
});

describe("csvEscape", () => {
  it("neutralizes spreadsheet formulas, even after leading spaces", () => {
    expect(csvEscape('=HYPERLINK("https://x")')).toBe('"\'=HYPERLINK(""https://x"")"');
    expect(csvEscape("  +1+1")).toBe("'  +1+1");
    expect(csvEscape("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvEscape("Jane Doe")).toBe("Jane Doe");
    expect(csvEscape(-5)).toBe("-5");
  });
});

describe("trackedPath", () => {
  it("keeps this site's own paths, without query or hash", () => {
    expect(trackedPath("/contact?utm=x#top")).toBe("/contact");
    expect(trackedPath("")).toBe("/");
    expect(trackedPath("/administrator-guide")).toBe("/administrator-guide");
  });

  it("drops other websites, odd keys and admin pages", () => {
    for (const raw of [
      "https://evil.example/x",
      "//evil.example/x",
      "__proto__",
      "constructor",
      "javascript:alert(1)",
      "/has space",
      "/admin",
      "/admin/leads",
    ])
      expect(trackedPath(raw)).toBeNull();
  });
});
