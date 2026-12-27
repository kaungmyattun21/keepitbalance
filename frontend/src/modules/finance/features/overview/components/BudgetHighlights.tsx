import { Money } from "../../../shared/components/Money";
import { categoryChartColor } from "../../../shared/category-chart-colors";
import type { Budget, MonthlyBudgets } from "@keepitbalance/shared/finance";
import { ArrowRight, CircleCheck } from "lucide-react";
import { Link } from "react-router";
import { SectionCard } from "@/shared/components/SectionCard";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";

import { Button } from "@/shared/components/ui/button";
import { BudgetProgressItem } from "../../../shared/components/BudgetProgressItem.tsx";

const HIGHLIGHT_COUNT = 3;
const ATTENTION_SHARE = 0.85;

function shareUsed(spent: string, amount: string): number {
  return Number(spent) / Number(amount);
}

export function BudgetHighlights({
  monthlyBudgets,
  className,
}: {
  monthlyBudgets: MonthlyBudgets;
  className?: string;
}) {
  const formatMoney = useMoneyFormatter();
  const used =
    Number(monthlyBudgets.totalBudget) > 0
      ? Math.round((Number(monthlyBudgets.totalSpent) / Number(monthlyBudgets.totalBudget)) * 100)
      : 0;
  const budgetsLink = `/budgets?month=${monthlyBudgets.month}`;
  const budgets = monthlyBudgets.groups.flatMap((group) => group.budgets);
  const totalSpent = Number(monthlyBudgets.totalSpent);
  const totalBudget = Number(monthlyBudgets.totalBudget);
  const filled = totalBudget > 0 ? Math.min(totalSpent / totalBudget, 1) * 100 : 0;
  const segments: { budget: Budget; length: number; offset: number }[] = [];
  let offset = 0;
  for (const budget of budgets) {
    if (Number(budget.spent) <= 0) continue;
    const length = totalSpent > 0 ? (Number(budget.spent) / totalSpent) * filled : 0;
    segments.push({ budget, length, offset });
    offset += length;
  }
  const needsAttention = budgets
    .filter((budget) => shareUsed(budget.spent, budget.available) >= ATTENTION_SHARE)
    .sort((left, right) => shareUsed(right.spent, right.available) - shareUsed(left.spent, left.available))
    .slice(0, HIGHLIGHT_COUNT);

  return (
    <SectionCard
      title="Budgets"
      compactHeader
      className={className}
      action={
        budgets.length > 0 && (
          <Button asChild variant="ghost" size="sm">
            <Link to={budgetsLink}>
              All budgets
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        )
      }
    >
      {budgets.length === 0 ? (
        <div className="flex min-h-52 flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
          <p className="text-sm text-muted-foreground">No budgets yet.</p>
          <Button asChild variant="outline" size="sm">
            <Link to={budgetsLink}>Set up budgets</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-5 flex min-w-0 flex-wrap items-center gap-4">
            <div className="relative size-20 shrink-0">
              <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
                <circle cx="40" cy="40" r="33" fill="none" strokeWidth="6" className="stroke-muted" />
                {segments.map(({ budget, length, offset }) => (
                  <circle
                    key={budget.id}
                    cx="40"
                    cy="40"
                    r="33"
                    fill="none"
                    strokeWidth="6"
                    pathLength="100"
                    strokeDasharray={`${length} ${100 - length}`}
                    strokeDashoffset={-offset}
                    className={categoryChartColor(budget.category.id)}
                  />
                ))}
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-heading text-sm font-medium tabular-nums">
                <span className="max-w-14 text-center text-xs wrap-anywhere">{used}%</span>
              </span>
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="text-xs text-muted-foreground">
                Budget used{used > 100 && <span className="font-medium text-expense"> · Over budget</span>}
              </p>
              <p className="mt-1 font-heading font-semibold wrap-anywhere tabular-nums">
                {formatMoney(monthlyBudgets.totalSpent)}
              </p>
              <p className="mt-1 text-xs wrap-anywhere text-muted-foreground">
                of <Money amount={monthlyBudgets.totalBudget} /> planned
              </p>
            </div>
          </div>
          {needsAttention.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl bg-emerald-tint px-4 py-3 text-body text-emerald">
              <CircleCheck className="size-4 shrink-0" aria-hidden />
              All budgets on track
            </p>
          ) : (
            <>
              <p className="mb-4 text-xs font-medium text-muted-foreground">Needs attention</p>
              <ul className="flex flex-col gap-5">
                {needsAttention.map((budget) => (
                  <BudgetProgressItem key={budget.id} budget={budget} month={monthlyBudgets.month} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </SectionCard>
  );
}
