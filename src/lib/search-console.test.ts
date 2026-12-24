import { describe, expect, it } from "vitest";

import { mergeRows, pathOf, ranges, readServiceAccount, signedAssertion } from "./search-console";

const toPem = (der: ArrayBuffer) => {
  const base64 = btoa(String.fromCharCode(...new Uint8Array(der)));
  const lines = base64.match(/.{1,64}/g)!.join("\n");
  return `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----\n`;
};
const fromBase64url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));

describe("search console", () => {
  it("signs a token Google can verify", async () => {
    const pair = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const pem = toPem(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
    // Keys stored in env vars often carry literal "\n" instead of newlines.
    const account = {
      client_email: "seo@example.iam.gserviceaccount.com",
      private_key: pem.replace(/\n/g, "\\n"),
    };
    const jwt = await signedAssertion(account, Date.UTC(2026, 0, 1));
    const [header, payload, signature] = jwt.split(".");
    expect(JSON.parse(new TextDecoder().decode(fromBase64url(header!)))).toEqual({
      alg: "RS256",
      typ: "JWT",
    });
    const claims = JSON.parse(new TextDecoder().decode(fromBase64url(payload!)));
    expect(claims.iss).toBe(account.client_email);
    expect(claims.scope).toBe("https://www.googleapis.com/auth/webmasters.readonly");
    expect(claims.exp - claims.iat).toBe(3600);
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      pair.publicKey,
      fromBase64url(signature!),
      new TextEncoder().encode(`${header}.${payload}`),
    );
    expect(valid).toBe(true);
  });

  it("reads credentials as JSON or base64, and rejects anything else", () => {
    const json = JSON.stringify({ client_email: "a@b.c", private_key: "key", project_id: "x" });
    expect(readServiceAccount(json)).toEqual({ client_email: "a@b.c", private_key: "key" });
    expect(readServiceAccount(btoa(json))).toEqual({ client_email: "a@b.c", private_key: "key" });
    expect(readServiceAccount("not a key")).toBeNull();
    expect(readServiceAccount("")).toBeNull();
    expect(readServiceAccount(undefined)).toBeNull();
  });

  it("ends ranges two days back and compares with the period before", () => {
    expect(ranges(28, new Date("2026-12-23T12:00:00Z"))).toEqual({
      range: { start: "2026-11-24", end: "2026-12-21" },
      previousRange: { start: "2026-10-27", end: "2026-11-23" },
    });
  });

  it("merges www / trailing-slash variants of a page", () => {
    expect(pathOf("https://www.example.com/markets/")).toBe("/markets");
    expect(pathOf("https://example.com/")).toBe("/");
    const merged = mergeRows([
      { key: "/a", m: { clicks: 2, impressions: 100, ctr: 0.02, position: 4 } },
      { key: "/a", m: { clicks: 1, impressions: 300, ctr: 0, position: 8 } },
    ]);
    expect(merged).toEqual([{ key: "/a", clicks: 3, impressions: 400, ctr: 3 / 400, position: 7 }]);
  });
});
