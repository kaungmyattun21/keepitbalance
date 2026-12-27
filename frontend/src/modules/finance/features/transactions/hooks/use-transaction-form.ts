import { useCurrentUser } from "@/modules/auth";
import { draftWarning, editableAmount, fitsCurrency } from "@keepitbalance/shared/currency";
import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createTransactionSchema,
  type CreateTransactionInput,
  type CreateTransactionValues,
  type Transaction,
  type TransactionType,
} from "@keepitbalance/shared/finance";
import { useQueryClient } from "@tanstack/react-query";
import { createElement, useRef, useState } from "react";
import { useForm, useFormState, useWatch } from "react-hook-form";
import type { ReceiptDraft } from "@keepitbalance/shared/receipts";
import { parseQuickEntry, type QuickEntry } from "@keepitbalance/shared/quick-entry";
import { toast } from "sonner";
import { ApiError } from "@/shared/lib/api";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";

import { useCategoryGroups } from "../../../shared/hooks/use-category-groups.ts";
import { financeKeys } from "../../../shared/query-keys.ts";
import type { TransactionFormField, TransactionFormOptions } from "../types.ts";
import { useCategorySuggestion } from "./use-category-suggestion.ts";
import { useCreateTransaction } from "./use-create-transaction.ts";
import { useUpdateTransaction } from "./use-update-transaction.ts";

const isTransactionFormField = (path: string): path is TransactionFormField =>
  path in createTransactionSchema.shape;

function emptyFormValues(today: string): CreateTransactionInput {
  return { type: "expense", amount: "", date: today, categoryId: "", note: "" };
}

function formValuesOf(transaction: Transaction, currency?: string | null): CreateTransactionInput {
  return {
    type: transaction.type,
    amount: editableAmount(transaction.amount, currency),
    date: transaction.date,
    categoryId: transaction.category.id,
    note: transaction.note ?? "",
    receiptId: transaction.receipt?.id,
  };
}

function describeTransaction(
  transaction: Transaction,
  action: string,
  formatMoney: (amount: string) => string,
) {
  const typeLabel = transaction.type === "income" ? "Income" : "Expense";
  return createElement(
    "span",
    null,
    `${typeLabel} of `,
    createElement("span", { className: "font-heading" }, formatMoney(transaction.amount)),
    ` ${action}.`,
  );
}

export function useTransactionForm({ categories, today, transaction, onSaved }: TransactionFormOptions) {
  const { currency } = useCurrentUser();
  const formatMoney = useMoneyFormatter();
  const queryClient = useQueryClient();
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const [formError, setFormError] = useState<string | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const voiceRevision = useRef(0);
  const [hasSuggestedAmount, setHasSuggestedAmount] = useState(false);
  const isEditing = transaction !== undefined;

  const form = useForm<CreateTransactionInput, unknown, CreateTransactionValues>({
    resolver: zodResolver(createTransactionSchema),
    defaultValues: transaction ? formValuesOf(transaction, currency) : emptyFormValues(today),
  });

  // Subscribes to dirty state so getFieldState can tell user edits from spoken ones.
  useFormState({ control: form.control, name: ["type", "amount", "date", "categoryId", "note"] });
  const suggestCategory = useCategorySuggestion();
  const groups = useCategoryGroups();
  const selectedType = useWatch({ control: form.control, name: "type" });
  const receiptId = useWatch({ control: form.control, name: "receiptId" });
  const categoryOptions = categories
    .filter((category) => category.type === selectedType)
    .map((category) => ({
      value: category.id,
      label: category.name,
      icon: createElement(CategoryIcon, {
        icon: category.icon,
        name: category.name,
        categoryId: category.id,
        className: "size-7",
      }),
      group: groups.find((group) => group.id === category.groupId)?.name,
    }));

  function changeType(nextType: TransactionType, { byUser = true } = {}) {
    form.setValue("type", nextType, { shouldDirty: byUser });
    form.setValue("categoryId", "");
  }

  function applySuggestedAmount(amount: string, source?: string | null) {
    const warning = draftWarning(amount, source, currency);
    if (warning) {
      toast.warning(warning);
      if (!hasSuggestedAmount || form.getFieldState("amount").isDirty) return;
    }
    // Use the suggestion as the baseline so subsequent edits are distinguishable from it.
    setHasSuggestedAmount(!warning);
    form.resetField("amount", { defaultValue: warning ? "" : editableAmount(amount, currency) });
    if (warning) void form.trigger("amount");
  }

  // Spoken details fill only fields the user has not changed, so speaking again can
  // correct an earlier attempt without overwriting anything typed by hand.
  function applyVoiceDraft(entry: QuickEntry, suggestedCategory?: string | null): QuickEntry {
    const revision = ++voiceRevision.current;
    const userEdited = (name: TransactionFormField) => Boolean(form.getFieldState(name).isDirty);
    const fill = (name: "date" | "note", value: string | undefined) => {
      if (value && !userEdited(name)) form.setValue(name, value, { shouldValidate: name !== "note" });
    };
    const canChooseCategory = () => !userEdited("categoryId");
    const canChangeType = () => !userEdited("type") && canChooseCategory();

    if (entry.type && entry.type !== form.getValues("type") && canChangeType())
      changeType(entry.type, { byUser: false });
    if (entry.amount && !userEdited("amount")) applySuggestedAmount(entry.amount, entry.detectedCurrency);
    fill("date", entry.date);
    fill("note", entry.note);

    const note = entry.note;
    if ((note || suggestedCategory) && canChooseCategory()) {
      const expectedNote = form.getValues("note");
      const chooseCategory = (categoryId: string) => {
        const category = categories.find((option) => option.id === categoryId);
        if (
          !category ||
          revision !== voiceRevision.current ||
          !canChooseCategory() ||
          form.getValues("note") !== expectedNote
        )
          return false;
        if (category.type !== form.getValues("type")) {
          if (!canChangeType() || entry.type) return false;
          changeType(category.type, { byUser: false });
        }
        form.setValue("categoryId", category.id, { shouldValidate: true });
        return true;
      };
      const named = categories.find(
        (category) =>
          category.name.toLowerCase() === note?.toLowerCase() &&
          category.type === (entry.type ?? form.getValues("type")),
      );
      const aiCategory = categories.find(
        (category) =>
          category.name.toLowerCase() === suggestedCategory?.toLowerCase() &&
          category.type === (entry.type ?? form.getValues("type")),
      );
      if (named) chooseCategory(named.id);
      else if (note)
        void suggestCategory(note).then((suggestion) => {
          if (suggestion && chooseCategory(suggestion.categoryId)) return;
          if (aiCategory) chooseCategory(aiCategory.id);
        });
      else if (aiCategory) chooseCategory(aiCategory.id);
    }
    return entry;
  }

  function applyVoiceEntry(text: string): QuickEntry {
    return applyVoiceDraft(parseQuickEntry(text, today, Intl.NumberFormat().resolvedOptions().locale));
  }

  async function submitTransaction(values: CreateTransactionValues) {
    if (!fitsCurrency(values.amount, currency)) {
      form.setError("amount", { message: "Enter a whole amount for JPY." });
      return;
    }
    if (receiptUploading || voiceBusy) return;
    setFormError(null);
    try {
      if (transaction) {
        const saved = await updateTransaction.mutateAsync({ id: transaction.id, values });
        toast.success(describeTransaction(saved, "updated", formatMoney));
        onSaved?.();
        return;
      }
      const saved = await createTransaction.mutateAsync(values);
      toast.success(describeTransaction(saved, `added to ${saved.category.name}`, formatMoney));
      setHasSuggestedAmount(false);
      form.reset({ ...values, amount: "", note: "", receiptId: undefined });
      onSaved?.();
    } catch (error) {
      showServerError(error);
    }
  }

  function showServerError(error: unknown) {
    if (!(error instanceof ApiError)) {
      setFormError("Something went wrong. Please try again.");
      return;
    }

    if (error.code === "NOT_FOUND") {
      void queryClient.invalidateQueries({ queryKey: financeKeys.all });
      if (isEditing) {
        setFormError(
          "This transaction or its category was deleted. Close this dialog to see the latest list.",
        );
      } else {
        form.setError("categoryId", { message: "This category no longer exists. Choose another one." });
      }
      return;
    }

    if (error.code === "CATEGORY_TYPE_MISMATCH") {
      form.setError("categoryId", { message: `Choose an ${selectedType} category.` });
      return;
    }

    const fieldIssues = error.validationIssues.filter(
      (issue) => issue.location === "body" && isTransactionFormField(issue.path),
    );
    if (fieldIssues.length === 0) {
      setFormError(error.message);
      return;
    }
    for (const issue of fieldIssues) {
      form.setError(issue.path as TransactionFormField, { message: issue.message });
    }
  }

  return {
    form,
    formError,
    isEditing,
    selectedType,
    categoryOptions,
    changeType: (nextType: TransactionType) => changeType(nextType),
    receiptId,
    receiptUploading,
    setReceiptUploading,
    voiceBusy,
    setVoiceBusy,
    selectReceipt: (id: string | undefined) => form.setValue("receiptId", id, { shouldDirty: true }),
    applyReceiptDraft: (draft: ReceiptDraft) => {
      if (draft.total) applySuggestedAmount(draft.total, draft.detectedCurrency);
      if (draft.date) form.setValue("date", draft.date, { shouldDirty: true, shouldValidate: true });
      if (draft.merchant) form.setValue("note", draft.merchant, { shouldDirty: true });
    },
    applyVoiceEntry,
    applyVoiceDraft,
    handleSubmit: form.handleSubmit(submitTransaction),
  };
}
