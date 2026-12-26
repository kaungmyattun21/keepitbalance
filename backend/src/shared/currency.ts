import { currencySchema, fitsCurrency, type CurrencyCode } from "@keepitbalance/shared/currency";
import type { Prisma } from "../generated/prisma/client.ts";
import { badRequest, conflict, notFound } from "./errors.ts";

// Currency changes and amount writes must acquire this lock before any finance row.
export async function lockCurrency(tx: Prisma.TransactionClient, userId: string) {
  const [user] = await tx.$queryRaw<
    { currency: string | null }[]
  >`SELECT currency FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
  if (!user) throw notFound("User not found");
  return currencySchema.nullable().parse(user.currency);
}

export function staleCurrency() {
  return conflict("CURRENCY_STALE", "Your currency changed. Review the amount and save again.");
}

export async function checkAmounts(
  tx: Prisma.TransactionClient,
  userId: string,
  expected: CurrencyCode | null | undefined,
  amounts: string[],
) {
  const currency = await lockCurrency(tx, userId);
  if (currency !== (expected ?? null)) throw staleCurrency();
  if (amounts.some((amount) => !fitsCurrency(amount, currency)))
    throw badRequest("VALIDATION_ERROR", "Enter a whole amount for JPY.");
}
