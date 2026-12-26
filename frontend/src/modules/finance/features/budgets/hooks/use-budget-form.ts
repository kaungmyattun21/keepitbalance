import { useCurrentUser } from "@/modules/auth";
import { editableAmount, fitsCurrency } from "@keepitbalance/shared/currency";
import { zodResolver } from "@hookform/resolvers/zod";
import { positiveMoneySchema, replaceBudgetsSchema } from "@keepitbalance/shared/finance";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError } from "@/shared/lib/api";
import { sumMoney } from "@/shared/lib/money";
import { financeKeys } from "../../../shared/query-keys.ts";
import type { BudgetFormOptions, BudgetFormRow, BudgetFormValues } from "../types.ts";
import { useReplaceBudgets } from "./use-replace-budgets.ts";

const budgetFormSchema = z
  .object({
    scope: z.enum(["month", "future"]),
    rows: z.array(
      z.object({
        categoryId: z.string(),
        categoryName: z.string(),
        selected: z.boolean(),
        promote: z.boolean(),
        rollover: z.boolean(),
        amount: z.string(),
      }),
    ),
  })
  .superRefine((values, context) => {
    values.rows.forEach((row, index) => {
      if (!row.selected) return;
      const amount = positiveMoneySchema.safeParse(row.amount);
      if (!amount.success) {
        context.addIssue({
          code: "custom",
          path: ["rows", index, "amount"],
          message: amount.error.issues[0]?.message ?? "Enter an amount.",
        });
      }
    });
  });

const BUDGET_AMOUNT_PATH = /^budgets\.(\d+)\.amount$/;

export function useBudgetForm({ expenseGroups, budgets, month, onSaved }: BudgetFormOptions) {
  const { currency } = useCurrentUser();
  const queryClient = useQueryClient();
  const replaceBudgets = useReplaceBudgets();
  const [formError, setFormError] = useState<string | null>(null);
  const limits = new Map(budgets.map((budget) => [budget.category.id, budget]));

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      scope: "future",
      rows: expenseGroups
        .flatMap((group) => group.categories)
        .map((category) => ({
          categoryId: category.id,
          categoryName: category.name,
          selected: limits.has(category.id),
          promote: false,
          rollover: limits.get(category.id)?.rollover ?? false,
          amount: editableAmount(limits.get(category.id)?.amount ?? "", currency),
        })),
    },
  });
  const { fields, replace } = useFieldArray({ control: form.control, name: "rows" });
  const scope = useWatch({ control: form.control, name: "scope" });
  const rows = useWatch({ control: form.control, name: "rows" });
  const selectedRows = rows.filter((row) => row.selected);
  const monthlyTotal = sumMoney(selectedRows.map((row) => row.amount));

  function selectRow(index: number, selected: boolean) {
    form.setValue(`rows.${index}.selected`, selected);
    if (!selected) form.clearErrors(`rows.${index}.amount`);
  }

  function changeAmount(index: number, amount: string) {
    const selected = amount.trim() !== "";
    // Update selection before validation so clearing a saved amount removes the row.
    form.setValue(`rows.${index}.selected`, selected, { shouldDirty: true });
    form.setValue(`rows.${index}.amount`, amount, {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    });
    if (!selected) form.clearErrors(`rows.${index}.amount`);
  }

  function clearAmounts() {
    replace(form.getValues("rows").map((row) => ({ ...row, selected: false, amount: "" })));
    form.clearErrors();
    setFormError(null);
  }

  async function saveBudgets(values: BudgetFormValues) {
    setFormError(null);
    const chosenRows = values.rows.filter((row) => row.selected);
    const invalid = values.rows.findIndex((row) => row.selected && !fitsCurrency(row.amount, currency));
    if (invalid >= 0) {
      form.setError(`rows.${invalid}.amount`, { message: "Enter a whole amount for JPY." });
      return;
    }
    const request = replaceBudgetsSchema.safeParse({
      month,
      scope: values.scope,
      budgets: chosenRows.map((row) => ({
        categoryId: row.categoryId,
        amount: row.amount,
        ...(values.scope === "future" && row.promote ? { promote: true } : {}),
        rollover: row.rollover,
      })),
    });
    if (!request.success) {
      setFormError(request.error.issues[0]?.message ?? "Check your budgets and try again.");
      return;
    }
    try {
      await replaceBudgets.mutateAsync(request.data);
      toast.success(chosenRows.length === 0 ? "Budgets removed." : "Budgets saved.");
      onSaved();
    } catch (error) {
      showServerError(error, values.rows, chosenRows);
    }
  }

  function showServerError(error: unknown, allRows: BudgetFormRow[], chosenRows: BudgetFormRow[]) {
    if (!(error instanceof ApiError)) {
      setFormError("Something went wrong. Please try again.");
      return;
    }
    if (error.code === "NOT_FOUND" || error.code === "CATEGORY_TYPE_MISMATCH") {
      void queryClient.invalidateQueries({ queryKey: financeKeys.all });
      setFormError("Your categories changed while you were editing. Refresh the page and try again.");
      return;
    }

    let mappedAnyIssue = false;
    for (const issue of error.validationIssues) {
      const match = BUDGET_AMOUNT_PATH.exec(issue.path);
      const chosenRow = match ? chosenRows[Number(match[1])] : undefined;
      const rowIndex = chosenRow ? allRows.indexOf(chosenRow) : -1;
      if (rowIndex === -1) continue;
      form.setError(`rows.${rowIndex}.amount`, { message: issue.message });
      mappedAnyIssue = true;
    }
    if (!mappedAnyIssue) setFormError(error.message);
  }

  return {
    form,
    fields,
    scope,
    groups: expenseGroups.map((group) => ({
      ...group,
      indices: fields.flatMap((field, index) =>
        group.categories.some((category) => category.id === field.categoryId) ? [index] : [],
      ),
      total: sumMoney(
        rows
          .filter(
            (row) => row.selected && group.categories.some((category) => category.id === row.categoryId),
          )
          .map((row) => row.amount),
      ),
    })),
    rows,
    formError,
    monthlyTotal,
    selectedCount: selectedRows.length,
    selectRow,
    changeAmount,
    clearAmounts,
    handleSubmit: form.handleSubmit(saveBudgets),
  };
}
