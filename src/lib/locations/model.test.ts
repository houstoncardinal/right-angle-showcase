import { describe, expect, it } from "vitest";

import {
  SEED_LOCATIONS,
  SEED_PUBLIC,
  byKind,
  corporateOffices,
  isCorporate,
  locationPhrases,
  officeSummary,
  satelliteOffices,
} from "./model";

describe("office types", () => {
  it("highlights the headquarters and corporate offices, not satellites", () => {
    expect(corporateOffices(SEED_LOCATIONS.offices).map((office) => office.city)).toEqual([
      "Anaheim",
      "Gainesville",
    ]);
    expect(satelliteOffices(SEED_LOCATIONS.offices).map((office) => office.city)).toEqual([
      "Twin Falls",
      "Dallas",
      "Winter Haven",
    ]);
    expect(isCorporate({ kind: "office" })).toBe(false);
  });

  it("lists the headquarters first, then corporate offices, then satellites", () => {
    const shuffled = [...SEED_LOCATIONS.offices].reverse();
    expect(byKind(shuffled).map((office) => office.kind)).toEqual([
      "headquarters",
      "corporate",
      "office",
      "office",
      "office",
    ]);
    expect(SEED_PUBLIC.offices[0]?.kind).toBe("headquarters");
  });
});

describe("location copy", () => {
  it("describes the other offices by type", () => {
    expect(officeSummary(SEED_LOCATIONS.offices)).toBe(
      "a second corporate office in Gainesville, GA and satellite offices in Twin Falls, ID, Dallas, TX and Winter Haven, FL",
    );
  });

  it("fills the corporate and satellite place tokens", () => {
    const phrases = locationPhrases(SEED_PUBLIC);
    expect(phrases.corporate_places).toBe("Anaheim, California and Gainesville, Georgia");
    expect(phrases.satellite_places).toBe(
      "Twin Falls, Idaho; Dallas, Texas; and Winter Haven, Florida",
    );
    expect(phrases.hq_city).toBe("Anaheim, California");
  });

  it("has no Midwest or Northeast service area", () => {
    expect(SEED_LOCATIONS.areas.map((area) => area.id)).toEqual(["west", "southwest", "southeast"]);
  });
});
