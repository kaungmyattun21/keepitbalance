import type { Bill } from "@keepitbalance/shared/finance";
import { describe, expect, it } from "vitest";
import { billStatus } from "./bill-status.ts";

const bill = (nextDueDate: string, lastPaidDate: string | null = null) =>
  ({ nextDueDate, lastPaidDate }) as Bill;

describe("billStatus", () => {
  it("marks a bill paid until its next due date", () => {
    expect(billStatus(bill("2026-12-20", "2026-12-01"), "2026-12-10")).toBe("paid");
    expect(billStatus(bill("2026-12-10", "2026-11-10"), "2026-12-10")).toBe("due-soon");
  });

  it("flags bills past their due date as overdue", () => {
    expect(billStatus(bill("2026-12-09"), "2026-12-10")).toBe("overdue");
  });

  it("calls bills due within a week, today included, due soon", () => {
    expect(billStatus(bill("2026-12-10"), "2026-12-10")).toBe("due-soon");
    expect(billStatus(bill("2026-12-17"), "2026-12-10")).toBe("due-soon");
    expect(billStatus(bill("2026-12-18"), "2026-12-10")).toBe("upcoming");
  });

  it("counts days correctly across a month boundary", () => {
    expect(billStatus(bill("2027-01-02"), "2026-12-28")).toBe("due-soon");
    expect(billStatus(bill("2027-01-06"), "2026-12-28")).toBe("upcoming");
  });
});
