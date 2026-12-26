import { expect, it } from "vitest";
import {
  editableAmount,
  detectCurrency,
  draftWarning,
  localAmount,
  parseAmountInput,
  fitsCurrency,
} from "./currency.ts";
import { parseQuickEntry } from "./quick-entry.ts";

it("normalizes typed decimals and pasted groups once", () => {
  expect(parseAmountInput("1.234,50", "de-DE")).toBe("1234.50");
  expect(parseAmountInput("12,50", "de-DE")).toBe("12.50");
  expect(parseAmountInput("12,3,4", "de-DE")).toBe("12,3,4");
  expect(parseAmountInput("၁,၂၃၄.၅၀", "my-MM")).toBe("1234.50");
  expect(parseAmountInput(localAmount("123.45", "de-DE"), "de-DE")).toBe("123.45");
  expect(parseQuickEntry("coffee 12,50 EUR", "2026-12-01", "de-DE")).toMatchObject({
    amount: "12.50",
    detectedCurrency: "EUR",
  });
});
it("preserves ambiguous symbols and blocks mismatched drafts", () => {
  expect(editableAmount("125.00", "JPY")).toBe("125");
  expect(editableAmount("125.25", "JPY")).toBe("125.25");
  expect(detectCurrency("USDA approved 85.00")).toBeUndefined();
  expect(detectCurrency("$10")).toBeUndefined();
  expect(detectCurrency("85 บาท")).toBe("THB");
  expect(draftWarning("85.00", "THB", "USD")).toContain("THB");
  expect(draftWarning("12.50", null, "JPY")).toContain("JPY");
  expect(fitsCurrency("12.00", "JPY")).toBe(true);
  expect(draftWarning("85.00", "THB", "THB")).toBeNull();
});
