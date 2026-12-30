import { describe, expect, it } from "vitest";

import { contentSecurityPolicy, createNonce } from "./csp";

const directive = (policy: string, name: string) =>
  policy
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name} `)) ?? "";

describe("contentSecurityPolicy", () => {
  const policy = contentSecurityPolicy("abc123==");

  it("only runs this site's scripts and nonce-marked inline scripts", () => {
    const scripts = directive(policy, "script-src");
    expect(scripts).toContain("'self'");
    expect(scripts).toContain("'nonce-abc123=='");
    expect(scripts).not.toContain("'unsafe-inline'");
    expect(scripts).not.toContain("'unsafe-eval'");
    expect(scripts).not.toMatch(/(^|\s)(https:|\*|data:|blob:)(\s|$)/);
  });

  it("blocks plugins, base-tag hijacking and framing by other sites", () => {
    expect(directive(policy, "object-src")).toBe("object-src 'none'");
    expect(directive(policy, "base-uri")).toBe("base-uri 'self'");
    expect(directive(policy, "frame-ancestors")).toContain("'self'");
    // Besides this site, only the Lovable editor may embed pages.
    const others = directive(policy, "frame-ancestors").split(/\s+/).slice(2);
    for (const origin of others)
      expect(origin).toMatch(/^https:\/\/(\*\.)?lovable(project)?\.(dev|app|com)$/);
  });
});

describe("createNonce", () => {
  it("is random base64 of 128 bits", () => {
    const a = createNonce();
    const b = createNonce();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  });
});
