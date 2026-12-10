import type { Bill } from "@keepitbalance/shared/finance";
import { describe, expect, it } from "vitest";
import { dueLabel, upcomingBills } from "./upcoming-bills.ts";

const bill = (name: string, nextDueDate: string, lastPaidDate: string | null = null) =>
  ({ id: name, name, nextDueDate, lastPaidDate }) as Bill;

describe("upcomingBills", () => {
  it("keeps overdue bills and those due within two weeks, soonest first", () => {
    const result = upcomingBills(
      [
        bill("Gym", "2026-12-24"),
        bill("Rent", "2026-12-25"),
        bill("Insurance", "2027-01-30"),
        bill("Phone", "2026-12-08"),
        bill("Internet", "2026-12-12", "2026-11-12"),
      ],
      "2026-12-10",
    );
    expect(result.map(({ bill, daysUntilDue }) => [bill.name, daysUntilDue])).toEqual([
      ["Phone", -2],
      ["Internet", 2],
      ["Gym", 14],
    ]);
  });
});

describe("dueLabel", () => {
  it("reads naturally around today", () => {
    expect([-3, -1, 0, 1, 6].map(dueLabel)).toEqual([
      "3 days overdue",
      "1 day overdue",
      "Due today",
      "Due tomorrow",
      "Due in 6 days",
    ]);
  });
});
