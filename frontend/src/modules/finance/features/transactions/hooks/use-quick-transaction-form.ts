import { useCurrentUser } from "@/modules/auth";
import { decimalSeparator } from "@keepitbalance/shared/currency";
import { useRef } from "react";
import type { ReceiptDraft } from "@keepitbalance/shared/receipts";
import type { FormEvent, KeyboardEvent } from "react";
import { useWatch } from "react-hook-form";
import type { TransactionFormOptions } from "../types.ts";
import { amountAfterKey } from "../amount-keypad.ts";
import { useTransactionForm } from "./use-transaction-form.ts";

export function useQuickTransactionForm(options: TransactionFormOptions) {
  const { currency } = useCurrentUser();
  const transaction = useTransactionForm(options);
  const { form } = transaction;
  const amount = useWatch({ control: form.control, name: "amount" });
  const categoryId = useWatch({ control: form.control, name: "categoryId" });
  const saving = form.formState.isSubmitting;
  const pending = saving || transaction.receiptUploading;
  const beforeScan = useRef(form.getValues());
  function startScan() {
    beforeScan.current = { ...form.getValues() };
  }
  // A scan must not overwrite what was typed while it was running.
  function applyScan(draft: ReceiptDraft) {
    const before = beforeScan.current;
    const untouched = (name: "amount" | "date" | "note") => form.getValues(name) === before[name];
    transaction.applyReceiptDraft({
      ...draft,
      // Whole amounts read as they would if typed on the keypad.
      total: untouched("amount") ? (draft.total?.replace(/\.00$/, "") ?? null) : null,
      date: untouched("date") ? draft.date : null,
      merchant: untouched("note") ? draft.merchant : null,
    });
  }
  function selectCategory(id: string) {
    form.setValue("categoryId", id, { shouldDirty: true, shouldValidate: true });
  }
  function pressKey(key: string) {
    if (key === "." && currency === "JPY") return;
    if (pending) return;
    form.setValue("amount", amountAfterKey(form.getValues("amount"), key), {
      shouldDirty: true,
      shouldValidate: Boolean(form.formState.errors.amount),
    });
  }
  function handleAmountKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === decimalSeparator()) {
      event.preventDefault();
      pressKey(".");
      return;
    }
    if (/^[0-9.]$/.test(event.key) || event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      pressKey(event.key);
    }
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (pending || transaction.voiceBusy) {
      event.preventDefault();
      return;
    }
    const value = form.getValues("amount");
    if (value.endsWith(".")) form.setValue("amount", value.slice(0, -1));
    return transaction.handleSubmit(event);
  }
  return {
    ...transaction,
    amount,
    categoryId,
    saving,
    pending,
    startScan,
    applyScan,
    selectCategory,
    pressKey,
    handleAmountKey,
    handleSubmit,
  };
}
