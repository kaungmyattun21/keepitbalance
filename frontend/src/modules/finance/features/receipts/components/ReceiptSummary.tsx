import type { ReceiptDraft } from "@keepitbalance/shared/receipts";
import { CalendarDays, Store } from "lucide-react";
import { CURRENCY_SYMBOL, formatCalendarDate, formatMoney } from "@/shared/lib/format";

export function ReceiptSummary({ draft }: { draft: ReceiptDraft }) {
  const { merchant, date, total, warnings } = draft;
  return (
    <div className="min-w-0 space-y-2">
      <dl
        aria-label="Scanned receipt"
        className="grid min-w-0 gap-2 rounded-xl border bg-card p-3 text-sm text-card-foreground"
      >
        <div className="flex items-baseline justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <Store className="size-4" aria-hidden />
            Merchant
          </dt>
          <dd className="min-w-0 text-right font-medium wrap-anywhere">{merchant || "Not detected"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays className="size-4" aria-hidden />
            Date
          </dt>
          <dd className="text-right font-medium">{date ? formatCalendarDate(date) : "Not detected"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-dashed pt-2">
          <dt className="font-semibold">Total</dt>
          <dd className="min-w-0 text-right font-bold wrap-anywhere tabular-nums">
            {total ? (
              <span className="text-lg text-brand">
                {CURRENCY_SYMBOL}
                {formatMoney(total)}
              </span>
            ) : (
              "Not detected"
            )}
          </dd>
        </div>
      </dl>
      {warnings.length > 0 && (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
