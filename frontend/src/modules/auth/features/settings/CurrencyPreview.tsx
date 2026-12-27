import { SegmentedControl } from "@/shared/components/form/SegmentedControl";
import type { CurrencyCode } from "@keepitbalance/shared/currency";
import { CurrencyBadge } from "@/shared/components/CurrencyBadge";
import { currencies } from "@/shared/lib/currencies";
import { useCurrencyDisplay } from "@/shared/lib/currency-display";
import { formatMoney } from "@/shared/lib/format";

function DisplayChoice({
  label,
  options,
  second,
  onChange,
}: {
  label: string;
  options: [string, string];
  second: boolean;
  onChange: (second: boolean) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-muted-foreground">{label}</legend>
      <SegmentedControl
        value={second ? "second" : "first"}
        options={[
          { value: "first", label: options[0] },
          { value: "second", label: options[1] },
        ]}
        onValueChange={(value) => onChange(value === "second")}
      />
    </fieldset>
  );
}

export function CurrencyPreview({ code }: { code: CurrencyCode | null }) {
  const display = useCurrencyDisplay();
  const unit = code ? currencies[code] : null;
  const symbol = display.showCode ? (code ?? "USD") : (unit?.symbol ?? "$");
  const preview = (amount: string) => formatMoney(amount, { currency: code ?? "USD", display });
  const after = display.position ? display.position === "after" : preview("1").search(/\p{Number}/u) === 0;

  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-6" aria-label="Currency display">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5 sm:pb-6">
        <div className="flex items-center gap-3">
          <CurrencyBadge code={code} large />
          <div>
            <p className="text-sm text-muted-foreground">
              {code ? `Selected currency · ${code}` : "Account currency"}
            </p>
            <h2 className="font-heading text-xl font-semibold">{unit?.name ?? "Choose a currency"}</h2>
            {unit && (
              <p className="text-sm text-muted-foreground">
                {unit.country} · Symbol {unit.symbol}
              </p>
            )}
          </div>
        </div>
        <div className="sm:text-right" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            {code ? "Preview balance" : "Preview balance · USD"}
          </p>
          <p className="font-heading text-3xl font-semibold tabular-nums">{preview("43200")}</p>
          <p className="text-sm text-muted-foreground">
            Sample coffee ·{" "}
            <span className="font-heading">{preview(code === "JPY" ? "-350" : "-12.50")}</span>
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 @min-[46rem]:grid-cols-3">
        <DisplayChoice
          label="Symbol position"
          options={[`Before (${symbol}10)`, `After (10 ${symbol})`]}
          second={after}
          onChange={(end) => useCurrencyDisplay.setState({ position: end ? "after" : "before" })}
        />
        <DisplayChoice
          label="Decimals"
          options={["Show .00", "Hide .00"]}
          second={display.hideZeros ?? code === "JPY"}
          onChange={(hideZeros) => useCurrencyDisplay.setState({ hideZeros })}
        />
        <DisplayChoice
          label="Currency code"
          options={["Symbol only", "Show code"]}
          second={display.showCode ?? false}
          onChange={(showCode) => useCurrencyDisplay.setState({ showCode })}
        />
      </div>
    </section>
  );
}
