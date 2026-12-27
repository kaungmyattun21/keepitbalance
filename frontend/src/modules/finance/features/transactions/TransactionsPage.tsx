import { useState, ViewTransition } from "react";
import { todayIn } from "@keepitbalance/shared/dates";
import { Shapes } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useCurrentUser } from "@/modules/auth";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import { MonthSwitcher } from "../../shared/components/MonthSwitcher.tsx";
import { useCategories } from "../../shared/hooks/use-categories.ts";
import { TransactionFilters } from "./components/TransactionFilters.tsx";
import { TransactionForm } from "./components/TransactionForm.tsx";
import { TransactionList } from "./components/TransactionList.tsx";
import { TransactionTotals } from "./components/TransactionTotals.tsx";
import { useBelowBreakpoint } from "@/shared/lib/use-below-breakpoint";
import { useTransactionListParams } from "./hooks/use-transaction-list-params.ts";

export function TransactionsPage() {
  const user = useCurrentUser();
  const categories = useCategories();
  const { params, filters, applyFilters, showMonth } = useTransactionListParams();
  const { month, page, categoryId, type } = params;
  const { pathname, search } = useLocation();
  const belowDesktop = useBelowBreakpoint("48rem");
  // Mount on first desktop use and keep the draft if the viewport shrinks.
  const [showForm, setShowForm] = useState(!belowDesktop);
  if (!belowDesktop && !showForm) setShowForm(true);

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <DocumentTitle title="Transactions" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-title">Transactions</h1>
        <Button
          asChild
          variant="outline"
          className="h-11 px-2 text-sm max-sm:size-11 max-sm:p-0 dark:bg-card"
        >
          <Link to="/categories" state={{ returnTo: pathname + search }}>
            <Shapes aria-hidden />
            <span className="max-sm:sr-only">Manage categories</span>
          </Link>
        </Button>
        <MonthSwitcher className="border bg-card p-1.5" month={month} onMonthChange={showMonth} />
      </div>

      <TransactionTotals month={month} filters={filters} />
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 @min-[52rem]/finance:grid-cols-[minmax(0,1fr)_22rem] @5xl/finance:gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <TransactionFilters categories={categories} filters={filters} onChange={applyFilters} />
          {categoryId && (
            <Link className="self-start text-sm underline underline-offset-4" to={`/budgets?month=${month}`}>
              Back to budgets
            </Link>
          )}
          <ViewTransition
            key={`${month}-${page}-${type}-${categoryId}`}
            enter="view-swap"
            exit="view-swap"
            update="none"
          >
            <TransactionList categories={categories} />
          </ViewTransition>
        </div>
        {showForm && (
          <section
            aria-label="Add transaction"
            className="order-first hidden min-w-0 rounded-lg border bg-card px-5 py-6 md:block @min-[52rem]/finance:order-last"
          >
            <TransactionForm categories={categories} today={todayIn(user.timezone ?? "UTC")} />
          </section>
        )}
      </div>
    </div>
  );
}
