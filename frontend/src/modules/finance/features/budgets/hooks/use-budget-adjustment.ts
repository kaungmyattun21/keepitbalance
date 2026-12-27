import { fractionDigits } from "@keepitbalance/shared/currency";
import { positiveMoneySchema } from "@keepitbalance/shared/finance";
import { useState } from "react";
import { useCurrentUser } from "@/modules/auth";
import { ApiError } from "@/shared/lib/api";
import type { CategoryBudget } from "../types";
import { useReplaceBudgets } from "./use-replace-budgets";

export const toCents = (decimalAmount: string) => Math.round(Number(decimalAmount) * 100);
export const fromCents = (amountCents: number) => (amountCents / 100).toFixed(2);

type BudgetLimitDraft = { targetId: string; limitCents: number };

function previewCategoryLimits(
  budgets: CategoryBudget[],
  limitDraft: BudgetLimitDraft | null,
  savedCategoryLimitsCents: number,
  currencyStepCents: number,
) {
  // Round cumulative shares so the final category receives the exact remaining amount.
  const splitEvenly = savedCategoryLimitsCents === 0;
  const totalWeight = splitEvenly ? budgets.length : savedCategoryLimitsCents;
  let allocatedLimitCents = 0;
  let cumulativeWeightCents = 0;
  return budgets.map((budget) => {
    const amountCents = toCents(budget.amount);
    if (limitDraft?.targetId !== "total" || limitDraft.limitCents === 0)
      return limitDraft?.targetId === budget.category.id ? limitDraft.limitCents : amountCents;
    cumulativeWeightCents += splitEvenly ? 1 : amountCents;
    const cumulativeShareCents =
      Math.round((cumulativeWeightCents / totalWeight) * (limitDraft.limitCents / currencyStepCents)) *
      currencyStepCents;
    const limitCents = cumulativeShareCents - allocatedLimitCents;
    allocatedLimitCents = cumulativeShareCents;
    return limitCents;
  });
}

export function useBudgetAdjustment(
  month: string,
  budgets: CategoryBudget[],
  remainingMonthlyIncomeCents: number,
) {
  const { currency } = useCurrentUser();
  const replaceBudgets = useReplaceBudgets();
  const [requestedDraft, setRequestedDraft] = useState<BudgetLimitDraft | null>(null);
  const savedCategoryLimitsCents = budgets.reduce((sum, budget) => sum + toCents(budget.amount), 0);
  const rolloverCents = budgets.reduce((sum, budget) => sum + toCents(budget.carried), 0);
  const currencyStepCents = fractionDigits(currency) === 0 ? 100 : 1;
  const monthlySliderMaxCents = Math.max(
    0,
    Math.floor(remainingMonthlyIncomeCents / currencyStepCents) * currencyStepCents,
  );
  const maxCategoryLimitCents = Math.floor(999_999_999_999 / currencyStepCents) * currencyStepCents;
  const categorySliderMaxCents = Math.min(monthlySliderMaxCents, maxCategoryLimitCents);

  // Opening a card should not lower an existing limit when the monthly balance has dropped.
  const isMonthlyAdjustment = requestedDraft?.targetId === "total";
  const adjustmentMaxCents = isMonthlyAdjustment ? monthlySliderMaxCents : categorySliderMaxCents;
  const isSavedLimit = budgets.some(
    (budget) =>
      budget.category.id === requestedDraft?.targetId && toCents(budget.amount) === requestedDraft.limitCents,
  );
  const limitDraft =
    requestedDraft && !isSavedLimit && adjustmentMaxCents > 0
      ? { ...requestedDraft, limitCents: Math.min(requestedDraft.limitCents, adjustmentMaxCents) }
      : null;
  const categoryLimitsCents = previewCategoryLimits(
    budgets,
    limitDraft,
    savedCategoryLimitsCents,
    currencyStepCents,
  );
  const allocatedLimitCents = categoryLimitsCents.reduce((sum, limitCents) => sum + limitCents, 0);
  const monthlySliderCents =
    limitDraft?.targetId === "total"
      ? limitDraft.limitCents
      : allocatedLimitCents > 0
        ? Math.min(allocatedLimitCents, monthlySliderMaxCents)
        : monthlySliderMaxCents;
  const limitsAreValid = categoryLimitsCents.every((limitCents, index) => {
    const categoryBudget = budgets[index]!;
    if (limitCents === 0 && toCents(categoryBudget.amount) === 0) return true;
    return (
      limitCents % currencyStepCents === 0 && positiveMoneySchema.safeParse(fromCents(limitCents)).success
    );
  });
  const hasChanges = budgets.some((budget, index) => categoryLimitsCents[index] !== toCents(budget.amount));
  const categoryLimitsById = new Map(
    budgets.map((budget, index) => [budget.category.id, categoryLimitsCents[index]!]),
  );
  async function saveAdjustments() {
    if (!hasChanges || !limitsAreValid || replaceBudgets.isPending) return;
    try {
      await replaceBudgets.mutateAsync({
        month,
        scope: "month",
        budgets: budgets.flatMap((budget, index) =>
          categoryLimitsCents[index] === 0
            ? []
            : [
                {
                  categoryId: budget.category.id,
                  amount: fromCents(categoryLimitsCents[index]!),
                  rollover: budget.rollover,
                },
              ],
        ),
      });
      setRequestedDraft(null);
    } catch {
      // Keep the draft available for retry. The mutation exposes the error below.
    }
  }

  return {
    activeTargetId: requestedDraft?.targetId,
    categoryLimitCents: (categoryId: string) => categoryLimitsById.get(categoryId)!,
    groupAvailableCents: (groupBudgets: CategoryBudget[]) =>
      groupBudgets.reduce(
        (sum, budget) => sum + categoryLimitsById.get(budget.category.id)! + toCents(budget.carried),
        0,
      ),
    hasSavedLimits: savedCategoryLimitsCents > 0,
    monthlySliderCents,
    monthlySliderMaxCents,
    rolloverCents,
    allocatedLimitCents,
    currencyStepCents,
    categorySliderMaxCents,
    buttonStepCents: (sliderMaxCents: number) =>
      Math.max(currencyStepCents, 10 ** Math.floor(Math.log10(sliderMaxCents / 10))),
    saveAdjustments,
    isSaving: replaceBudgets.isPending,
    hasChanges,
    limitsAreValid,
    error: !limitsAreValid
      ? "Choose a limit that keeps every category above zero and within 10 whole digits."
      : replaceBudgets.error instanceof ApiError
        ? replaceBudgets.error.message
        : replaceBudgets.error
          ? "Couldn’t save. Try again."
          : "",
    setAdjustment(nextDraft: BudgetLimitDraft | null) {
      if (replaceBudgets.isPending) return;
      replaceBudgets.reset();
      setRequestedDraft(nextDraft);
    },
  };
}

export type BudgetAdjustment = ReturnType<typeof useBudgetAdjustment>;
