import type { ReceiptDraft } from "@keepitbalance/shared/receipts";
import { CalendarDays, Store } from "lucide-react";
import { useCurrentUser } from "@/modules/auth";
import { useCurrencyDisplay } from "@/shared/lib/currency-display";
import { draftWarning } from "@keepitbalance/shared/currency";
import { formatMoney, formatCalendarDate } from "@/shared/lib/format";

export function ReceiptSummary({ draft }: { draft: ReceiptDraft }) {
  const { currency } = useCurrentUser();
  const display = useCurrencyDisplay();
  const warning = draft.total && draftWarning(draft.total, draft.detectedCurrency, currency);
  const { merchant, date, total, warnings } = draft;
  return (
    <div className="min-w-0 space-y-2">
      <dl
        aria-label="Scanned receipt"
        className="grid min-w-0 gap-2 rounded-lg border bg-card p-3 text-sm text-card-foreground"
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
          <dd className="min-w-0 text-right font-semibold wrap-anywhere tabular-nums">
            {total ? (
              <span className="font-heading text-lg text-brand">
                {formatMoney(total, { currency: draft.detectedCurrency ?? currency, display })}
              </span>
            ) : (
              "Not detected"
            )}
          </dd>
        </div>
      </dl>
      {warning && (
        <p role="alert" className="text-sm text-destructive">
          {warning}
        </p>
      )}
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
