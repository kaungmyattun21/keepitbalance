import { useCurrentUser } from "@/modules/auth";
import { localAmount } from "@keepitbalance/shared/currency";
import { Plus } from "lucide-react";
import { NOTE_MAX_LENGTH } from "@keepitbalance/shared/finance";
import { FieldIdScope } from "@/shared/components/form/FieldIdScope";
import { FormAlert } from "@/shared/components/form/FormAlert";
import { SelectField } from "@/shared/components/form/SelectField";
import { TextareaField } from "@/shared/components/form/TextareaField";
import { TextField } from "@/shared/components/form/TextField";
import { Button } from "@/shared/components/ui/button";
import { FieldGroup } from "@/shared/components/ui/field";
import { useTransactionForm } from "../hooks/use-transaction-form.ts";
import type { TransactionFormOptions } from "../types.ts";
import { TransactionTypeField } from "./TransactionTypeField.tsx";
import { TransactionReceiptField } from "../../receipts/components/TransactionReceiptField.tsx";
import { VoiceEntryButton } from "../../voice-entry/components/VoiceEntryButton.tsx";

type TransactionFormProps = TransactionFormOptions & {
  onCancel?: () => void;
};

export function TransactionForm({ onCancel, ...options }: TransactionFormProps) {
  const { currency } = useCurrentUser();
  const {
    form,
    formError,
    isEditing,
    selectedType,
    categoryOptions,
    changeType,
    handleSubmit,
    receiptId,
    receiptUploading,
    setReceiptUploading,
    selectReceipt,
    applyReceiptDraft,
    applyVoiceEntry,
    applyVoiceDraft,
    voiceBusy,
    setVoiceBusy,
  } = useTransactionForm(options);
  const { isSubmitting } = form.formState;
  const submitLabel = isEditing ? "Save changes" : "Add transaction";
  const pendingLabel = isEditing ? "Saving…" : "Adding…";

  return (
    <FieldIdScope>
      <form noValidate onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-4">
        {!isEditing && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-5">
            <h2 className="font-heading text-2xl font-medium">Add transaction</h2>
            <VoiceEntryButton
              disabled={isSubmitting || receiptUploading}
              onTranscript={applyVoiceEntry}
              onEntry={applyVoiceDraft}
              onBusyChange={setVoiceBusy}
            />
          </div>
        )}
        <FormAlert message={formError} />

        <FieldGroup className="gap-4 [&_[data-slot=select-trigger]]:h-11 [&_[data-slot=select-trigger]]:bg-background [&_input]:h-11 [&_input]:bg-background [&_textarea]:bg-background">
          <TransactionTypeField value={selectedType} onChange={changeType} />
          <div className="grid min-w-0 gap-3 @min-[18rem]/field-group:grid-cols-[minmax(0,1fr)_minmax(9.5rem,1.1fr)]">
            <TextField
              control={form.control}
              name="amount"
              label={currency ? "Amount (" + currency + ")" : "Amount"}
              inputMode="decimal"
              placeholder={currency === "JPY" ? "0" : localAmount("0.00")}
            />
            <TextField control={form.control} name="date" label="Date" type="date" />
          </div>

          <SelectField
            control={form.control}
            name="categoryId"
            label="Category"
            placeholder="Choose a category"
            options={categoryOptions}
          />

          <TextareaField
            control={form.control}
            name="note"
            label="Note"
            maxLength={NOTE_MAX_LENGTH}
            optional
          />

          <TransactionReceiptField
            receiptId={receiptId}
            transactionId={options.transaction?.id}
            locked={Boolean(options.transaction?.receipt)}
            disabled={isSubmitting || voiceBusy}
            onSelect={selectReceipt}
            onApply={applyReceiptDraft}
            onUploadingChange={setReceiptUploading}
          />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              className={isEditing ? "sm:min-w-36" : "h-11 w-full font-bold"}
              disabled={isSubmitting || receiptUploading || voiceBusy}
            >
              {!isEditing && <Plus aria-hidden />}
              {isSubmitting ? pendingLabel : submitLabel}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </FieldIdScope>
  );
}
