import { Prisma } from "../../../../generated/prisma/client.ts";
import { checkAmounts } from "../../../../shared/currency.ts";
import type { ReplaceBudgetsValues } from "@keepitbalance/shared/finance";
import { monthDateRange } from "../../shared/calendar-date.ts";
import { prisma } from "../../../../shared/db.ts";

const budgetSelect = {
  id: true,
  month: true,
  singleMonth: true,
  rollover: true,
  amount: true,
  category: {
    select: {
      id: true,
      name: true,
      type: true,
      groupId: true,
      icon: true,
      group: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.BudgetSelect;

export type BudgetRow = Prisma.BudgetGetPayload<{ select: typeof budgetSelect }>;

function findRules(userId: string, month: string, tx: Prisma.TransactionClient) {
  return tx.budget.findMany({
    where: { userId, month: { lte: month } },
    select: budgetSelect,
    orderBy: [{ category: { name: "asc" } }, { month: "asc" }, { singleMonth: "asc" }],
  });
}

export type SpendingRow = { categoryId: string; name: string; month: string; spent: Prisma.Decimal };

export async function readPlan(userId: string, month: string) {
  return prisma.$transaction(
    async (tx) => {
      const rules = await findRules(userId, month, tx);
      const start = rules
        .filter((rule) => rule.rollover)
        .reduce((min, rule) => (rule.month < min ? rule.month : min), month);
      const { from } = monthDateRange(start);
      const { before } = monthDateRange(month);
      const spending = await tx.$queryRaw<SpendingRow[]>`
        SELECT t.category_id AS "categoryId", c.name, to_char(t.date, 'YYYY-MM') AS month, sum(t.amount) AS spent
        FROM transactions t JOIN categories c ON c.id = t.category_id
        WHERE t.user_id = ${userId}::uuid AND t.type = 'EXPENSE' AND t.date >= ${from} AND t.date < ${before}
        GROUP BY t.category_id, c.name, to_char(t.date, 'YYYY-MM') ORDER BY c.name`;
      return { rules, spending };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export function findCategories(userId: string, categoryIds: string[]) {
  return prisma.category.findMany({
    where: { userId, id: { in: categoryIds } },
    select: { id: true, type: true },
  });
}

export async function replaceBudgets(userId: string, month: string, input: ReplaceBudgetsValues) {
  await prisma.$transaction(async (tx) => {
    await checkAmounts(
      tx,
      userId,
      input.expectedCurrency,
      input.budgets.map((entry) => entry.amount),
    );
    const rules = await findRules(userId, month, tx);
    const active = effectiveRules(rules, month);
    const desired = new Map(input.budgets.map((entry) => [entry.categoryId, entry]));
    const singleMonth = input.scope === "month";
    for (const categoryId of new Set([...active.keys(), ...desired.keys()])) {
      const current = active.get(categoryId);
      const entry = desired.get(categoryId);
      const rollover = entry?.rollover ?? false;
      // An edit to another category must not promote a one-off limit to a recurring one.
      const promote = !singleMonth && current?.singleMonth && entry?.promote;
      if (!promote && entry && current?.amount?.equals(entry.amount) && current.rollover === rollover)
        continue;
      if (!entry && !current?.amount) continue;
      if (!singleMonth) {
        await tx.budget.deleteMany({ where: { userId, categoryId, month, singleMonth: true } });
      }
      const key = { userId, categoryId, month, singleMonth };
      const data = { amount: entry?.amount ?? null, rollover };
      // Drop redundant rules, including a limit created and cleared in the same month.
      const previous = rules
        .filter(
          (rule) =>
            rule.category.id === categoryId && !rule.singleMonth && (singleMonth || rule.month < month),
        )
        .at(-1);
      if (
        (!entry && !previous?.amount) ||
        (entry && previous?.amount?.equals(entry.amount) && previous.rollover === rollover)
      ) {
        await tx.budget.deleteMany({ where: key });
      } else {
        await tx.budget.upsert({
          where: { userId_categoryId_month_singleMonth: key },
          create: { ...key, ...data },
          update: data,
        });
      }
    }
  });
}

// Recurring rules precede a same-month exception in findRules order.
export function effectiveRules(rules: BudgetRow[], month: string) {
  const active = new Map<string, BudgetRow>();
  for (const rule of rules) {
    if (rule.month > month || (rule.singleMonth && rule.month !== month)) continue;
    active.set(rule.category.id, rule);
  }
  return active;
}
