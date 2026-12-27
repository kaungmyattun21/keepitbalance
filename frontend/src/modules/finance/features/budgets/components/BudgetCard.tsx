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

type BudgetCardProps = { budget: CategoryBudget; month: string; budgetAdjustment: BudgetAdjustment };

export function BudgetCard({ budget, month, budgetAdjustment }: BudgetCardProps) {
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

  return (
    <li className={cn("min-w-0 rounded-2xl border bg-card", isExpanded && "border-emerald/60")}>
      <div className="relative flex cursor-pointer flex-col gap-4 rounded-2xl p-4 hover:bg-muted/20 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <CategoryIcon
            icon={category.icon}
            name={category.name}
            categoryId={categoryId}
            className="size-10"
          />
          <div className="min-w-0 flex-1 basis-24">
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={isExpanded ? `adjust-${categoryId}` : undefined}
              className="cursor-pointer text-left text-row wrap-anywhere after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
              disabled={budgetAdjustment.isSaving}
              onClick={() =>
                budgetAdjustment.setAdjustment(
                  isExpanded ? null : { targetId: categoryId, limitCents: savedLimitCents },
                )
              }
            >
              {category.name}
            </button>
            <p
              className={cn(
                "text-sm font-medium wrap-anywhere",
                isOverBudget ? "text-expense" : "text-emerald",
              )}
            >
              {hasLimit ? (
                <>
                  {isOverBudget && "Over by "}
                  <Money amount={fromCents(Math.abs(remainingBudgetCents))} />
                  {!isOverBudget && " remaining"}
                </>
              ) : (
                <span className="text-muted-foreground">No limit</span>
              )}
            </p>
          </div>
          <div className="relative ml-auto flex cursor-auto items-center gap-1.5">
            <Button
              variant="secondary"
              size="icon"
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
            <Button asChild size="icon-sm" variant="ghost" className="text-muted-foreground">
              <Link
                aria-label={`View ${category.name} transactions`}
                to={`/transactions?month=${month}&categoryId=${categoryId}`}
              >
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full",
                isOverBudget ? "bg-expense" : categoryChartColor(categoryId),
              )}
              style={{ width: `${Math.min(spentShare, 1) * 100}%` }}
            />
          </div>
          <p className="text-xs wrap-anywhere text-muted-foreground tabular-nums">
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
        <div id={`adjust-${categoryId}`} className="px-4 pb-4 sm:px-5">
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
