import { DiamondMascot } from "@/shared/components/DiamondMascot";
import { cn } from "@/shared/lib/utils";
import { editableAmount, fitsCurrency, parseAmountInput } from "@keepitbalance/shared/currency";
import { positiveMoneySchema } from "@keepitbalance/shared/finance";
import { Minus, Pencil, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useCurrentUser } from "@/modules/auth";
import { useMoneyFormatter } from "../../../shared/hooks/use-money";
import { fromCents, toCents, type BudgetAdjustment } from "../hooks/use-budget-adjustment";

type AdjustmentProps = {
  targetId: string;
  name: string;
  budgetAdjustment: BudgetAdjustment;
  monthlyExpenses?: string;
};

export function BudgetAdjustmentControls({
  targetId,
  name,
  budgetAdjustment,
  monthlyExpenses,
}: AdjustmentProps) {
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
  const mobileSummary = monthlyExpenses !== undefined;
  const sliderValueCents = mobileSummary
    ? Math.min(budgetAdjustment.allocatedLimitCents, sliderMaxCents)
    : isMonthlySlider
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

  const amountControl = isAmountEditing ? (
    <Input
      autoFocus
      aria-label={`${name} budget amount`}
      aria-invalid={Boolean(amountError)}
      className="h-9 w-36 max-w-full text-right tabular-nums"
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
      className={
        mobileSummary
          ? "h-auto max-w-full justify-start gap-1 p-0 font-heading text-[clamp(1.5rem,8vw,2.25rem)] font-bold tracking-tight wrap-anywhere whitespace-normal"
          : "h-8 gap-1 px-2 font-normal text-muted-foreground tabular-nums"
      }
      aria-label={`Set ${name} budget amount`}
      disabled={isSaving || sliderMaxCents === 0}
      onClick={() => {
        setAmountText(editableAmount(fromCents(sliderValueCents), currency));
        setAmountError("");
        setIsAmountEditing(true);
      }}
    >
      {formatMoney(fromCents(mobileSummary ? budgetAdjustment.allocatedLimitCents : sliderValueCents))}
      {!mobileSummary && " / mo"} <Pencil aria-hidden className="size-3" />
    </Button>
  );
  return (
    <div className={cn("space-y-2", !mobileSummary && "sm:border-t sm:pt-4")}>
      {mobileSummary ? (
        <MobileBudgetSummary expenses={monthlyExpenses} budgetAdjustment={budgetAdjustment}>
          {amountControl}
        </MobileBudgetSummary>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
          <span className="font-semibold">{isMonthlySlider ? "Adjust monthly budget" : "Adjust budget"}</span>
          {amountControl}
        </div>
      )}
      <div className="flex items-center gap-3">
        {isMonthlySlider && !mobileSummary && (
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
        {isMonthlySlider && !mobileSummary && (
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
      {mobileSummary && (
        <BudgetPresets
          budgetAdjustment={budgetAdjustment}
          onSelect={(amount) => {
            setAmountError("");
            setIsAmountEditing(false);
            adjust(amount);
          }}
        />
      )}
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

function MobileBudgetSummary({
  expenses,
  budgetAdjustment,
  children,
}: {
  expenses: string;
  budgetAdjustment: BudgetAdjustment;
  children: ReactNode;
}) {
  const formatMoney = useMoneyFormatter();
  const { allocatedLimitCents, monthlySliderMaxCents } = budgetAdjustment;
  const remaining = allocatedLimitCents - toCents(expenses);
  const exceedsBalance = allocatedLimitCents > monthlySliderMaxCents;
  const over = remaining < 0;
  let status = "Balanced";
  if (allocatedLimitCents === 0) status = "Unallocated";
  if (exceedsBalance) status = "Above balance";
  if (over) status = "Over limit";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-1">
        <div className="min-w-0 space-y-1 wrap-anywhere">
          <p className="text-sm text-muted-foreground">Monthly Comfort Limit</p>
          {children}
          <p className="text-sm text-muted-foreground">
            {formatMoney(expenses)} spent · {formatMoney(fromCents(Math.abs(remaining)))}{" "}
            {over ? "over" : "remaining"}
          </p>
        </div>
        <DiamondMascot
          state={over || exceedsBalance ? "near-limit" : "under-budget"}
          className="size-16 shrink-0 min-[24rem]:size-20"
        />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-1 text-xs min-[26rem]:text-sm">
        <span className="wrap-anywhere text-muted-foreground">
          Allocated across categories: {formatMoney(fromCents(allocatedLimitCents))}
        </span>
        <span className={cn("font-semibold", over || exceedsBalance ? "text-expense" : "text-emerald")}>
          {status}
        </span>
      </div>
      {exceedsBalance && (
        <p className="text-xs text-muted-foreground">
          Available to allocate: {formatMoney(fromCents(monthlySliderMaxCents))}
        </p>
      )}
    </div>
  );
}

function BudgetPresets({
  budgetAdjustment,
  onSelect,
}: {
  budgetAdjustment: BudgetAdjustment;
  onSelect: (amount: number) => void;
}) {
  const formatMoney = useMoneyFormatter();
  const { monthlySliderMaxCents, currencyStepCents, allocatedLimitCents, isSaving } = budgetAdjustment;
  if (!monthlySliderMaxCents)
    return <p className="text-sm text-muted-foreground">No balance available to allocate.</p>;
  const steps = monthlySliderMaxCents / currencyStepCents;
  if (steps < 4) return null;
  const presets = [
    { label: "Lean", amount: Math.round(steps * 0.5) * currencyStepCents },
    { label: "Base", amount: Math.round(steps * 0.7) * currencyStepCents },
    { label: "Plus", amount: monthlySliderMaxCents },
  ];

  return (
    <div
      role="group"
      aria-label="Monthly budget presets"
      className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1"
    >
      {presets.map(({ label, amount }) => (
        <button
          key={label}
          type="button"
          aria-pressed={allocatedLimitCents === amount}
          className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-x-1 rounded-xl px-1 py-2 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-pressed:bg-card aria-pressed:text-emerald aria-pressed:shadow-sm min-[26rem]:flex-row min-[26rem]:flex-wrap min-[26rem]:text-sm"
          disabled={isSaving}
          onClick={() => onSelect(amount)}
        >
          <span className="min-w-0 wrap-anywhere">{formatMoney(fromCents(amount))}</span> {label}
        </button>
      ))}
    </div>
  );
}
