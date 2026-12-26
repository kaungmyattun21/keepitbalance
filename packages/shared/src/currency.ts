import { z } from "zod";
import { moneySchema } from "./schemas.ts";

export const currencySchema = z.enum(["USD", "THB", "EUR", "MMK", "JPY"]);
export type CurrencyCode = z.infer<typeof currencySchema>;

export const changeCurrencySchema = z.strictObject({
  currency: currencySchema,
  expectedCurrency: currencySchema.nullable(),
  budgetCorrections: z
    .array(
      z.strictObject({
        id: z.uuid(),
        previousAmount: moneySchema.refine((amount) => !fitsCurrency(amount, "JPY")),
        amount: z.string().regex(/^[1-9]\d{0,9}$/),
      }),
    )
    .optional(),
});
export type ChangeCurrency = z.infer<typeof changeCurrencySchema>;

export function fractionDigits(currency?: string | null) {
  return currency === "JPY" ? 0 : 2;
}

export function fitsCurrency(amount: string, currency?: string | null) {
  return fractionDigits(currency) === 2 || !/\.[0-9]*[1-9]/.test(amount);
}

const defaultDecimal =
  new Intl.NumberFormat().formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? ".";
export function decimalSeparator(locale?: string) {
  if (!locale) return defaultDecimal;
  return (
    new Intl.NumberFormat(locale).formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? "."
  );
}

// A JPY input starts with an integer even when the API pads every amount to two places.
export function editableAmount(amount: string, currency?: string | null) {
  return currency === "JPY" ? amount.replace(/\.00$/, "") : amount;
}

export function localAmount(amount: string, locale?: string) {
  return amount.replace(".", decimalSeparator(locale));
}

// Only normalize human input. Stored strings and model output are already canonical.
export function parseAmountInput(input: string, locale?: string) {
  if (!input || /^\d+$/.test(input)) return input;
  const formatter = new Intl.NumberFormat(locale);
  const parts = formatter.formatToParts(1234567.89);
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? ".";
  const group = parts.find((part) => part.type === "group")?.value;
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  let value = input.trim();
  for (let i = 0; i <= 9; i++) value = value.replaceAll(digits.format(i), String(i));
  const [whole = "", fraction, ...extra] = value.split(decimal);
  if (extra.length || (fraction !== undefined && !/^\d{0,2}$/.test(fraction))) return input;
  let integer = whole;
  if (group && whole.includes(group)) {
    integer = whole.replaceAll(group, "");
    if (!/^\d{1,10}$/.test(integer)) return input;
    const grouped = formatter.format(Number(integer));
    if (grouped !== whole && grouped !== input.trim().split(decimal)[0]) return input;
  }
  return fraction === undefined ? integer : integer + "." + fraction;
}

// A bare dollar or yen sign can refer to more than one currency.
export function detectCurrency(text: string): string | undefined {
  const codes = new Set<string>();
  for (const match of text.matchAll(
    /(?<!\p{L})(?:USD|THB|EUR|MMK|JPY|GBP|CAD|AUD|SGD|CNY|INR|KRW|VND|MYR|IDR|PHP|HKD|CHF|NZD|AED|BDT)(?!\p{L})/giu,
  ))
    codes.add(match[0].toUpperCase());
  if (/฿|บาท|ဘတ်|\bbaht\b/i.test(text)) codes.add("THB");
  if (/ကျပ်|\bkyats?\b/i.test(text)) codes.add("MMK");
  if (/€|\beuros?\b/i.test(text)) codes.add("EUR");
  if (/\byen\b|円/i.test(text)) codes.add("JPY");
  if (/\bUS\s*(?:\$|dollars?\b)/i.test(text)) codes.add("USD");
  if (/₹/.test(text)) codes.add("INR");
  if (/£/.test(text)) codes.add("GBP");
  return codes.size === 1 ? [...codes][0] : undefined;
}

export function draftWarning(amount: string, source?: string | null, currency?: string | null) {
  if (source && currency && source !== currency)
    return `Detected ${source}. Enter the amount in ${currency} before saving.`;
  if (!fitsCurrency(amount, currency))
    return "JPY requires a whole amount. Check the suggested amount before saving.";
  return null;
}
