import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ReceiptDraft } from "@keepitbalance/shared/receipts";
import { receiptPending, receiptQuery, useRetryReceipt, useUploadReceipt } from "../queries.ts";

type ReceiptScanOptions = {
  receiptId?: string;
  onSelect: (id: string | undefined) => void;
  onStart: () => void;
  onDraft: (draft: ReceiptDraft) => void;
  onUploadingChange: (uploading: boolean) => void;
};

export function useReceiptScan({
  receiptId,
  onSelect,
  onStart,
  onDraft,
  onUploadingChange,
}: ReceiptScanOptions) {
  const upload = useUploadReceipt();
  const retry = useRetryReceipt(receiptId ?? "");
  const query = useQuery({ ...receiptQuery(receiptId ?? ""), enabled: Boolean(receiptId) });
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const appliedId = useRef<string | undefined>(undefined);
  const receipt = receiptId ? query.data : undefined;

  const applyOnce = useEffectEvent(() => {
    if (!receipt?.draft || receiptPending(receipt) || appliedId.current === receipt.id) return;
    appliedId.current = receipt.id;
    onDraft(receipt.draft);
  });
  useEffect(() => applyOnce(), [receipt]);

  function scan(file: File) {
    setSelectionError(null);
    onStart();
    onUploadingChange(true);
    upload.mutate(file, {
      onSuccess: ({ data }) => {
        if (data.status === "confirmed") {
          setSelectionError("This receipt is already attached to another transaction.");
          return;
        }
        appliedId.current = undefined;
        onSelect(data.id);
      },
      onSettled: () => onUploadingChange(false),
    });
  }

  function remove() {
    setSelectionError(null);
    upload.reset();
    onSelect(undefined);
  }

  function rescan() {
    appliedId.current = undefined;
    retry.mutate();
  }

  return {
    receipt,
    uploading: upload.isPending,
    retrying: retry.isPending,
    loadError: query.error?.message ?? null,
    error: selectionError ?? upload.error?.message ?? retry.error?.message ?? null,
    scan,
    remove,
    rescan,
  };
}

export type ReceiptScan = ReturnType<typeof useReceiptScan>;
