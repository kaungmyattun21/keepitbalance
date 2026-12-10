import { daysBetween } from "@keepitbalance/shared/dates";
import type { Bill } from "@keepitbalance/shared/finance";

export const UPCOMING_WINDOW_DAYS = 14;

export type UpcomingBill = { bill: Bill; daysUntilDue: number };

export function upcomingBills(bills: Bill[], today: string): UpcomingBill[] {
  return bills
    .map((bill) => ({ bill, daysUntilDue: daysBetween(today, bill.nextDueDate) }))
    .filter(({ daysUntilDue }) => daysUntilDue <= UPCOMING_WINDOW_DAYS)
    .sort((left, right) => left.daysUntilDue - right.daysUntilDue);
}

export function dueLabel(daysUntilDue: number): string {
  if (daysUntilDue < -1) return `${-daysUntilDue} days overdue`;
  if (daysUntilDue === -1) return "1 day overdue";
  if (daysUntilDue === 0) return "Due today";
  if (daysUntilDue === 1) return "Due tomorrow";
  return `Due in ${daysUntilDue} days`;
}
