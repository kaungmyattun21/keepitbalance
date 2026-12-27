import { ViewTransition } from "react";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { useCategoryGroups } from "../../shared/hooks/use-category-groups.ts";
import { useMonthlyBudgets } from "../../shared/hooks/use-monthly-budgets.ts";
import { useMonthParam } from "../../shared/hooks/use-month-param.ts";
import { useTransactionSummary } from "../../shared/hooks/use-transaction-summary.ts";
import { BudgetList } from "./components/BudgetList.tsx";

export function BudgetsPage() {
  const { month, showMonth } = useMonthParam();
  const monthlyBudgets = useMonthlyBudgets(month);
  const { totalIncome } = useTransactionSummary(month);
  const expenseGroups = useCategoryGroups().filter((group) => group.type === "expense");
  return (
    <div className="w-full">
      <DocumentTitle title="Budgets" />
      <ViewTransition key={month} enter="view-swap" exit="view-swap" update="none">
        <BudgetList
          monthlyBudgets={monthlyBudgets}
          expenseGroups={expenseGroups}
          totalIncome={totalIncome}
          onMonthChange={showMonth}
        />
      </ViewTransition>
    </div>
  );
}
