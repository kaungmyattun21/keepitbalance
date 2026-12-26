import { prisma } from "../../../../shared/db.ts";

export function findUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      timezone: true,
      currency: true,
      _count: { select: { transactions: true, bills: true, budgets: true } },
      createdAt: true,
    },
  });
}

// Pending scans are editable suggestions. Warn about fractions without blocking the ledger.
export async function countFractionalDrafts(userId: string) {
  const [row] = await prisma.$queryRaw<{ count: number }[]>`
   SELECT count(*)::int AS count FROM receipts
   WHERE user_id=${userId}::uuid AND transaction_id IS NULL
     AND draft->>'total' ~ '[.][0-9]*[1-9]'`;
  return row?.count ?? 0;
}

export async function fractionalBudgets(userId: string) {
  return prisma.$queryRaw<
    { id: string; category: string; month: string; singleMonth: boolean; amount: string }[]
  >`
    SELECT b.id, c.name AS category, b.month, b.single_month AS "singleMonth", b.amount::text AS amount
    FROM budgets b JOIN categories c ON c.id = b.category_id
    WHERE b.user_id = ${userId}::uuid AND b.amount <> trunc(b.amount)
    ORDER BY c.name, b.month, b.single_month`;
}
