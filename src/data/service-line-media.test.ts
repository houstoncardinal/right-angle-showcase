import { describe, expect, it } from "vitest";

import { IMAGE_ALT } from "./image-catalog";
import { SERVICE_LINE_MEDIA } from "./service-line-media";
import { serviceLines } from "./service-lines";

describe("service-line photos", () => {
  it("covers every service line, and nothing else", () => {
    const keys = serviceLines.map((line) => `${line.division.slug}/${line.capability.id}`);
    expect(Object.keys(SERVICE_LINE_MEDIA).sort()).toEqual([...keys].sort());
  });

  it("never repeats a photo on the same page", () => {
    for (const [key, media] of Object.entries(SERVICE_LINE_MEDIA)) {
      const photos = [media.hero, media.detail, media.closing];
      expect(new Set(photos).size, key).toBe(3);
    }
  });

  it("uses only catalogued RAS photos", () => {
    for (const [key, media] of Object.entries(SERVICE_LINE_MEDIA)) {
      for (const photo of [media.hero, media.detail, media.closing]) {
        expect(IMAGE_ALT[photo], `${key}: ${photo}`).toBeTruthy();
      }
    }
  });

  it("gives every service line its own hero", () => {
    const heroes = Object.values(SERVICE_LINE_MEDIA).map((media) => media.hero);
    expect(new Set(heroes).size).toBe(heroes.length);
  });
});
