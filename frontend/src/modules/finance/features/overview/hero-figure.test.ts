import type { MonthlyBudgets, TransactionSummary } from "@keepitbalance/shared/finance";
import { describe, expect, it } from "vitest";
import { dailyAllowance, heroFigure, monthElapsedShare } from "./hero-figure.ts";

const summary = { month: "2026-12", net: "-12.50" } as TransactionSummary;
const budgets = (totalBudget: string, totalSpent: string) =>
  ({
    month: "2026-12",
    totalBudget,
    totalSpent,
    totalExpense: totalSpent,
    outsideSpent: "0.00",
    outside: [],
    groups: [],
  }) as MonthlyBudgets;

describe("heroFigure", () => {
  it("always leads with the month's net", () => {
    expect(heroFigure(summary, budgets("1000.00", "250.10")).netCents).toBe(-1250);
    expect(heroFigure(summary, budgets("0.00", "40.00")).netCents).toBe(-1250);
  });

  it("reports what is left of the budget", () => {
    expect(heroFigure(summary, budgets("1000.00", "250.10")).budget).toMatchObject({
      remainingCents: 74990,
      remainingRatio: 0.7499,
    });
  });

  it("goes negative and caps the progress bar when over budget", () => {
    expect(heroFigure(summary, budgets("100.00", "112.00")).budget).toMatchObject({
      remainingCents: -1200,
      spentShare: 1,
    });
  });

  it("has no budget status without budgets", () => {
    expect(heroFigure(summary, budgets("0.00", "40.00")).budget).toBeNull();
  });
});

describe("dailyAllowance", () => {
  it("rounds down to a whole yen when splitting a JPY budget", () => {
    expect(
      dailyAllowance(
        { remainingCents: 50000, remainingRatio: 1, spentShare: 0 },
        "2026-12",
        "2026-12-29",
        100,
      ),
    ).toEqual({ cents: 16600, daysLeft: 3 });
  });
  const left = (remainingCents: number) => ({ remainingCents, remainingRatio: 0.5, spentShare: 0.5 });

  it("spreads what is left over the remaining days, today included", () => {
    expect(dailyAllowance(left(22000), "2026-12", "2026-12-10")).toEqual({ cents: 1000, daysLeft: 22 });
    expect(dailyAllowance(left(4999), "2026-12", "2026-12-31")).toEqual({ cents: 4999, daysLeft: 1 });
  });

  it("is absent without budget left or outside the current month", () => {
    expect(dailyAllowance(null, "2026-12", "2026-12-10")).toBeNull();
    expect(dailyAllowance(left(0), "2026-12", "2026-12-10")).toBeNull();
    expect(dailyAllowance(left(-500), "2026-12", "2026-12-10")).toBeNull();
    expect(dailyAllowance(left(22000), "2026-11", "2026-12-10")).toBeNull();
  });
});

describe("monthElapsedShare", () => {
  it("counts today as passed in the current month", () => {
    expect(monthElapsedShare("2026-12", "2026-12-31")).toBe(1);
    expect(monthElapsedShare("2026-02", "2026-02-07")).toBe(0.25);
  });

  it("treats past months as over and future months as not started", () => {
    expect(monthElapsedShare("2026-11", "2026-12-10")).toBe(1);
    expect(monthElapsedShare("2027-01", "2026-12-10")).toBe(0);
  });
});
