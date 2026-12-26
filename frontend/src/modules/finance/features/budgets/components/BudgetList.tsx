import { Link } from "react-router";
import { BudgetsEmptyState } from "./BudgetsEmptyState.tsx";
import type { MonthlyBudgets } from "@keepitbalance/shared/finance";
import { SheetTrigger } from "@/shared/components/ui/sheet";
import { Pencil } from "lucide-react";
import { SectionCard } from "@/shared/components/SectionCard";
import { Button } from "@/shared/components/ui/button";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";

import { BudgetProgressItem } from "../../../shared/components/BudgetProgressItem.tsx";
import { MonthSwitcher } from "../../../shared/components/MonthSwitcher.tsx";

type BudgetListProps = {
  monthlyBudgets: MonthlyBudgets;
  onMonthChange: (month: string) => void;
};

export function BudgetList({ monthlyBudgets, onMonthChange }: BudgetListProps) {
  const formatMoney = useMoneyFormatter();
  return (
    <SectionCard
      title="Monthly budgets"
      description={`${formatMoney(monthlyBudgets.totalExpense)} total expenses`}
      action={<MonthSwitcher month={monthlyBudgets.month} onMonthChange={onMonthChange} />}
    >
      <dl className="mb-5 grid gap-3 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">In budgeted categories</dt>
          <dd className="font-bold tabular-nums">
            {formatMoney(monthlyBudgets.totalSpent)} of {formatMoney(monthlyBudgets.totalBudget)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Outside the budget</dt>
          <dd className="font-bold tabular-nums">{formatMoney(monthlyBudgets.outsideSpent)}</dd>
        </div>
      </dl>
      <ul key={monthlyBudgets.month} className="flex flex-col gap-4 motion-safe:animate-content-fade">
        {monthlyBudgets.groups.map((entry) => (
          <li key={entry.group.id}>
            <details open className="rounded-lg border border-border p-4 sm:p-5">
              <summary className="cursor-pointer text-row wrap-anywhere">
                {entry.group.name}
                <span className="mt-1 block text-body text-muted-foreground tabular-nums">
                  {formatMoney(entry.spent)} spent of {formatMoney(entry.amount)} ·{" "}
                  {entry.remaining.startsWith("-")
                    ? `Over by ${formatMoney(entry.remaining.slice(1))}`
                    : `${formatMoney(entry.remaining)} left`}
                </span>
              </summary>
              <ul className="mt-5 flex flex-col gap-6">
                {entry.budgets.map((budget) => (
                  <BudgetProgressItem key={budget.id} budget={budget} month={monthlyBudgets.month} />
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
      {monthlyBudgets.outside.length > 0 && (
        <details open className="my-4 rounded-lg border p-4 sm:p-5">
          <summary className="cursor-pointer font-semibold">Categories without limits</summary>
          <ul className="mt-3 divide-y">
            {monthlyBudgets.outside.map((row) => (
              <li key={row.categoryId}>
                <Link
                  className="flex justify-between gap-3 py-3 hover:underline"
                  to={`/transactions?month=${monthlyBudgets.month}&categoryId=${row.categoryId}`}
                >
                  <span className="wrap-anywhere">{row.name}</span>
                  <span className="font-bold tabular-nums">{formatMoney(row.spent)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      {monthlyBudgets.groups.length === 0 ? (
        <BudgetsEmptyState />
      ) : (
        <div className="mt-6 flex justify-end pt-4">
          <SheetTrigger asChild>
            <Button variant="outline" size="sm">
              <Pencil aria-hidden />
              Manage budgets
            </Button>
          </SheetTrigger>
        </div>
      )}
    </SectionCard>
  );
}
