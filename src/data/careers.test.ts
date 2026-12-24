import { describe, expect, it } from "vitest";

import { payProblem, payRange } from "./careers";

describe("payProblem (California pay transparency)", () => {
  it("accepts a shown range", () => {
    expect(payProblem({ payMin: 28, payMax: 36, showPay: true })).toBe("");
  });

  it("accepts a fixed rate entered as the same number twice", () => {
    expect(payProblem({ payMin: 30, payMax: 30, showPay: true })).toBe("");
  });

  it("rejects a missing end of the range", () => {
    expect(payProblem({ payMin: 85_000, payMax: null, showPay: true })).toMatch(/pay range/);
    expect(payProblem({ payMin: null, payMax: 36, showPay: true })).toMatch(/pay range/);
    expect(payProblem({ payMin: null, payMax: null, showPay: true })).toMatch(/pay range/);
  });

  it("rejects zero pay, an upside-down range and hidden pay", () => {
    expect(payProblem({ payMin: 0, payMax: 36, showPay: true })).not.toBe("");
    expect(payProblem({ payMin: 40, payMax: 36, showPay: true })).toMatch(/lower than the bottom/);
    expect(payProblem({ payMin: 28, payMax: 36, showPay: false })).toMatch(/Show the pay range/);
  });
});

describe("payRange", () => {
  it("formats ranges and fixed rates", () => {
    expect(payRange({ payMin: 28, payMax: 36, payPeriod: "hour", showPay: true })).toBe(
      "$28–$36/hr",
    );
    expect(payRange({ payMin: 30, payMax: 30, payPeriod: "hour", showPay: true })).toBe("$30/hr");
  });

  it("shows nothing when pay is hidden or empty", () => {
    expect(payRange({ payMin: 28, payMax: 36, payPeriod: "hour", showPay: false })).toBe("");
    expect(payRange({ payMin: null, payMax: null, payPeriod: "hour", showPay: true })).toBe("");
  });
});
