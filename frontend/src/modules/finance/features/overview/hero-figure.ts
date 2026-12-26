import { daysInMonth } from "@keepitbalance/shared/dates";
import type { MonthlyBudgets, TransactionSummary } from "@keepitbalance/shared/finance";

export type BudgetStatus = {
  remainingCents: number;
  remainingRatio: number;
  spentShare: number;
};

export type HeroFigure = {
  netCents: number;
  budget: BudgetStatus | null;
};

const toCents = (amount: string) => Math.round(Number(amount) * 100);

export function heroFigure(summary: TransactionSummary, budgets: MonthlyBudgets): HeroFigure {
  const netCents = toCents(summary.net);
  const budgetCents = toCents(budgets.totalBudget);
  if (budgetCents <= 0) return { netCents, budget: null };
  const remainingCents = budgetCents - toCents(budgets.totalSpent);
  const remainingRatio = remainingCents / budgetCents;
  return {
    netCents,
    budget: {
      remainingCents,
      remainingRatio,
      spentShare: Math.min(Math.max(1 - remainingRatio, 0), 1),
    },
  };
}

export type DailyAllowance = { cents: number; daysLeft: number };

// Only the current month has days left to spread the remaining budget over.
export function dailyAllowance(
  budget: BudgetStatus | null,
  month: string,
  today: string,
  incrementCents = 1,
): DailyAllowance | null {
  if (!budget || budget.remainingCents <= 0 || today.slice(0, 7) !== month) return null;
  const daysLeft = daysInMonth(month) - Number(today.slice(8, 10)) + 1;
  return {
    cents: Math.floor(budget.remainingCents / (daysLeft * incrementCents)) * incrementCents,
    daysLeft,
  };
}

export function monthElapsedShare(month: string, today: string): number {
  const currentMonth = today.slice(0, 7);
  if (month < currentMonth) return 1;
  if (month > currentMonth) return 0;
  return Number(today.slice(8, 10)) / daysInMonth(month);
}
