import { describe, expect, it } from "vitest";

import { PUBLIC_SCOPES, SCOPE_PATHS, SCOPE_QUERIES, type SiteScope } from "./live-updates";

describe("live updates", () => {
  it("tells open pages what to reload for every kind of change", () => {
    for (const [scope, keys] of Object.entries(SCOPE_QUERIES))
      expect(keys.length, `${scope} reloads nothing`).toBeGreaterThan(0);
  });

  it("only lists known kinds as public", () => {
    for (const scope of PUBLIC_SCOPES) expect(SCOPE_QUERIES).toHaveProperty(scope);
  });

  it("reloads blog and careers pages when posts or jobs change", () => {
    const reloads = (scope: SiteScope, path: string) => SCOPE_PATHS[scope]?.test(path) ?? false;
    expect(reloads("posts", "/blog")).toBe(true);
    expect(reloads("posts", "/blog/some-article")).toBe(true);
    expect(reloads("jobs", "/careers/site-supervisor")).toBe(true);
    expect(reloads("posts", "/blogger")).toBe(false);
    expect(reloads("jobs", "/about-us")).toBe(false);
  });
});
