import { currencySchema, type CurrencyCode } from "@keepitbalance/shared/currency";
import { Check, Search } from "lucide-react";
import { useState } from "react";
import { CurrencyBadge } from "@/shared/components/CurrencyBadge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { currencies } from "@/shared/lib/currencies";

const regions = ["All", "Popular", "Asia", "Europe", "Americas"] as const;
const popular: CurrencyCode[] = ["USD", "EUR", "JPY"];

type CurrencyPickerProps = {
  selected: CurrencyCode | null;
  disabled: boolean;
  onSelect: (code: CurrencyCode) => void;
};

export function CurrencyPicker({ selected, disabled, onSelect }: CurrencyPickerProps) {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState<(typeof regions)[number]>("All");
  const matches = currencySchema.options.filter((code) => {
    const { name, country, symbol, region: area } = currencies[code];
    const inRegion = region === "All" || (region === "Popular" ? popular.includes(code) : region === area);
    return (
      inRegion &&
      [name, code, country, symbol].some((text) => text.toLowerCase().includes(search.trim().toLowerCase()))
    );
  });

  return (
    <section aria-label="Available currencies">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search currencies"
          placeholder="Search currency name, code, or country…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-12 rounded-2xl bg-card pr-4 pl-11 dark:bg-card"
        />
      </div>
      <div className="mt-3 mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter currencies">
        {regions.map((label) => (
          <Button
            variant="ghost"
            key={label}
            type="button"
            aria-pressed={region === label}
            onClick={() => setRegion(label)}
            className="h-10 rounded-xl bg-muted font-semibold text-muted-foreground aria-pressed:bg-brand aria-pressed:text-brand-foreground"
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 @min-[36rem]:grid-cols-2 @min-[57rem]:grid-cols-3">
        {matches.map((code) => {
          const { name, country, symbol } = currencies[code];
          return (
            <Button
              variant="outline"
              type="button"
              key={code}
              aria-pressed={selected === code}
              disabled={disabled}
              onClick={() => onSelect(code)}
              className="h-auto min-h-20 gap-3 rounded-2xl px-4 py-3 text-left text-base font-normal whitespace-normal hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand/5"
            >
              <CurrencyBadge code={code} />
              <span className="flex-1">
                <span className="font-semibold">{name}</span>{" "}
                <span className="text-sm text-muted-foreground">{code}</span>
                <span className="block text-sm text-muted-foreground">
                  {country} · {symbol}
                </span>
              </span>
              {selected === code && (
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground">
                  <Check aria-hidden className="size-4" />
                </span>
              )}
            </Button>
          );
        })}
      </div>
      {!matches.length && (
        <p role="status" className="py-6 text-center text-muted-foreground">
          No currencies match this search and filter.
        </p>
      )}
    </section>
  );
}
