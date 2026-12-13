import { X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { env } from "@/shared/lib/env";
import { CURRENCY_SYMBOL, formatMoney } from "@/shared/lib/format";
import type { ReceiptScan } from "../hooks/use-receipt-scan.ts";
import { receiptPending } from "../queries.ts";

function scanMessage({ receipt, uploading, loadError }: ReceiptScan): string {
  if (uploading) return "Uploading receipt…";
  if (!receipt) return loadError ?? "Loading receipt…";
  if (receiptPending(receipt)) return "Scanning receipt…";
  if (receipt.status === "failed") return "Couldn't scan this receipt.";
  const { merchant, total } = receipt.draft ?? {};
  const details = [merchant, total && `${CURRENCY_SYMBOL}${formatMoney(total)}`].filter(Boolean);
  return details.length ? `Scanned: ${details.join(" · ")}` : "Receipt attached";
}

export function ReceiptScanStatus({
  scan,
  attached,
  disabled,
}: {
  scan: ReceiptScan;
  attached: boolean;
  disabled?: boolean;
}) {
  const { receipt, error } = scan;
  if (!attached && !scan.uploading && !error) return null;
  return (
    <div className="grid min-w-0 gap-1">
      {(attached || scan.uploading) && (
        <div className="flex min-w-0 items-center gap-2">
          {receipt && (
            <a
              href={`${env.apiBaseUrl}${receipt.imageUrl}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Open original receipt image"
              className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-ring"
            >
              <img
                src={`${env.apiBaseUrl}${receipt.imageUrl}`}
                crossOrigin="use-credentials"
                alt=""
                className="size-6 rounded-md border border-border bg-card object-cover"
              />
            </a>
          )}
          <p role="status" className="min-w-0 flex-1 truncate text-body text-emerald">
            {scanMessage(scan)}
          </p>
          {receipt?.status === "failed" && (
            <Button type="button" variant="ghost" size="sm" disabled={scan.retrying} onClick={scan.rescan}>
              Retry
            </Button>
          )}
          {attached && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="shrink-0 text-muted-foreground"
              disabled={disabled}
              aria-label="Remove receipt"
              onClick={scan.remove}
            >
              <X aria-hidden />
            </Button>
          )}
        </div>
      )}
      {receipt?.draft?.warnings.map((warning) => (
        <p key={warning} className="text-xs text-muted-foreground">
          {warning}
        </p>
      ))}
      {error && (
        <p role="alert" className="text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
