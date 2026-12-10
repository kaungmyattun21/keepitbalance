import type { MonthlyBudgets, TransactionSummary } from "@keepitbalance/shared/finance";
import { describe, expect, it } from "vitest";
import { heroFigure } from "./hero-figure.ts";

const summary = { month: "2026-12", net: "-12.50" } as TransactionSummary;
const budgets = (totalBudget: string, totalSpent: string) =>
  ({ month: "2026-12", totalBudget, totalSpent, groups: [] }) as MonthlyBudgets;

describe("heroFigure", () => {
  it("shows what is left of the budget", () => {
    expect(heroFigure(summary, budgets("1000.00", "250.10"))).toMatchObject({
      label: "Budget left this month",
      cents: 74990,
      remainingRatio: 0.7499,
    });
  });

  it("goes negative and caps the progress bar when over budget", () => {
    expect(heroFigure(summary, budgets("100.00", "112.00"))).toMatchObject({
      cents: -1200,
      spentShare: 1,
    });
  });

  it("falls back to the month's net without budgets", () => {
    expect(heroFigure(summary, budgets("0.00", "40.00"))).toMatchObject({
      label: "Net this month",
      cents: -1250,
      remainingRatio: null,
      spentShare: 0,
    });
  });
});
