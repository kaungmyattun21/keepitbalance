import type { Transaction } from "@keepitbalance/shared/finance";
import { formatCalendarDate } from "@/shared/lib/format";
import { sumMoney } from "@/shared/lib/money";

export type TransactionDay = {
  date: string;
  transactions: Transaction[];
  netSign: "+" | "−" | "";
  netAmount: string;
};

const toCents = (amount: string) => Number(amount.replace(".", ""));

// Keeps the order the API returned: transactions arrive newest first, so days do too.
export function groupTransactionsByDay(transactions: Transaction[]): TransactionDay[] {
  const byDate = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const day = byDate.get(transaction.date);
    if (day) day.push(transaction);
    else byDate.set(transaction.date, [transaction]);
  }

  return [...byDate].map(([date, dayTransactions]) => {
    const amountsOf = (type: Transaction["type"]) =>
      dayTransactions
        .filter((transaction) => transaction.type === type)
        .map((transaction) => transaction.amount);
    const netCents = toCents(sumMoney(amountsOf("income"))) - toCents(sumMoney(amountsOf("expense")));
    const absolute = Math.abs(netCents);
    return {
      date,
      transactions: dayTransactions,
      netSign: netCents === 0 ? "" : netCents > 0 ? "+" : "−",
      netAmount: `${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, "0")}`,
    };
  });
}

function previousDay(date: string): string {
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

export function dayHeading(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === previousDay(today)) return "Yesterday";
  return formatCalendarDate(date, { style: "medium" });
}
