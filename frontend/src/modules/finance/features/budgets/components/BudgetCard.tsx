import { ArrowUpRight, Minus, Plus } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { categoryChartColor } from "../../../shared/category-chart-colors";
import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import { Money } from "../../../shared/components/Money";
import { toCents, fromCents, type BudgetAdjustment } from "../hooks/use-budget-adjustment";
import type { CategoryBudget } from "../types";
import { BudgetAdjustmentControls } from "./BudgetAdjustment";

type BudgetCardProps = {
  isMobile: boolean;
  budget: CategoryBudget;
  month: string;
  budgetAdjustment: BudgetAdjustment;
};

export function BudgetCard({ budget, month, budgetAdjustment, isMobile }: BudgetCardProps) {
  const { category } = budget;
  const categoryId = category.id;
  const isExpanded = budgetAdjustment.activeTargetId === categoryId;
  const savedLimitCents = toCents(budget.amount);
  const categoryLimitCents = budgetAdjustment.categoryLimitCents(categoryId);
  const hasLimit = categoryLimitCents > 0;
  const availableBudgetCents = categoryLimitCents + toCents(budget.carried);
  const categorySpentCents = toCents(budget.spent);
  const remainingBudgetCents = availableBudgetCents - categorySpentCents;
  const spentShare = availableBudgetCents > 0 ? categorySpentCents / availableBudgetCents : 0;
  const isOverBudget = hasLimit && remainingBudgetCents < 0;
  const { categorySliderMaxCents } = budgetAdjustment;
  const adjustmentStepCents = budgetAdjustment.buttonStepCents(categorySliderMaxCents);

  const balance = (
    <p
      className={cn(
        "text-xs font-medium wrap-anywhere max-sm:max-w-[27%] max-sm:text-right min-[25rem]:text-sm",
        isOverBudget ? "text-expense" : "text-muted-foreground sm:text-emerald",
      )}
    >
      {hasLimit ? (
        <>
          {isOverBudget && "Over by "}
          <Money amount={fromCents(Math.abs(remainingBudgetCents))} />
          {!isOverBudget && (isMobile ? " left" : " remaining")}
        </>
      ) : (
        <span className="text-muted-foreground">No limit</span>
      )}
    </p>
  );

  return (
    <li className={cn("min-w-0 bg-card sm:rounded-lg sm:border", isExpanded && "border-emerald/60")}>
      <div className="relative flex cursor-pointer flex-col gap-3 px-3 py-4 hover:bg-muted/20 min-[23rem]:px-4 min-[25rem]:px-5 sm:gap-4 sm:rounded-lg sm:p-5">
        <div className="flex items-center gap-1 min-[24rem]:gap-2 sm:flex-wrap sm:gap-3">
          <CategoryIcon
            icon={category.icon}
            name={category.name}
            categoryId={categoryId}
            className="size-9 min-[24rem]:size-10"
          />
          <div className="min-w-0 flex-1 sm:basis-24">
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={isExpanded ? `adjust-${categoryId}` : undefined}
              className="cursor-pointer text-left text-row wrap-anywhere after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring sm:after:rounded-lg"
              disabled={budgetAdjustment.isSaving}
              onClick={() =>
                budgetAdjustment.setAdjustment(
                  isExpanded ? null : { targetId: categoryId, limitCents: savedLimitCents },
                )
              }
            >
              {category.name}
            </button>
            {isMobile && (
              <p className="text-xs wrap-anywhere text-muted-foreground min-[25rem]:text-sm">
                <Money amount={budget.spent} />
                {hasLimit ? (
                  <>
                    {" "}
                    of <Money amount={fromCents(availableBudgetCents)} />
                  </>
                ) : (
                  " spent"
                )}
              </p>
            )}
            {!isMobile && balance}
          </div>
          {isMobile && balance}
          <div className="relative ml-auto flex cursor-auto items-center gap-1 min-[25rem]:gap-1.5">
            <Button
              variant="secondary"
              size="icon"
              className="max-sm:size-10 max-sm:rounded-xl max-sm:bg-muted"
              aria-label={`Decrease ${category.name} budget`}
              disabled={
                budgetAdjustment.isSaving ||
                categorySliderMaxCents === 0 ||
                categoryLimitCents <= budgetAdjustment.currencyStepCents
              }
              onClick={() =>
                budgetAdjustment.setAdjustment({
                  targetId: categoryId,
                  limitCents: Math.min(
                    categorySliderMaxCents,
                    Math.max(budgetAdjustment.currencyStepCents, categoryLimitCents - adjustmentStepCents),
                  ),
                })
              }
            >
              <Minus />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className="max-sm:size-10 max-sm:rounded-xl max-sm:bg-muted"
              aria-label={`Increase ${category.name} budget`}
              disabled={budgetAdjustment.isSaving || categoryLimitCents >= categorySliderMaxCents}
              onClick={() =>
                budgetAdjustment.setAdjustment({
                  targetId: categoryId,
                  limitCents: Math.min(categorySliderMaxCents, categoryLimitCents + adjustmentStepCents),
                })
              }
            >
              <Plus />
            </Button>
            {!isMobile && (
              <Button asChild size="icon-sm" variant="ghost" className="text-muted-foreground">
                <Link
                  aria-label={`View ${category.name} transactions`}
                  to={`/transactions?month=${month}&categoryId=${categoryId}`}
                >
                  <ArrowUpRight />
                </Link>
              </Button>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted sm:h-1.5">
            <div
              className={cn(
                "h-full rounded-full",
                isOverBudget ? "bg-expense" : categoryChartColor(categoryId),
              )}
              style={{ width: `${Math.min(spentShare, 1) * 100}%` }}
            />
          </div>
          <p className="hidden text-xs wrap-anywhere text-muted-foreground tabular-nums sm:block">
            <Money amount={budget.spent} /> spent
            {hasLimit && (
              <>
                {" · Cap "}
                <Money amount={fromCents(categoryLimitCents)} />
                {budget.rollover && (
                  <>
                    {" "}
                    + <Money amount={budget.carried} /> carried
                  </>
                )}{" "}
                · {Math.round(spentShare * 100)}% used
              </>
            )}
          </p>
        </div>
      </div>
      {isExpanded && (
        <div id={`adjust-${categoryId}`} className="px-3 pb-3 min-[23rem]:px-4 min-[25rem]:px-5 sm:pb-4">
          {isMobile && (
            <Link
              className="inline-flex min-h-10 items-center gap-1 text-sm text-emerald"
              to={`/transactions?month=${month}&categoryId=${categoryId}`}
            >
              View {category.name} transactions <ArrowUpRight aria-hidden className="size-4" />
            </Link>
          )}
          <BudgetAdjustmentControls
            targetId={categoryId}
            name={category.name}
            budgetAdjustment={budgetAdjustment}
          />
        </div>
      )}
    </li>
  );
}
