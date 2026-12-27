import type { CurrencyCode } from "@keepitbalance/shared/currency";

export const currencies = {
  USD: {
    name: "US Dollar",
    country: "United States",
    symbol: "$",
    region: "Americas",
    color: "bg-sapphire-tint text-sapphire",
  },
  EUR: {
    name: "Euro",
    country: "European Union",
    symbol: "€",
    region: "Europe",
    color: "bg-sapphire-tint text-sapphire",
  },
  JPY: {
    name: "Japanese Yen",
    country: "Japan",
    symbol: "¥",
    region: "Asia",
    color: "bg-rosewood-tint text-rosewood",
  },
  MMK: {
    name: "Myanmar Kyat",
    country: "Myanmar",
    symbol: "Ks",
    region: "Asia",
    color: "bg-champagne-tint text-champagne",
  },
  THB: {
    name: "Thai Baht",
    country: "Thailand",
    symbol: "฿",
    region: "Asia",
    color: "bg-rosewood-tint text-rosewood",
  },
} satisfies Record<
  CurrencyCode,
  { name: string; country: string; symbol: string; region: string; color: string }
>;
