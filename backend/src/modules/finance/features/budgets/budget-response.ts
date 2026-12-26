import type { BudgetGroup, MonthlyBudgets } from "@keepitbalance/shared/finance";
import { Prisma } from "../../../../generated/prisma/client.ts";
import { toApiType } from "../../shared/transaction-type.ts";
import { shiftMonth } from "@keepitbalance/shared/dates";
import { effectiveRules, type BudgetRow, type SpendingRow } from "./repository.ts";

// Recompute from monthly totals so edits to old transactions also correct later balances.
function carryInto(month: string, rules: BudgetRow[], expenses: Map<string, Prisma.Decimal>) {
  const zero = new Prisma.Decimal(0);
  const start = rules.find((rule) => rule.rollover)?.month;
  if (!start) return zero;
  let balance = zero;
  let recurring: BudgetRow | undefined;
  let index = 0;
  for (let cursor = start; cursor < month; cursor = shiftMonth(cursor, 1)) {
    let exception: BudgetRow | undefined;
    while (index < rules.length && rules[index]!.month <= cursor) {
      const rule = rules[index++]!;
      if (!rule.singleMonth) recurring = rule;
      else if (rule.month === cursor) exception = rule;
    }
    const rule = exception ?? recurring;
    balance =
      rule?.amount && rule.rollover
        ? Prisma.Decimal.max(0, balance.plus(rule.amount).minus(expenses.get(cursor) ?? zero))
        : zero;
  }
  return balance;
}

type MonthlyBudgetsInput = {
  month: string;
  rules: BudgetRow[];
  spending: SpendingRow[];
};

export function toMonthlyBudgets({ month, rules, spending }: MonthlyBudgetsInput): MonthlyBudgets {
  const active = effectiveRules(rules, month);
  const expenses = new Map<string, Map<string, Prisma.Decimal>>();
  const outside: MonthlyBudgets["outside"] = [];
  let outsideSpent = new Prisma.Decimal(0);
  for (const row of spending) {
    let months = expenses.get(row.categoryId);
    if (!months) {
      months = new Map();
      expenses.set(row.categoryId, months);
    }
    months.set(row.month, row.spent);
    if (row.month === month && !active.get(row.categoryId)?.amount) {
      outside.push({ categoryId: row.categoryId, name: row.name, spent: row.spent.toFixed(2) });
      outsideSpent = outsideSpent.plus(row.spent);
    }
  }
  let totalBudget = new Prisma.Decimal(0);
  let totalSpent = new Prisma.Decimal(0);
  const byGroup = new Map<string, BudgetGroup>();
  for (const [categoryId, budget] of active) {
    if (!budget.amount) continue;
    const months = expenses.get(categoryId) ?? new Map<string, Prisma.Decimal>();
    const spent = months.get(month) ?? new Prisma.Decimal(0);
    const carried = budget.rollover
      ? carryInto(
          month,
          rules.filter((rule) => rule.category.id === categoryId),
          months,
        )
      : new Prisma.Decimal(0);
    const available = budget.amount.plus(carried);
    totalBudget = totalBudget.plus(available);
    totalSpent = totalSpent.plus(spent);
    const group = budget.category.group;
    let entry = byGroup.get(group.id);
    if (!entry) {
      entry = { group, amount: "0.00", spent: "0.00", remaining: "0.00", budgets: [] };
      byGroup.set(group.id, entry);
    }
    const { id, name, icon, groupId, type } = budget.category;
    entry.budgets.push({
      id: budget.id,
      category: { id, name, icon, groupId, type: toApiType[type] },
      singleMonth: budget.singleMonth,
      rollover: budget.rollover,
      carried: carried.toFixed(2),
      available: available.toFixed(2),
      amount: budget.amount.toFixed(2),
      spent: spent.toFixed(2),
      remaining: available.minus(spent).toFixed(2),
    });
    entry.amount = new Prisma.Decimal(entry.amount).plus(available).toFixed(2);
    entry.spent = new Prisma.Decimal(entry.spent).plus(spent).toFixed(2);
    entry.remaining = new Prisma.Decimal(entry.amount).minus(entry.spent).toFixed(2);
  }
  const groups = [...byGroup.values()].sort((a, b) => a.group.name.localeCompare(b.group.name));
  return {
    month,
    totalBudget: totalBudget.toFixed(2),
    totalSpent: totalSpent.toFixed(2),
    outsideSpent: outsideSpent.toFixed(2),
    totalExpense: totalSpent.plus(outsideSpent).toFixed(2),
    outside,
    groups,
  };
}
