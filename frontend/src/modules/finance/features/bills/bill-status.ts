import { daysBetween } from "@keepitbalance/shared/dates";
import type { Bill } from "@keepitbalance/shared/finance";

export type BillStatus = "paid" | "overdue" | "due-soon" | "upcoming";

const DUE_SOON_DAYS = 7;

export function billStatus(bill: Bill, today: string): BillStatus {
  if (bill.lastPaidDate !== null && bill.nextDueDate > today) return "paid";
  if (bill.nextDueDate < today) return "overdue";
  return daysBetween(today, bill.nextDueDate) <= DUE_SOON_DAYS ? "due-soon" : "upcoming";
}
