import { decimalSeparator, localAmount } from "@keepitbalance/shared/currency";
import { startTransition, useState, ViewTransition } from "react";
import { useQuery } from "@tanstack/react-query";
import { Controller } from "react-hook-form";
import { CalendarDays, Delete, RotateCcw } from "lucide-react";
import { Link, useLocation } from "react-router";
import type { Category } from "@keepitbalance/shared/finance";
import { todayIn } from "@keepitbalance/shared/dates";
import { useCurrentUser } from "@/modules/auth";
import { FieldIdScope } from "@/shared/components/form/FieldIdScope";
import { FormAlert } from "@/shared/components/form/FormAlert";
import { CalendarPopover } from "@/shared/components/ui/date-picker";
import { Button } from "@/shared/components/ui/button";
import { FieldError } from "@/shared/components/ui/field";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";
import { formatCalendarDate } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { DiamondMascot } from "@/shared/components/DiamondMascot";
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
  const formatMoney = useMoneyFormatter();

  const user = useCurrentUser();
  const { currency } = user;
  const { pathname, search } = useLocation();
  const today = todayIn(user.timezone ?? "UTC");
  const [keypadOpen, setKeypadOpen] = useState(true);
  const {
    form,
    formError,
    amount,
    categoryId,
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
  const receiptScan = useReceiptScan({
    receiptId,
    onSelect: selectReceipt,
    onStart: startScan,
    onDraft: applyScan,
    onUploadingChange: setReceiptUploading,
  });
  return (
    <FieldIdScope>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col motion-safe:animate-content-fade"
      >
        <fieldset
          disabled={pending}
          onFocusCapture={(event) => {
            // Let the note field use the system keyboard without a second keypad.
            if (event.target instanceof HTMLInputElement && event.target.type !== "file")
              setKeypadOpen(event.target.readOnly);
          }}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 min-[25rem]:px-5"
        >
          <div className="flex min-h-full flex-col justify-evenly gap-2">
            <FormAlert message={formError} />
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 [&_[data-slot=field-legend]]:sr-only [&_[data-slot=toggle-group-item]]:h-9 [&_[data-slot=toggle-group-item]]:px-1">
              <TransactionTypeField
                value={selectedType}
                onChange={(type) => startTransition(() => changeType(type))}
                disabled={pending}
              />
              <Controller
                control={form.control}
                name="date"
                render={({ field, fieldState }) => (
                  <CalendarPopover label="Date" today={today} value={field.value} onChange={field.onChange}>
                    <Button
                      ref={field.ref}
                      type="button"
                      variant="outline"
                      disabled={pending}
                      onBlur={field.onBlur}
                      aria-label="Date"
                      aria-describedby="quick-transaction-date-value"
                      aria-invalid={fieldState.invalid}
                      value={field.value}
                      className="h-12 w-32 gap-1.5 rounded-lg bg-card px-1.5 text-sm font-semibold tabular-nums max-[22rem]:w-28 max-[22rem]:text-xs"
                    >
                      <CalendarDays aria-hidden />
                      <span id="quick-transaction-date-value" className="truncate">
                        {field.value === today ? "Today" : formatCalendarDate(field.value)}
                      </span>
                    </Button>
                  </CalendarPopover>
                )}
              />
            </div>
            <FieldError errors={[errors.date]} />
            <div className="text-center">
              <DiamondMascot state="logging" className="mx-auto size-14 [@media(max-height:800px)]:hidden" />
              <label htmlFor="quick-transaction-amount" className="sr-only">
                Amount
              </label>
              <ViewTransition update="entry-total">
                <div
                  className={cn(
                    "flex min-w-0 items-center justify-center font-heading text-[2.5rem] leading-tight font-semibold tracking-[-0.025em] tabular-nums",
                    income ? "text-income" : "text-foreground",
                  )}
                >
                  <span className="mr-2 text-sm font-medium text-muted-foreground">{currency}</span>
                  {/* The hidden copy keeps the input as wide as the typed digits. */}
                  <span className="inline-grid min-w-0">
                    <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre">
                      {localAmount(amount) || "0"}
                    </span>
                    <input
                      {...form.register("amount")}
                      id="quick-transaction-amount"
                      value={localAmount(amount)}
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
              </ViewTransition>
              <FieldError id="quick-transaction-amount-error" errors={[errors.amount]} />
            </div>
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
            <ViewTransition
              key={selectedType}
              enter={income ? "slide-right" : "slide-left"}
              exit={income ? "slide-right" : "slide-left"}
            >
              <div className={income ? "entry-income" : "entry-expense"}>
                <CategoryTiles
                  categories={typeCategories}
                  value={categoryId}
                  onChange={selectCategory}
                  error={errors.categoryId}
                  disabled={pending}
                />
                {typeCategories.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    No categories for this type.{" "}
                    <Link
                      className="text-emerald underline"
                      to="/categories"
                      state={{ returnTo: pathname + search }}
                      onClick={onSaved}
                    >
                      Manage categories
                    </Link>
                  </p>
                )}
              </div>
            </ViewTransition>
          </div>
        </fieldset>
        <div className="shrink-0 px-4 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] min-[25rem]:px-5">
          <div className="relative mb-2 min-h-9">
            <div
              aria-hidden={!keypadOpen}
              inert={!keypadOpen}
              className={cn(
                "grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 motion-safe:ease-navigation",
                keypadOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div
                role="group"
                aria-label="Amount keypad"
                className="grid min-h-0 grid-cols-3 gap-2 overflow-hidden [@media(max-height:700px)]:gap-1.5"
              >
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "Backspace"].map((key) => (
                  <Button
                    key={key}
                    type="button"
                    variant="ghost"
                    disabled={pending || (currency === "JPY" && key === ".")}
                    aria-label={
                      key === "." ? "Decimal point" : key === "Backspace" ? "Delete last digit" : key
                    }
                    className="h-[clamp(2.75rem,5.6dvh,3.5rem)] rounded-xl border border-border bg-card font-heading text-xl font-semibold tabular-nums hover:bg-muted motion-safe:active:scale-95"
                    onClick={() => pressKey(key)}
                  >
                    {key === "Backspace" ? (
                      <Delete className="size-5" aria-hidden />
                    ) : key === "." ? (
                      decimalSeparator()
                    ) : (
                      key
                    )}
                  </Button>
                ))}
              </div>
            </div>
            {!keypadOpen && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                className="absolute inset-x-0 bottom-0 w-full text-muted-foreground"
                onClick={() => {
                  setKeypadOpen(true);
                  form.setFocus("amount");
                }}
              >
                Show keypad
              </Button>
            )}
          </div>
          <Button
            type="submit"
            disabled={pending || voiceBusy}
            className="h-13 w-full rounded-xl text-base font-semibold [@media(max-height:760px)]:h-11"
          >
            {saving ? (
              "Saving…"
            ) : (
              <>
                <ViewTransition update="entry-label">
                  <span>Save {income ? "Income" : "Expense"}</span>
                </ViewTransition>{" "}
                {Number(amount) > 0 && (
                  <ViewTransition update="entry-total">
                    <span className="font-heading">
                      {income ? "+" : "-"}
                      {formatMoney(amount)}
                    </span>
                  </ViewTransition>
                )}
              </>
            )}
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
      <ViewTransition exit="view-swap">
        <p role="status" className="p-6 text-sm text-muted-foreground motion-safe:animate-content-fade">
          Loading categories…
        </p>
      </ViewTransition>
    );
  }
  return (
    <ViewTransition enter="view-swap" update="none">
      <EntryForm categories={groups.data.flatMap((group) => group.categories)} onSaved={onSaved} />
    </ViewTransition>
  );
}
