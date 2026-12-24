import { describe, expect, it } from "vitest";

import {
  checklistDone,
  daysLeft,
  deadlineIcs,
  dueSoon,
  oddsOf,
  pipelineSummary,
  weightedValue,
  type TrackedBid,
} from "./pipeline";

const NOW = new Date("2027-01-10T12:00:00").getTime();

const bid = (over: Partial<TrackedBid> & { due?: string | null } = {}): TrackedBid => {
  const { due = "2027-01-20", ...rest } = over;
  return {
    id: "abc123",
    notice: {
      title: "Hatchery Water Well Rehabilitation, CO2 Injection",
      solicitation: "140F0S27Q0012",
      agency: "Interior, Department Of the",
      office: "US Fish and Wildlife Service",
      type: "Solicitation",
      setAside: "Total Small Business Set-Aside",
      setAsideCode: "SBA",
      due,
      dueAt: due ? `${due}T14:00:00-05:00` : null,
      naics: "237110",
      city: "Winthrop",
      state: "WA",
      url: "https://sam.gov/opp/abc123/view",
      contact: null,
    },
    stage: "watching",
    value: null,
    odds: null,
    owner: "",
    notes: "",
    outcome: "",
    checklist: {},
    fit: 80,
    createdAt: "2027-01-01T00:00:00Z",
    updatedAt: "2027-01-01T00:00:00Z",
    stageChangedAt: "2027-01-01T00:00:00Z",
    history: [],
    ...rest,
  };
};

describe("odds and weighted value", () => {
  it("uses the stage's typical odds unless the team sets its own", () => {
    expect(oddsOf(bid({ stage: "preparing" }))).toBe(35);
    expect(oddsOf(bid({ stage: "preparing", odds: 60 }))).toBe(60);
  });

  it("weights the estimated value by the odds", () => {
    expect(weightedValue(bid({ stage: "submitted", value: 1_000_000 }))).toBe(500_000);
    expect(weightedValue(bid({ stage: "submitted", value: null }))).toBe(0);
  });
});

describe("deadlines", () => {
  it("counts whole days to the end of the due date", () => {
    expect(daysLeft("2027-01-10", NOW)).toBe(0); // due today
    expect(daysLeft("2027-01-11", NOW)).toBe(1);
    expect(daysLeft("2027-01-17", NOW)).toBe(7);
    expect(daysLeft("2027-01-09", NOW)).toBe(-1); // passed yesterday
    expect(daysLeft(null, NOW)).toBeNull();
  });

  it("flags open, unsubmitted bids due within a week", () => {
    expect(dueSoon(bid({ due: "2027-01-15" }), 7, NOW)).toBe(true);
    expect(dueSoon(bid({ due: "2027-01-30" }), 7, NOW)).toBe(false);
    expect(dueSoon(bid({ due: "2027-01-15", stage: "submitted" }), 7, NOW)).toBe(false);
    expect(dueSoon(bid({ due: "2027-01-15", stage: "no_bid" }), 7, NOW)).toBe(false);
  });
});

describe("pipelineSummary", () => {
  it("totals open bids, the forecast and the win rate", () => {
    const summary = pipelineSummary(
      [
        bid({ id: "a", stage: "watching", value: 200_000 }),
        bid({ id: "b", stage: "submitted", value: 1_000_000, due: "2027-01-12" }),
        bid({ id: "c", stage: "preparing", value: null, due: "2027-01-08" }),
        bid({ id: "d", stage: "won", value: 750_000 }),
        bid({ id: "e", stage: "lost", value: 300_000 }),
        bid({ id: "f", stage: "no_bid" }),
      ],
      NOW,
    );
    expect(summary.open).toBe(3);
    expect(summary.value).toBe(1_200_000);
    expect(summary.weighted).toBe(200_000 * 0.1 + 1_000_000 * 0.5);
    expect(summary.priced).toBe(2);
    expect(summary.dueSoon).toBe(1); // c is overdue (and counts as due); b is already submitted
    expect(summary.overdue).toBe(1);
    expect(summary.won).toBe(1);
    expect(summary.wonValue).toBe(750_000);
    expect(summary.winRate).toBe(0.5);
  });

  it("has no win rate before anything is decided", () => {
    expect(pipelineSummary([bid()], NOW).winRate).toBeNull();
  });
});

describe("checklistDone", () => {
  it("counts checked items only", () => {
    expect(checklistDone(bid({ checklist: { naics: true, license: false, pricing: true } }))).toBe(
      2,
    );
  });
});

describe("deadlineIcs", () => {
  it("makes a timed event at the exact SAM.gov deadline with two reminders", () => {
    const ics = deadlineIcs(bid(), new Date("2027-01-10T12:00:00Z"))!;
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20270120T190000Z"); // 2:00 PM Eastern
    expect(ics).toContain("TRIGGER:-P2D");
    expect(ics).toContain("TRIGGER:-PT2H");
    expect(ics).toContain("UID:bid-abc123@rightanglesolutionsinc.com");
    expect(ics).toContain("SUMMARY:Bid due: Hatchery Water Well Rehabilitation\\, CO2 Injection");
    expect(ics.split("\r\n").every((line) => line.length <= 75)).toBe(true);
  });

  it("falls back to an all-day event without a deadline time", () => {
    const plain = bid();
    plain.notice.dueAt = "2027-01-20";
    const ics = deadlineIcs(plain)!;
    expect(ics).toContain("DTSTART;VALUE=DATE:20270120");
    expect(ics).toContain("DTEND;VALUE=DATE:20270121");
  });

  it("has nothing to add without a due date", () => {
    expect(deadlineIcs(bid({ due: null }))).toBeNull();
  });
});
