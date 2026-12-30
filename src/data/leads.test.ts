import { describe, expect, it } from "vitest";

import type { Submission } from "./admin";
import {
  applyLeadPatch,
  firstContactAt,
  followUp,
  furthestStep,
  isWebsiteLead,
  leadStage,
  leadSummary,
  waitingText,
} from "./leads";

const lead = (over: Partial<Submission> = {}): Submission => ({
  id: Math.random().toString(36).slice(2),
  createdAt: "2026-06-01T17:00:00.000Z",
  form: "contact",
  fields: {
    firstName: "Ana",
    lastName: "Diaz",
    email: "",
    phone: "",
    business: "",
    interest: "Facility Maintenance",
    message: "",
  },
  status: "new",
  read: false,
  spam: false,
  notes: "",
  ...over,
});

describe("applyLeadPatch", () => {
  it("logs each stage change with its time and keeps the inbox status in step", () => {
    let item = lead();
    item = applyLeadPatch(item, { stage: "contacted" }, "2026-06-01T19:00:00.000Z");
    item = applyLeadPatch(item, { stage: "quoted", value: 48_250.4 }, "2026-06-03T16:00:00.000Z");
    expect(item.stage).toBe("quoted");
    expect(item.status).toBe("in_progress");
    expect(item.read).toBe(true);
    expect(item.value).toBe(48_250);
    expect(item.stageLog?.map((step) => step.stage)).toEqual(["new", "contacted", "quoted"]);
    expect(firstContactAt(item)).toBe("2026-06-01T19:00:00.000Z");

    item = applyLeadPatch(item, { stage: "won" }, "2026-06-10T16:00:00.000Z");
    expect(item.status).toBe("closed");
  });

  it("doesn't log a move to the stage it's already in", () => {
    const item = applyLeadPatch(lead({ stage: "new" }), { stage: "new" }, "2026-06-02T00:00:00Z");
    expect(item.stageLog).toBeUndefined();
  });

  it("clears a lost reason when the lead is reopened, and a value when set to null", () => {
    let item = applyLeadPatch(
      lead({ value: 900 }),
      { stage: "lost", lostReason: "Price" },
      "2026-06-02T00:00:00Z",
    );
    expect(item.lostReason).toBe("Price");
    item = applyLeadPatch(item, { stage: "contacted", value: null }, "2026-06-03T00:00:00Z");
    expect(item.lostReason).toBeUndefined();
    expect(item.value).toBeUndefined();
  });

  it("only lets hand-logged leads change their contact details and channel", () => {
    const fromForm = applyLeadPatch(
      lead(),
      { channel: "call", fields: { firstName: "X" } },
      "2026-06-02T00:00:00Z",
    );
    expect(fromForm.fields.firstName).toBe("Ana");
    expect(fromForm.channel).toBeUndefined();
    const manual = applyLeadPatch(
      lead({ form: "manual", channel: "call" }),
      { channel: "other", fields: { firstName: "Bea" } },
      "2026-06-02T00:00:00Z",
    );
    expect(manual.fields.firstName).toBe("Bea");
    expect(manual.fields.lastName).toBe("Diaz");
    expect(isWebsiteLead(manual)).toBe(false);
  });
});

describe("reading older records", () => {
  it("maps the old inbox status to a stage", () => {
    expect(leadStage({ status: "new" })).toBe("new");
    expect(leadStage({ status: "in_progress" })).toBe("contacted");
    expect(leadStage({ status: "closed" })).toBe("lost");
  });

  it("counts how far a lost lead got before it was lost", () => {
    const item = lead({
      stage: "lost",
      stageLog: [
        { stage: "new", at: "2026-06-01T17:00:00Z" },
        { stage: "quoted", at: "2026-06-02T17:00:00Z" },
        { stage: "lost", at: "2026-06-09T17:00:00Z" },
      ],
    });
    expect(furthestStep(item)).toBe(2);
  });
});

describe("followUp", () => {
  const now = Date.parse("2026-06-10T17:00:00Z");
  it("flags new leads after a day and quotes after a week", () => {
    expect(followUp(lead({ createdAt: "2026-06-10T08:00:00Z" }), now)).toBeNull();
    expect(followUp(lead({ createdAt: "2026-06-09T08:00:00Z" }), now)?.reason).toBe(
      "Not contacted yet",
    );
    const quoted = lead({
      stage: "quoted",
      stageLog: [
        { stage: "new", at: "2026-06-01T17:00:00Z" },
        { stage: "quoted", at: "2026-06-02T17:00:00Z" },
      ],
    });
    expect(followUp(quoted, now)?.reason).toBe("Check in on the quote");
  });

  it("never flags spam, won or lost leads", () => {
    expect(followUp(lead({ spam: true }), now)).toBeNull();
    expect(followUp(lead({ stage: "won" }), now)).toBeNull();
    expect(followUp(lead({ stage: "lost" }), now)).toBeNull();
  });
});

describe("leadSummary", () => {
  const now = new Date("2026-12-27T20:00:00Z");
  const won = (value: number | undefined, at: string, over: Partial<Submission> = {}) =>
    lead({
      stage: "won",
      ...(value === undefined ? {} : { value }),
      createdAt: "2025-01-02T17:00:00Z",
      stageLog: [
        { stage: "new", at: "2025-01-02T17:00:00Z" },
        { stage: "contacted", at: "2025-01-02T21:00:00Z" },
        { stage: "won", at },
      ],
      ...over,
    });

  it("adds up revenue by the Pacific date each job was won", () => {
    const summary = leadSummary(
      [
        won(120_000, "2026-03-04T17:00:00Z"),
        // Dec 31 at 8 PM Pacific is still 2025 there.
        won(50_000, "2026-01-01T04:00:00Z"),
        won(30_000, "2025-05-01T17:00:00Z"),
        won(undefined, "2026-07-01T17:00:00Z"),
        lead({ stage: "quoted", value: 75_000 }),
        lead({ stage: "lost" }),
        lead({ spam: true, stage: "won", value: 1_000_000 }),
      ],
      now,
    );
    expect(summary.total).toBe(6);
    expect(summary.year).toBe("2026");
    expect(summary.wonValue).toBe(120_000);
    expect(summary.wonCount).toBe(2);
    expect(summary.wonWithoutValue).toBe(1);
    // Last year to the same date (Dec 27): May counts, Dec 31 doesn't.
    expect(summary.wonValueLastYear).toBe(30_000);
    expect(summary.wonValueAllTime).toBe(200_000);
    expect(summary.quotedValue).toBe(75_000);
    expect(summary.winRate).toBeCloseTo(4 / 5);
    expect(summary.averageJob).toBeCloseTo(200_000 / 3);
    expect(summary.medianReplyHours).toBe(4);
    expect(summary.wonByMonth.at(-1)).toEqual({ month: "2026-12", value: 0 });
    expect(summary.wonByMonth.find((m) => m.month === "2026-03")?.value).toBe(120_000);
    expect(summary.wonByChannel.form).toBe(200_000);
  });

  it("counts the funnel by the furthest stage each lead reached", () => {
    const summary = leadSummary(
      [
        lead(),
        lead({ stage: "contacted" }),
        lead({ stage: "quoted" }),
        won(10, "2026-02-01T17:00:00Z"),
      ],
      now,
    );
    expect(summary.reached).toEqual([4, 3, 2, 1]);
    expect(summary.winRate).toBe(1);
  });

  it("is empty and honest with no leads", () => {
    const summary = leadSummary([], now);
    expect(summary.winRate).toBeNull();
    expect(summary.averageJob).toBeNull();
    expect(summary.medianReplyHours).toBeNull();
    expect(summary.wonByMonth).toHaveLength(12);
  });
});

describe("waitingText", () => {
  it("reads naturally at every scale", () => {
    expect(waitingText(5_000)).toBe("moments");
    expect(waitingText(12 * 60_000)).toBe("12 min");
    expect(waitingText(3_600_000)).toBe("1 hour");
    expect(waitingText(30 * 3_600_000)).toBe("30 hours");
    expect(waitingText(3 * 86_400_000)).toBe("3 days");
  });
});
