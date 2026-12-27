import { ViewTransition } from "react";
import { todayIn } from "@keepitbalance/shared/dates";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { useCurrentUser } from "@/modules/auth";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import { formatMonth } from "@/shared/lib/format";
import { MonthSwitcher } from "../../shared/components/MonthSwitcher.tsx";
import { useBills } from "../../shared/hooks/use-bills.ts";
import { useMonthlyBudgets } from "../../shared/hooks/use-monthly-budgets.ts";
import { useMonthParam } from "../../shared/hooks/use-month-param.ts";
import { BudgetHighlights } from "./components/BudgetHighlights.tsx";
import { CategoryBreakdown } from "./components/CategoryBreakdown.tsx";
import { FinanceShortcuts } from "./components/FinanceShortcuts.tsx";
import { SummaryStats } from "./components/SummaryStats.tsx";
import { UpcomingBills } from "./components/UpcomingBills.tsx";
import { heroFigure } from "./hero-figure.ts";
import { useTransactionSummary } from "../../shared/hooks/use-transaction-summary.ts";

export function FinanceOverviewPage() {
  const { month, showMonth } = useMonthParam();
  const summary = useTransactionSummary(month);
  const monthlyBudgets = useMonthlyBudgets(month);
  const bills = useBills();
  const user = useCurrentUser();
  const today = todayIn(user.timezone ?? "UTC");
  const { budget } = heroFigure(summary, monthlyBudgets);
  const isCurrentMonth = today.slice(0, 7) === month;
  const expenseCategories = summary.byCategory.filter((categoryTotal) => categoryTotal.type === "expense");

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <DocumentTitle title="Finance overview" />
      {!user.currency && (
        <Link
          to="/settings/currency"
          className="self-start text-sm font-medium text-brand underline underline-offset-4"
        >
          Choose currency
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="hidden text-title font-heading md:block">{formatMonth(month)} overview</h2>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
          <MonthSwitcher month={month} onMonthChange={showMonth} />
          <Button asChild variant="outline" size="sm" className="hidden md:inline-flex">
            <Link to={`/transactions?month=${month}`}>
              Transactions
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 @4xl/finance:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <ViewTransition key={month} enter="view-swap" exit="view-swap" update="none">
            <SummaryStats summary={summary} monthlyBudgets={monthlyBudgets} today={today} />
          </ViewTransition>
          <FinanceShortcuts month={month} />
        </div>
        <UpcomingBills
          bills={bills}
          today={today}
          budgetRemainingCents={isCurrentMonth && budget ? budget.remainingCents : null}
        />
      </div>

      <ViewTransition key={month} enter="view-swap" exit="view-swap" update="none">
        <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-6 motion-safe:animate-content-fade @4xl/finance:grid-cols-2">
          <CategoryBreakdown
            title="Spending by category"
            emptyMessage="No expenses this month."
            categoryTotals={expenseCategories}
            grandTotal={summary.totalExpense}
          />
          <BudgetHighlights monthlyBudgets={monthlyBudgets} className="order-first @4xl/finance:order-none" />
        </div>
      </ViewTransition>
    </div>
  );
}
