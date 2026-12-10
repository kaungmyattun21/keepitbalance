import type { Transaction } from "@keepitbalance/shared/finance";
import { describe, expect, it } from "vitest";
import { dayHeading, groupTransactionsByDay } from "./group-transactions-by-day.ts";

function transaction(id: string, date: string, type: Transaction["type"], amount: string): Transaction {
  return {
    id,
    type,
    amount,
    date,
    note: null,
    category: { id: "c1", name: "Food" } as Transaction["category"],
    receipt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

describe("groupTransactionsByDay", () => {
  it("returns no days for no transactions", () => {
    expect(groupTransactionsByDay([])).toEqual([]);
  });

  it("groups by calendar date and keeps the incoming order", () => {
    const days = groupTransactionsByDay([
      transaction("a", "2026-12-10", "expense", "5.00"),
      transaction("b", "2026-12-09", "expense", "1.00"),
      transaction("c", "2026-12-10", "expense", "2.50"),
    ]);
    expect(days.map((day) => day.date)).toEqual(["2026-12-10", "2026-12-09"]);
    expect(days[0]!.transactions.map((item) => item.id)).toEqual(["a", "c"]);
  });

  it("sums the day exactly in cents, with a sign for the net movement", () => {
    const [spent, earned, even] = groupTransactionsByDay([
      transaction("a", "2026-12-10", "expense", "0.10"),
      transaction("b", "2026-12-10", "expense", "0.20"),
      transaction("c", "2026-12-09", "income", "100"),
      transaction("d", "2026-12-09", "expense", "12.50"),
      transaction("e", "2026-12-08", "income", "3.00"),
      transaction("f", "2026-12-08", "expense", "3.00"),
    ]);
    expect(spent).toMatchObject({ netSign: "−", netAmount: "0.30" });
    expect(earned).toMatchObject({ netSign: "+", netAmount: "87.50" });
    expect(even).toMatchObject({ netSign: "", netAmount: "0.00" });
  });
});

describe("dayHeading", () => {
  it("names today and yesterday, including across a month boundary", () => {
    expect(dayHeading("2026-12-10", "2026-12-10")).toBe("Today");
    expect(dayHeading("2026-12-09", "2026-12-10")).toBe("Yesterday");
    expect(dayHeading("2026-11-30", "2026-12-01")).toBe("Yesterday");
  });

  it("falls back to a readable date for older days", () => {
    expect(dayHeading("2026-12-07", "2026-12-10")).toBe("Dec 7, 2026");
  });
});
