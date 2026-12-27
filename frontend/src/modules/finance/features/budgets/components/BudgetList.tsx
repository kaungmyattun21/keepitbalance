import type { CategoryGroup, MonthlyBudgets } from "@keepitbalance/shared/finance";
import { Pencil, Tags } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation } from "react-router";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { Money } from "../../../shared/components/Money";
import { MonthSwitcher } from "../../../shared/components/MonthSwitcher";
import { toCents, fromCents, useBudgetAdjustment } from "../hooks/use-budget-adjustment";
import { BudgetAdjustmentControls } from "./BudgetAdjustment";
import { BudgetCard } from "./BudgetCard";
import { BudgetForm } from "./BudgetForm";
import type { CategoryBudget } from "../types";

type BudgetListProps = {
  monthlyBudgets: MonthlyBudgets;
  expenseGroups: CategoryGroup[];
  totalIncome: string;
  onMonthChange: (month: string) => void;
};

const mobile = globalThis.matchMedia?.("(width < 40rem)");

function subscribeToMobile(onChange: () => void) {
  mobile?.addEventListener("change", onChange);
  return () => mobile?.removeEventListener("change", onChange);
}

function buildBudgetCards(expenseGroups: CategoryGroup[], monthlyBudgets: MonthlyBudgets) {
  const savedBudgets = monthlyBudgets.groups.flatMap((group) => group.budgets);
  const savedByCategory = new Map(savedBudgets.map((budget) => [budget.category.id, budget]));
  const spendingWithoutLimit = new Map(monthlyBudgets.outside.map((row) => [row.categoryId, row.spent]));
  const cardGroups = expenseGroups
    .filter((group) => group.categories.length > 0)
    .map((group) => {
      const budgets = group.categories.map((category): CategoryBudget => {
        const savedBudget = savedByCategory.get(category.id);
        if (savedBudget) return savedBudget;
        return {
          category,
          amount: "0.00",
          spent: spendingWithoutLimit.get(category.id) ?? "0.00",
          carried: "0.00",
          rollover: false,
        };
      });
      const groupSpentCents = budgets.reduce((sum, budget) => sum + toCents(budget.spent), 0);
      return { group, budgets, groupSpentCents };
    });
  return { savedBudgets, cardGroups };
}

export function BudgetList({ monthlyBudgets, expenseGroups, totalIncome, onMonthChange }: BudgetListProps) {
  const isMobile = useSyncExternalStore(subscribeToMobile, () => mobile?.matches ?? false);
  const { month, totalExpense: monthlyExpenses } = monthlyBudgets;
  const { pathname, search } = useLocation();
  const remainingMonthlyIncomeCents = toCents(totalIncome) - toCents(monthlyExpenses);
  const { savedBudgets, cardGroups } = buildBudgetCards(expenseGroups, monthlyBudgets);
  const categoryBudgets = cardGroups.flatMap((group) => group.budgets);
  // A replacement request must also retain limits if the category list is still refreshing.
  const visibleCategoryIds = new Set(categoryBudgets.map((budget) => budget.category.id));
  const missingBudgets = savedBudgets.filter((budget) => !visibleCategoryIds.has(budget.category.id));
  const hasCategories = categoryBudgets.length > 0;
  const allBudgets = [...categoryBudgets, ...missingBudgets];
  const budgetAdjustment = useBudgetAdjustment(month, allBudgets, remainingMonthlyIncomeCents);
  const [isEditingLimits, setIsEditingLimits] = useState(false);
  const manageBudgetsButton = useRef<HTMLButtonElement>(null);

  function closeBudgetForm() {
    setIsEditingLimits(false);
    manageBudgetsButton.current?.focus();
  }

  const spendingWithLimitsCents = allBudgets.reduce((sum, budget) => {
    const hasLimit = budgetAdjustment.categoryLimitCents(budget.category.id) > 0;
    return hasLimit ? sum + toCents(budget.spent) : sum;
  }, 0);
  const showAllocations = budgetAdjustment.hasSavedLimits || budgetAdjustment.hasChanges;
  const remainingCategoryBudgetCents =
    budgetAdjustment.allocatedLimitCents + budgetAdjustment.rolloverCents - spendingWithLimitsCents;

  return (
    <section
      aria-label="Monthly budgets"
      className="min-w-0 space-y-4 motion-safe:animate-content-fade sm:space-y-6"
    >
      <div className="flex items-center justify-between gap-3 sm:rounded-lg sm:border sm:bg-card sm:px-5 sm:py-3">
        <MonthSwitcher month={month} onMonthChange={onMonthChange} className="sm:min-w-60" />
        <p className="hidden text-sm text-muted-foreground sm:block">
          {showAllocations ? (
            <>
              <Money amount={fromCents(budgetAdjustment.allocatedLimitCents)} /> allocated to categories
            </>
          ) : (
            <>
              <Money amount={monthlyExpenses} /> total expenses
            </>
          )}
        </p>
      </div>

      {isMobile && hasCategories && !isEditingLimits ? (
        <div className="rounded-lg border bg-card p-5 min-[25rem]:p-6">
          <BudgetAdjustmentControls
            targetId="total"
            name="Monthly"
            budgetAdjustment={budgetAdjustment}
            monthlyExpenses={monthlyExpenses}
          />
        </div>
      ) : (
        <div className="space-y-6 rounded-lg border bg-card p-5 sm:p-7">
          <dl className="grid grid-cols-2 gap-3 wrap-anywhere sm:grid-cols-3 sm:gap-5">
            <div className="col-span-2 min-w-0 max-sm:text-center sm:order-2 sm:col-span-1">
              <dt className="text-sm text-muted-foreground">Spent this month</dt>
              <dd className="mt-1 text-2xl font-medium sm:mt-2 sm:text-2xl lg:text-3xl">
                <Money amount={monthlyExpenses} />
              </dd>
            </div>
            <div className="min-w-0 sm:order-1">
              <dt className="text-sm text-muted-foreground">Monthly budget</dt>
              <dd className="mt-1 text-xl font-medium sm:mt-2 sm:text-2xl lg:text-3xl">
                <Money amount={totalIncome} />
              </dd>
              <dd className="text-xs text-muted-foreground">From income</dd>
            </div>
            <div className="min-w-0 sm:order-3">
              <dt className="text-sm text-muted-foreground">Budget balance</dt>
              <dd
                aria-live="polite"
                className={cn(
                  "mt-1 text-xl font-medium sm:mt-2 sm:text-2xl lg:text-3xl",
                  remainingMonthlyIncomeCents < 0 ? "text-expense" : "text-emerald",
                )}
              >
                <Money amount={fromCents(remainingMonthlyIncomeCents)} />
              </dd>
            </div>
          </dl>
          {hasCategories && !isEditingLimits && (
            <div className="space-y-3">
              <BudgetAdjustmentControls targetId="total" name="Monthly" budgetAdjustment={budgetAdjustment} />
              {showAllocations && (
                <p className="text-sm text-muted-foreground">
                  <Money amount={fromCents(spendingWithLimitsCents)} /> spent in budgeted categories
                  {budgetAdjustment.rolloverCents > 0 && (
                    <>
                      {" "}
                      · <Money amount={fromCents(budgetAdjustment.rolloverCents)} /> carried
                    </>
                  )}
                  {" · "}
                  <span
                    className={cn(
                      "font-medium",
                      remainingCategoryBudgetCents < 0 ? "text-expense" : "text-emerald",
                    )}
                  >
                    <Money amount={fromCents(Math.abs(remainingCategoryBudgetCents))} />{" "}
                    {remainingCategoryBudgetCents < 0 ? "over category limits" : "left in categories"}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="space-y-3 sm:space-y-6">
        <div className="flex items-center justify-between gap-1 px-1 sm:flex-wrap sm:gap-3 sm:px-0 sm:pt-2">
          <h1 className="text-sm font-semibold min-[25rem]:text-base sm:text-title">
            {isMobile ? "Category Envelopes" : "Category budgets"}
          </h1>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              variant={isMobile ? "ghost" : "secondary"}
              className="max-sm:h-10 max-sm:gap-1 max-sm:px-1.5 max-sm:text-sm"
              asChild
            >
              <Link to="/categories" state={{ returnTo: pathname + search }}>
                <Tags aria-hidden />
                <span className={hasCategories ? "max-sm:sr-only" : undefined}>Manage categories</span>
              </Link>
            </Button>
            {hasCategories && (
              <Button
                ref={manageBudgetsButton}
                className="max-sm:h-10 max-sm:gap-1 max-sm:px-1.5 max-sm:text-sm"
                variant={isMobile ? "ghost" : "outline"}
                disabled={budgetAdjustment.isSaving || missingBudgets.length > 0}
                aria-label="Manage budgets"
                aria-expanded={isEditingLimits}
                onClick={() => {
                  budgetAdjustment.setAdjustment(null);
                  setIsEditingLimits(!isEditingLimits);
                }}
              >
                <Pencil aria-hidden />
                Manage<span className="max-sm:sr-only"> budgets</span>
              </Button>
            )}
          </div>
        </div>

        {isEditingLimits ? (
          <BudgetForm
            month={month}
            expenseGroups={expenseGroups}
            budgets={savedBudgets}
            totalIncome={totalIncome}
            onSaved={closeBudgetForm}
            onDismiss={closeBudgetForm}
          />
        ) : (
          <>
            {cardGroups.map(({ group, budgets, groupSpentCents }) => (
              <details
                key={group.id}
                open
                className="max-sm:overflow-hidden max-sm:rounded-lg max-sm:border max-sm:bg-card"
              >
                <summary className="cursor-pointer border-b text-muted-foreground max-sm:flex max-sm:list-none max-sm:items-center max-sm:justify-between max-sm:bg-muted/40 max-sm:px-4 max-sm:py-3 max-sm:text-xs sm:mb-3 sm:pb-2 sm:text-sm">
                  <span className="min-w-0 font-semibold tracking-wide wrap-anywhere uppercase">
                    {group.name}
                  </span>
                  <span className="ml-2 tabular-nums max-sm:text-right max-sm:wrap-anywhere sm:float-right">
                    <Money amount={fromCents(groupSpentCents)} />
                    <span className="max-sm:sr-only"> spent</span>
                    {budgetAdjustment.groupAvailableCents(budgets) > 0 && (
                      <>
                        {" "}
                        <span className="sm:hidden">/</span>
                        <span className="hidden sm:inline">of</span>{" "}
                        <Money amount={fromCents(budgetAdjustment.groupAvailableCents(budgets))} />
                      </>
                    )}
                  </span>
                </summary>
                <ul className="grid items-start max-sm:divide-y sm:gap-4 @3xl/finance:grid-cols-2">
                  {budgets.map((budget) => (
                    <BudgetCard
                      key={budget.category.id}
                      isMobile={isMobile}
                      budget={budget}
                      month={month}
                      budgetAdjustment={budgetAdjustment}
                    />
                  ))}
                </ul>
              </details>
            ))}
          </>
        )}
        {!hasCategories && (
          <p className="rounded-lg border bg-card p-6 text-center text-muted-foreground">
            Add an expense category in Manage categories to start budgeting.
          </p>
        )}
      </div>
    </section>
  );
}
