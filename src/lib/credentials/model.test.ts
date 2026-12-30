import { describe, expect, it } from "vitest";

import {
  credentialStats,
  daysUntil,
  expiryLevel,
  featured,
  fillMarkdown,
  fillText,
  inPlacement,
  isExpired,
  isLive,
  joinList,
  licensedStates,
  phrases,
  todayPacific,
  validate,
  visible,
} from "./model";
import { SEED_CREDENTIALS, seedAsAdmin } from "./seed";

// What visitors get: published records only (the database filters the rest).
const seed = seedAsAdmin("2026-12-23T12:00:00.000Z").filter((item) => item.isPublished);

describe("credential dates (Pacific time)", () => {
  it("uses the Pacific date, not UTC", () => {
    // 02:30 UTC on Jan 1 is still Dec 31 in Los Angeles.
    expect(todayPacific(new Date("2027-01-01T02:30:00Z"))).toBe("2026-12-31");
  });

  it("stays valid through the expiration date", () => {
    const item = { expirationDate: "2027-09-16" };
    expect(isExpired(item, "2027-09-16")).toBe(false);
    expect(isExpired(item, "2027-09-17")).toBe(true);
    expect(daysUntil("2027-09-16", "2027-09-16")).toBe(0);
  });

  it("grades expirations at 90, 60 and 30 days", () => {
    expect(expiryLevel({ expirationDate: "2027-03-23" }, "2026-12-23")).toBe("d90");
    expect(expiryLevel({ expirationDate: "2027-02-20" }, "2026-12-23")).toBe("d60");
    expect(expiryLevel({ expirationDate: "2027-01-10" }, "2026-12-23")).toBe("d30");
    expect(expiryLevel({ expirationDate: "2026-12-22" }, "2026-12-23")).toBe("expired");
    expect(expiryLevel({ expirationDate: null }, "2026-12-23")).toBe("none");
  });

  it("hides expired records only when hide-when-expired is on", () => {
    const sam = seed.find((item) => item.slug === "sam-registration")!;
    expect(isLive(sam, "2027-09-17")).toBe(false);
    expect(isLive({ ...sam, hideWhenExpired: false }, "2027-09-17")).toBe(true);
    expect(visible([sam], "2027-09-16")).toHaveLength(1);
    expect(visible([sam], "2027-09-17")).toHaveLength(0);
  });
});

describe("seed", () => {
  it("has unique slugs and the six featured credentials in order", () => {
    const slugs = SEED_CREDENTIALS.map((item) => item.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(featured(seed).map((item) => item.slug)).toEqual([
      "sam-registration",
      "cage-code",
      "ca-cslb-946386",
      "nmsdc-mbe",
      "cmmc-level-1",
      "osha-10-30",
    ]);
  });

  it("places every credential in the Why Choose Us section", () => {
    for (const item of seed)
      expect(
        item.placements.some((p) => p.key.startsWith("wcu_")),
        item.slug,
      ).toBe(true);
  });

  it("labels Idaho and Nebraska as registrations, and never claims EPA certification", () => {
    const names = seed.map((item) => item.name).join(" | ");
    expect(names).toContain("Idaho Contractor Registration");
    expect(names).toContain("Nebraska Contractor Registration");
    expect(names).not.toMatch(/EPA certified|Florida|8\(a\)|HUBZone|WOSB|SDVOSB/i);
    expect(seed.find((item) => item.slug === "nist-800-171-planning")?.name).toBe(
      "NIST 800-171 Compliance Planning",
    );
  });

  it("computes live counts from the records", () => {
    // 20 NAICS codes in the seed; the 3 not in SAM.gov start hidden.
    expect(credentialStats(seed)).toEqual({ states: 7, naics: 20, training: 6 });
    expect(licensedStates(seed)).toEqual([
      "California",
      "Arizona",
      "Louisiana",
      "Oregon",
      "Washington",
      "Idaho",
      "Nebraska",
    ]);
  });

  it("orders a placement by its own order", () => {
    const footer = inPlacement(seed, "footer").map((item) => item.slug);
    expect(footer).toEqual(["cage-code", "ca-cslb-946386", "uei", "usdot", "mc-number", "epa-id"]);
  });
});

describe("sentences from live records", () => {
  it("joins lists without stray commas", () => {
    expect(joinList([])).toBe("");
    expect(joinList(["A"])).toBe("A");
    expect(joinList(["A", "", "B"])).toBe("A and B");
    expect(joinList(["A", "B", "C"])).toBe("A, B and C");
  });

  it("fills tokens and drops sentences whose credential isn't live", () => {
    const values = phrases(seed);
    expect(fillText("UEI {{uei}}. CAGE {{cage}}.", values)).toBe("UEI TZGZZKMX8T44. CAGE 6BTA7.");
    expect(values["sam_ids"]).toBe("an active SAM.gov registration (UEI TZGZZKMX8T44, CAGE 6BTA7)");
    const withoutCage = phrases(seed.filter((item) => item.slug !== "cage-code"));
    expect(withoutCage["sam_ids"]).toBe("an active SAM.gov registration (UEI TZGZZKMX8T44)");
    expect(fillText("Hello. Our CAGE is {{cage}}. Bye.", withoutCage)).toBe("Hello. Bye.");
    const none = phrases([]);
    expect(none["sam_ids"]).toBe("");
    expect(fillText("Yes, RAS is an {{!mbe_name}}. More.", none)).toBe("");
  });

  it("writes the coverage claim from its record, and drops it when hidden", () => {
    expect(phrases(seed)["coverage_label"]).toBe("Licensed, bonded and insured");
    const hidden = phrases(seed.filter((item) => item.slug !== "licensed-bonded-insured"));
    expect(hidden["coverage_label"]).toBe("");
    expect(fillText("{{coverage_label}}—with the people.", hidden)).toBe("");
  });

  it("builds the federal list from records", () => {
    expect(phrases(seed)["federal"]).toBe(
      "an active SAM.gov registration (UEI TZGZZKMX8T44, CAGE 6BTA7), CMMC Level 1, PIEE registration, SPRS registration and NIST 800-171 Compliance Planning",
    );
  });
});

describe("validation", () => {
  it("flags duplicates, bad dates and unconfirmed items", () => {
    const cslb = seed.find((item) => item.slug === "ca-cslb-946386")!;
    const { id: _id, createdAt: _c, updatedAt: _u, deletedAt: _d, placements, ...rest } = cslb;
    const input = {
      ...rest,
      slug: "ca-cslb-copy",
      placements: placements.map((p) => p.key),
      expirationDate: "2001-01-01",
      private: { ...rest.private, verificationStatus: "needs_confirmation" as const },
    };
    const result = validate(input, seed);
    expect(result.errors).toContain("The expiration date is before the issue date.");
    expect(result.warnings.some((text) => text.includes("same number"))).toBe(true);
    expect(result.warnings.some((text) => text.includes("needs confirmation"))).toBe(true);
    expect(validate({ ...input, slug: "uei" }, seed).errors).toContain(
      "Another credential already uses this slug.",
    );
  });
});

describe("blog articles (Markdown)", () => {
  const values = phrases(seed);

  it("fills tokens line by line and keeps the Markdown structure", () => {
    const md = [
      "## Registrations",
      "",
      "- UEI {{uei}}.",
      "- Not live: {{missing}}.",
      "| CAGE | {{cage}} |",
      "{{license_state_count}} | States",
      "Plain line.",
    ].join("\n");
    expect(fillMarkdown(md, values)).toBe(
      [
        "## Registrations",
        "",
        "- UEI TZGZZKMX8T44.",
        "| CAGE | 6BTA7 |",
        "7 | States",
        "Plain line.",
      ].join("\n"),
    );
  });

  it("names the primary NAICS code and counts only live codes", () => {
    expect(values["naics_primary"]).toBe(
      "NAICS 236220 (Commercial and Institutional Building Construction)",
    );
    expect(values["naics_count"]).toBe("20");
    expect(values["naics:561990"]).toContain("561990");
  });

  it("offers the licensed-since year and any credential by slug", () => {
    expect(values["licensed_since"]).toBe("2010");
    expect(values["cred:confined-space"]).toBe("Confined Space");
    expect(values["cred:not-a-credential"]).toBeUndefined();
    expect(fillText("Crews hold {{cred:missing}} training. Call us.", values)).toBe("Call us.");
  });
});
