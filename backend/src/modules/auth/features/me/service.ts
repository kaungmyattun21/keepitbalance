import { currencySchema, fractionDigits, type ChangeCurrency } from "@keepitbalance/shared/currency";
import { lockCurrency, staleCurrency } from "../../../../shared/currency.ts";
import { prisma } from "../../../../shared/db.ts";
import { AppError, conflict, notFound } from "../../../../shared/errors.ts";
import * as repository from "./repository.ts";

export async function getProfile(userId: string) {
  const user = await repository.findUserById(userId);
  if (!user) throw notFound("User not found");
  const { _count, currency, ...profile } = user;
  return {
    ...profile,
    currency: currencySchema.nullable().parse(currency),
    fractionalBudgets: currency || !_count.budgets ? [] : await repository.fractionalBudgets(userId),
    fractionalReceiptDrafts: currency ? 0 : await repository.countFractionalDrafts(userId),
    hasFinancialRecords: Object.values(_count).some((count) => count > 0),
  };
}

export async function changeCurrency(
  userId: string,
  { currency, expectedCurrency, budgetCorrections }: ChangeCurrency,
) {
  await prisma.$transaction(async (tx) => {
    const current = await lockCurrency(tx, userId);
    if (current === currency) return;
    if (current !== expectedCurrency) throw staleCurrency();
    if (current) {
      const records = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { _count: { select: { transactions: true, bills: true, budgets: true } } },
      });
      if (Object.values(records._count).some((count) => count > 0))
        throw conflict(
          "CURRENCY_LOCKED",
          "Currency is locked while you have transactions, bills or budgets.",
        );
    }
    if (fractionDigits(currency) === 0) {
      // Apply only reviewed changes, under the same lock and rollback as the precision check.
      for (const { id, previousAmount, amount } of budgetCorrections ?? []) {
        const result = await tx.budget.updateMany({
          where: { userId, id, amount: previousAmount },
          data: { amount },
        });
        if (!result.count) throw conflict("CONFLICT", "A budget changed. Review the amounts and try again.");
      }
      const [counts] = await tx.$queryRaw<{ transactions: number; budgets: number; bills: number }[]>`
 SELECT
 (SELECT count(*)::int FROM transactions WHERE user_id=${userId}::uuid AND amount<>trunc(amount)) AS transactions,
 (SELECT count(*)::int FROM budgets WHERE user_id=${userId}::uuid AND amount<>trunc(amount)) AS budgets,
 (SELECT count(*)::int FROM bills WHERE user_id=${userId}::uuid AND amount<>trunc(amount)) AS bills`;
      if (counts && Object.values(counts).some((count) => count > 0))
        throw new AppError(
          409,
          "CURRENCY_PRECISION_CONFLICT",
          `JPY requires whole amounts. Review fractional amounts in transactions (${counts.transactions}), budgets (${counts.budgets}) and bills (${counts.bills}).`,
          counts,
        );
    }
    await tx.user.update({ where: { id: userId }, data: { currency } });
  });
}
