import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// An in-memory stand-in for the database.
const rows = new Map<string, unknown>();
vi.mock("./store", () => ({
  kv: async () => ({
    get: async (key: string) => rows.get(key) ?? null,
    set: async (key: string, value: unknown) => void rows.set(key, value),
  }),
}));

const { opportunities } = await import("./contracts");

const notice = (id: string, code: string, state = "CA") => ({
  noticeId: id,
  title: `Notice ${id}`,
  type: "Solicitation",
  active: "Yes",
  naicsCode: code,
  responseDeadLine: "2099-01-01T17:00:00-05:00",
  placeOfPerformance: { state: { code: state } },
});

const calls: string[] = [];
function answer(handler: (code: string) => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: URL | string) => {
      const code = new URL(String(input)).searchParams.get("ncode") ?? "";
      calls.push(code);
      return handler(code);
    }),
  );
}
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

beforeEach(() => {
  rows.clear();
  calls.length = 0;
  vi.stubEnv("SAM_GOV_API_KEY", "test-key");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("SAM.gov open bids", () => {
  it("saves results per NAICS code and reuses them on the next visit", async () => {
    answer((code) => json({ opportunitiesData: [notice(`n-${code}`, code)] }));
    const first = await opportunities(["111111", "222222"], ["CA"], 60);
    expect(first.connected && first.opportunities.map((o) => o.id).sort()).toEqual([
      "n-111111",
      "n-222222",
    ]);
    expect(calls).toHaveLength(2);

    // Different filters, same codes: no new searches.
    const second = await opportunities(["111111"], [], 60);
    expect(calls).toHaveLength(2);
    expect(second.connected && second.opportunities.map((o) => o.id)).toEqual(["n-111111"]);
  });

  it("filters by licensed state from saved results", async () => {
    answer((code) =>
      json({ opportunitiesData: [notice("ca", code, "CA"), notice("ny", code, "NY")] }),
    );
    const report = await opportunities(["111111"], ["CA"], 60);
    expect(report.connected && report.opportunities.map((o) => o.id)).toEqual(["ca"]);
  });

  it("stops at SAM.gov's quota, says when it resumes, and never reports it as zero bids found", async () => {
    answer(() =>
      json({ message: "Message throttled out" }, 429, {
        "retry-after": "Mon, 28 Dec 2099 00:00:00 GMT",
      }),
    );
    const codes = ["1", "2", "3", "4", "5", "6", "7", "8"].map((n) => n.repeat(6));
    const report = await opportunities(codes, [], 60);
    expect(report.connected).toBe(true);
    if (!report.connected) return;
    expect(report.throttledUntil).toBe("2099-12-28T00:00:00.000Z");
    expect(report.notLoaded).toEqual(codes);
    expect(report.loaded).toBe(0);
    // Only the first round went out; the rest waited.
    expect(calls).toHaveLength(4);

    // While paused, visits don't call SAM.gov at all.
    await opportunities(codes, [], 60);
    expect(calls).toHaveLength(4);
  });

  it("keeps earlier results when a search fails, and names the failed code", async () => {
    answer((code) => json({ opportunitiesData: [notice(`n-${code}`, code)] }));
    await opportunities(["111111"], [], 60);
    answer(() => json({}, 500));
    const report = await opportunities(["111111", "222222"], [], 60, true);
    expect(report.connected && report.opportunities.map((o) => o.id)).toEqual(["n-111111"]);
    expect(report.connected && report.errors).toEqual(["222222"]);
    expect(report.connected && report.notLoaded).toEqual(["222222"]);
  });

  it("treats a refused key as not connected only when nothing is saved", async () => {
    answer(() => json({}, 403));
    expect(await opportunities(["111111"], [], 60)).toEqual({
      connected: false,
      reason: "rejected",
    });
  });
});
