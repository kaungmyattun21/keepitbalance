import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Delete, RotateCcw } from "lucide-react";
import { Link } from "react-router";
import type { Category } from "@keepitbalance/shared/finance";
import { todayIn } from "@keepitbalance/shared/dates";
import { useCurrentUser } from "@/modules/auth";
import { FieldIdScope } from "@/shared/components/form/FieldIdScope";
import { FormAlert } from "@/shared/components/form/FormAlert";
import { TextField } from "@/shared/components/form/TextField";
import { Button } from "@/shared/components/ui/button";
import { FieldError } from "@/shared/components/ui/field";
import { CURRENCY_SYMBOL, formatMoney } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { DiamondMascot } from "../../../shared/components/DiamondMascot.tsx";
import { categoryGroupsQuery } from "../../../shared/hooks/use-category-groups.ts";
import { useQuickTransactionForm } from "../hooks/use-quick-transaction-form.ts";
import { CategoryTiles } from "./CategoryTiles.tsx";
import { TransactionTypeField } from "./TransactionTypeField.tsx";
import { ReceiptScanStatus } from "../../receipts/components/ReceiptScanStatus.tsx";
import { ScanReceiptButton } from "../../receipts/components/ScanReceiptButton.tsx";
import { useReceiptScan } from "../../receipts/hooks/use-receipt-scan.ts";
import { VoiceLogRow } from "../../voice-entry/components/VoiceLogRow.tsx";

const actionButton = "h-11 rounded-xl bg-card text-sm font-semibold";

function EntryForm({ categories, onSaved }: { categories: Category[]; onSaved: () => void }) {
  const user = useCurrentUser();
  const today = todayIn(user.timezone ?? "UTC");
  const [dateShown, setDateShown] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(true);
  const {
    form,
    formError,
    amount,
    categoryId,
    date,
    saving,
    pending,
    startScan,
    applyScan,
    selectedType,
    changeType,
    selectCategory,
    pressKey,
    handleAmountKey,
    handleSubmit,
    receiptId,
    selectReceipt,
    applyVoiceEntry,
    applyVoiceDraft,
    voiceBusy,
    setVoiceBusy,
    setReceiptUploading,
  } = useQuickTransactionForm({ categories, today, onSaved });
  const income = selectedType === "income";
  const typeCategories = categories.filter((category) => category.type === selectedType);
  const { errors } = form.formState;
  // Stays out of the way for today, but a spoken or scanned date must be visible.
  if (!dateShown && (date !== today || errors.date)) setDateShown(true);
  const receiptScan = useReceiptScan({
    receiptId,
    onSelect: selectReceipt,
    onStart: startScan,
    onDraft: applyScan,
    onUploadingChange: setReceiptUploading,
  });
  return (
    <FieldIdScope>
      <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <fieldset
          disabled={pending}
          onFocusCapture={(event) => {
            // Let date and note fields use the system keyboard without a second keypad.
            if (event.target instanceof HTMLInputElement && event.target.type !== "file")
              setKeypadOpen(event.target.readOnly);
          }}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-5 py-3"
        >
          <FormAlert message={formError} />
          <div className="mx-auto w-72 max-w-full [&_[data-slot=field-legend]]:sr-only [&_[data-slot=toggle-group-item]]:h-9">
            <TransactionTypeField value={selectedType} onChange={changeType} disabled={pending} />
          </div>
          <DiamondMascot state="logging" className="mx-auto mt-2 size-14 [@media(max-height:760px)]:hidden" />
          <div className="text-center">
            <label htmlFor="quick-transaction-amount" className="sr-only">
              Amount
            </label>
            <div
              className={cn(
                "flex min-w-0 items-center justify-center text-[2.5rem] leading-14 font-bold tracking-[-0.025em] tabular-nums",
                income ? "text-income" : "text-foreground",
              )}
            >
              <span aria-hidden>{CURRENCY_SYMBOL}</span>
              {/* The hidden copy sizes the input so that the symbol stays against the digits. */}
              <span className="inline-grid min-w-0">
                <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre">
                  {amount || "0"}
                </span>
                <input
                  {...form.register("amount")}
                  id="quick-transaction-amount"
                  value={amount}
                  size={1}
                  readOnly
                  inputMode="none"
                  placeholder="0"
                  onKeyDown={handleAmountKey}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? "quick-transaction-amount-error" : undefined}
                  className="col-start-1 row-start-1 w-full min-w-0 bg-transparent outline-none placeholder:text-current placeholder:opacity-30"
                />
              </span>
            </div>
            <FieldError id="quick-transaction-amount-error" errors={[errors.amount]} />
          </div>
          <div className="grid min-w-0 gap-3">
            <div className="px-4">
              <input
                {...form.register("note")}
                aria-label="Note"
                aria-invalid={Boolean(errors.note)}
                placeholder="Add a note"
                autoComplete="off"
                className="h-10 w-full min-w-0 border-b border-border bg-transparent px-2 text-center text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring"
              />
              <FieldError errors={[errors.note]} />
            </div>
            {dateShown && <TextField control={form.control} name="date" label="Date" type="date" />}
            <VoiceLogRow
              disabled={pending}
              onTranscript={applyVoiceEntry}
              onEntry={applyVoiceDraft}
              onBusyChange={setVoiceBusy}
              buttonClassName={actionButton}
            >
              <ScanReceiptButton
                disabled={pending || voiceBusy}
                onFile={receiptScan.scan}
                className={cn(actionButton, "text-emerald")}
              />
            </VoiceLogRow>
            <ReceiptScanStatus scan={receiptScan} attached={Boolean(receiptId)} disabled={pending} />
            <CategoryTiles
              key={selectedType}
              categories={typeCategories}
              value={categoryId}
              onChange={selectCategory}
              error={errors.categoryId}
              disabled={pending}
            />
            {typeCategories.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No categories for this type.{" "}
                <Link className="text-emerald underline" to="/finance/categories" onClick={onSaved}>
                  Manage categories
                </Link>
              </p>
            )}
          </div>
        </fieldset>
        <div className="shrink-0 px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {keypadOpen ? (
            <div
              role="group"
              aria-label="Amount keypad"
              className="mb-3 grid grid-cols-3 gap-2 [@media(max-height:760px)]:gap-1.5"
            >
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "Backspace"].map((key) => (
                <Button
                  key={key}
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  aria-label={key === "." ? "Decimal point" : key === "Backspace" ? "Delete last digit" : key}
                  className="h-11 rounded-xl border border-border bg-card text-xl font-semibold tabular-nums transition-transform hover:bg-muted active:scale-95 [@media(max-height:760px)]:h-10"
                  onClick={() => pressKey(key)}
                >
                  {key === "Backspace" ? <Delete className="size-5" aria-hidden /> : key}
                </Button>
              ))}
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              className="mb-2 w-full text-muted-foreground"
              onClick={() => {
                setKeypadOpen(true);
                form.setFocus("amount");
              }}
            >
              Show keypad
            </Button>
          )}
          <Button
            type="submit"
            disabled={pending || voiceBusy}
            className="h-13 w-full rounded-xl text-base font-semibold [@media(max-height:760px)]:h-11"
          >
            {saving
              ? "Saving…"
              : `Save ${income ? "Income" : "Expense"}${
                  Number(amount) > 0 ? ` ${income ? "+" : "-"}${CURRENCY_SYMBOL}${formatMoney(amount)}` : ""
                }`}
          </Button>
        </div>
      </form>
    </FieldIdScope>
  );
}

export default function QuickTransactionForm({ onSaved }: { onSaved: () => void }) {
  const groups = useQuery(categoryGroupsQuery);
  if (!groups.data) {
    return groups.isError ? (
      <div className="space-y-4 p-6">
        <p role="alert" className="text-sm text-destructive">
          Couldn't load categories. Please try again.
        </p>
        <Button variant="outline" onClick={() => void groups.refetch()}>
          <RotateCcw aria-hidden />
          Retry
        </Button>
      </div>
    ) : (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Loading categories…
      </p>
    );
  }
  return <EntryForm categories={groups.data.flatMap((group) => group.categories)} onSaved={onSaved} />;
}
