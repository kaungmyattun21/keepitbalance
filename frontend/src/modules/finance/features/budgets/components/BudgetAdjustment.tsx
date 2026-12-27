import { editableAmount, fitsCurrency, parseAmountInput } from "@keepitbalance/shared/currency";
import { positiveMoneySchema } from "@keepitbalance/shared/finance";
import { Minus, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useCurrentUser } from "@/modules/auth";
import { useMoneyFormatter } from "../../../shared/hooks/use-money";
import { fromCents, type BudgetAdjustment } from "../hooks/use-budget-adjustment";

type AdjustmentProps = {
  targetId: string;
  name: string;
  budgetAdjustment: BudgetAdjustment;
};

export function BudgetAdjustmentControls({ targetId, name, budgetAdjustment }: AdjustmentProps) {
  const formatMoney = useMoneyFormatter();
  const { currency } = useCurrentUser();
  const [isAmountEditing, setIsAmountEditing] = useState(false);
  const [amountText, setAmountText] = useState("");
  const [amountError, setAmountError] = useState("");
  const { activeTargetId, isSaving, categorySliderMaxCents, currencyStepCents, setAdjustment } =
    budgetAdjustment;
  const isActive = activeTargetId === targetId;
  const isMonthlySlider = targetId === "total";
  const sliderMaxCents = isMonthlySlider ? budgetAdjustment.monthlySliderMaxCents : categorySliderMaxCents;
  const categoryLimitExceedsBalance =
    !isMonthlySlider && budgetAdjustment.categoryLimitCents(targetId) > sliderMaxCents;
  const sliderValueCents = isMonthlySlider
    ? budgetAdjustment.monthlySliderCents
    : Math.min(sliderMaxCents, budgetAdjustment.categoryLimitCents(targetId));
  const buttonStepCents = budgetAdjustment.buttonStepCents(sliderMaxCents);
  const sliderMinCents = isMonthlySlider || sliderValueCents === 0 ? 0 : currencyStepCents;
  const sliderFillPercent = sliderMaxCents > 0 ? (sliderValueCents / sliderMaxCents) * 100 : 0;
  const adjustmentDescription = budgetAdjustment.hasSavedLimits
    ? "Split proportionally across existing limits for this month."
    : "Split evenly across expense categories for this month.";
  const adjust = (valueCents: number) =>
    setAdjustment({
      targetId,
      limitCents: Math.min(sliderMaxCents, Math.max(isMonthlySlider ? 0 : currencyStepCents, valueCents)),
    });

  function changeExactAmount(input: string) {
    setAmountText(input);
    const normalizedAmount = parseAmountInput(input);
    const amountCents = Math.round(Number(normalizedAmount) * 100);
    const isZeroMonthlyLimit = isMonthlySlider && normalizedAmount === "0";
    const isWithinRange = Number.isFinite(amountCents) && amountCents <= sliderMaxCents;
    const isValidAmount =
      normalizedAmount !== "" &&
      (isZeroMonthlyLimit || positiveMoneySchema.safeParse(normalizedAmount).success) &&
      fitsCurrency(normalizedAmount, currency);
    if (!isWithinRange || !isValidAmount || (!isZeroMonthlyLimit && amountCents < currencyStepCents)) {
      setAmountError(
        `Enter an amount from ${formatMoney(fromCents(sliderMinCents))} to ${formatMoney(fromCents(sliderMaxCents))}.`,
      );
      return;
    }
    setAmountError("");
    setAdjustment({ targetId, limitCents: amountCents });
  }

  return (
    <div className="space-y-2 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
        <span className="font-semibold">{isMonthlySlider ? "Adjust monthly budget" : "Adjust budget"}</span>
        {isAmountEditing ? (
          <Input
            autoFocus
            aria-label={`${name} budget amount`}
            aria-invalid={Boolean(amountError)}
            className="h-8 w-36 text-right tabular-nums"
            inputMode="decimal"
            value={amountText}
            disabled={isSaving}
            onChange={(event) => changeExactAmount(event.currentTarget.value)}
            onBlur={() => {
              if (!amountError) setIsAmountEditing(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !amountError) setIsAmountEditing(false);
              if (event.key === "Escape") {
                setAmountError("");
                setIsAmountEditing(false);
              }
            }}
          />
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2 font-normal text-muted-foreground tabular-nums"
            aria-label={`Set ${name} budget amount`}
            disabled={isSaving || sliderMaxCents === 0}
            onClick={() => {
              setAmountText(editableAmount(fromCents(sliderValueCents), currency));
              setAmountError("");
              setIsAmountEditing(true);
            }}
          >
            {formatMoney(fromCents(sliderValueCents))} / mo <Pencil aria-hidden className="size-3" />
          </Button>
        )}
      </div>
      <div className="flex items-center gap-3">
        {isMonthlySlider && (
          <Button
            variant="secondary"
            size="icon"
            aria-label={`Decrease ${name} budget`}
            disabled={isSaving || sliderValueCents <= currencyStepCents}
            onClick={() => adjust(sliderValueCents - buttonStepCents)}
          >
            <Minus />
          </Button>
        )}
        <input
          type="range"
          aria-label={`${name} budget slider`}
          aria-valuetext={formatMoney(fromCents(sliderValueCents))}
          className="budget-limit-slider h-10 min-w-0 flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          style={{
            background: `linear-gradient(to right, var(--color-emerald) ${sliderFillPercent}%, var(--color-muted) ${sliderFillPercent}%) center / 100% 0.375rem no-repeat`,
          }}
          min={sliderMinCents / 100}
          max={sliderMaxCents / 100}
          step={currencyStepCents / 100}
          value={sliderValueCents / 100}
          disabled={isSaving || sliderMaxCents === 0}
          onChange={(event) => {
            const valueCents = Math.round(event.currentTarget.valueAsNumber * 100);
            adjust(valueCents);
            setAmountText(editableAmount(fromCents(valueCents), currency));
            setAmountError("");
          }}
        />
        {isMonthlySlider && (
          <Button
            variant="secondary"
            size="icon"
            aria-label={`Increase ${name} budget`}
            disabled={isSaving || sliderValueCents >= sliderMaxCents}
            onClick={() => adjust(sliderValueCents + buttonStepCents)}
          >
            <Plus />
          </Button>
        )}
      </div>
      {!isMonthlySlider && (
        <p className="text-xs text-muted-foreground">
          {sliderMaxCents === 0 ? (
            "No balance available to allocate."
          ) : (
            <>
              {categoryLimitExceedsBalance ? "Saved limit exceeds the remaining balance. " : ""}
              Maximum this month: {formatMoney(fromCents(sliderMaxCents))}
            </>
          )}
        </p>
      )}
      {amountError && (
        <p role="alert" className="text-sm text-expense">
          {amountError}
        </p>
      )}
      {isActive && (
        <>
          {budgetAdjustment.error && (
            <p role="alert" className="text-sm text-expense">
              {budgetAdjustment.error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <p className="mr-auto text-xs text-muted-foreground">
              {isMonthlySlider ? adjustmentDescription : "This month only"}
            </p>
            <Button variant="ghost" size="sm" disabled={isSaving} onClick={() => setAdjustment(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={
                isSaving ||
                Boolean(amountError) ||
                !budgetAdjustment.hasChanges ||
                !budgetAdjustment.limitsAreValid
              }
              onClick={budgetAdjustment.saveAdjustments}
            >
              {isSaving ? "Saving…" : "Save"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
