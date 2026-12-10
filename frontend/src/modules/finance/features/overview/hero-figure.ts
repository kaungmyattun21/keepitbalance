import type { MonthlyBudgets, TransactionSummary } from "@keepitbalance/shared/finance";

export type HeroFigure = {
  label: string;
  cents: number;
  remainingRatio: number | null;
  spentShare: number;
  detail: string;
};

const toCents = (amount: string) => Math.round(Number(amount) * 100);

// Budget left this month, or the month's net when there are no budgets.
export function heroFigure(summary: TransactionSummary, budgets: MonthlyBudgets): HeroFigure {
  const budgetCents = toCents(budgets.totalBudget);
  if (budgetCents <= 0) {
    return {
      label: "Net this month",
      cents: toCents(summary.net),
      remainingRatio: null,
      spentShare: 0,
      detail: "Income minus expenses",
    };
  }
  const remainingCents = budgetCents - toCents(budgets.totalSpent);
  return {
    label: "Budget left this month",
    cents: remainingCents,
    remainingRatio: remainingCents / budgetCents,
    spentShare: Math.min(Math.max(1 - remainingCents / budgetCents, 0), 1),
    detail: "of the planned budget",
  };
}
