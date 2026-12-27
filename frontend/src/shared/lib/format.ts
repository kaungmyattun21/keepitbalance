import { currencies } from "./currencies";
import type { CurrencyDisplay } from "./currency-display";
import { currencySchema, fractionDigits, fitsCurrency } from "@keepitbalance/shared/currency";

type MoneyOptions = {
  currency?: string | null;
  locale?: string;
  display?: CurrencyDisplay;
};

export function formatMoney(amount: string, { currency, locale, display }: MoneyOptions = {}): string {
  const digits = display?.hideZeros === false ? 2 : fractionDigits(currency);
  // Drafts and calculated averages can have more precision than a ledger entry.
  const formatter = new Intl.NumberFormat(locale, {
    ...(currency ? { style: "currency", currency } : { style: "decimal" }),
    minimumFractionDigits: display?.hideZeros && !/\.\d*[1-9]/.test(amount) ? 0 : digits,
    currencyDisplay: display?.showCode ? "code" : "symbol",
    maximumFractionDigits: fitsCurrency(amount, currency) ? digits : 2,
  });
  const value = amount as Intl.StringNumericLiteral;
  if (!currency || !display?.position) return formatter.format(value);

  const parts = formatter.formatToParts(value);
  const code = currencySchema.safeParse(currency).data;
  const unit =
    code && !display.showCode
      ? currencies[code].symbol
      : (parts.find((part) => part.type === "currency")?.value ?? currency);
  const number = parts
    .filter((part) => part.type !== "currency" && part.type !== "literal")
    .map((part) => part.value)
    .join("");
  if (display.position === "after") return number + " " + unit;
  const sign = parts.find((part) => part.type === "minusSign")?.value ?? "";
  return sign + unit + (display.showCode || /[a-z]$/i.test(unit) ? " " : "") + number.slice(sign.length);
}

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH = /^(\d{4})-(\d{2})$/;

// Formatted as a UTC date so no timezone can shift the day.
export function formatCalendarDate(
  date: string,
  { locale, style = "medium" }: { locale?: string; style?: "short" | "medium" | "long" | "full" } = {},
): string {
  const match = CALENDAR_DATE.exec(date);
  if (!match) throw new RangeError(`Expected YYYY-MM-DD, got "${date}"`);
  const [, year, month, day] = match;
  return new Intl.DateTimeFormat(locale, { dateStyle: style, timeZone: "UTC" }).format(
    new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))),
  );
}

export function formatMonth(month: string, { locale }: { locale?: string } = {}): string {
  const match = MONTH.exec(month);
  if (!match) throw new RangeError(`Expected YYYY-MM, got "${month}"`);
  const [, year, monthNumber] = match;
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(Number(year), Number(monthNumber) - 1, 1)),
  );
}

export function formatDateTime(iso: string, timeZone: string, { locale }: { locale?: string } = {}): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone }).format(
    new Date(iso),
  );
}
