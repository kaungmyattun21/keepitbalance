import type { Bill } from "@keepitbalance/shared/finance";

export type BillStatus = "paid" | "overdue" | "due-soon" | "upcoming";

const DUE_SOON_DAYS = 7;

function daysBetween(from: string, to: string): number {
  const parse = (date: string) => {
    const [year, month, day] = date.split("-").map(Number) as [number, number, number];
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((parse(to) - parse(from)) / 86_400_000);
}

export function billStatus(bill: Bill, today: string): BillStatus {
  if (bill.lastPaidDate !== null && bill.nextDueDate > today) return "paid";
  if (bill.nextDueDate < today) return "overdue";
  return daysBetween(today, bill.nextDueDate) <= DUE_SOON_DAYS ? "due-soon" : "upcoming";
}
