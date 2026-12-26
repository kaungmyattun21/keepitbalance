import { todayIn } from "@keepitbalance/shared/dates";
import { Shapes } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation, useOutletContext } from "react-router";
import { useCurrentUser } from "@/modules/auth";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import { MonthSwitcher } from "../../shared/components/MonthSwitcher.tsx";
import { useCategories } from "../../shared/hooks/use-categories.ts";
import { TransactionForm } from "./components/TransactionForm.tsx";
import { TransactionList } from "./components/TransactionList.tsx";
import { TransactionTotals } from "./components/TransactionTotals.tsx";
import { useTransactionListParams } from "./hooks/use-transaction-list-params.ts";

export function TransactionsPage() {
  const user = useCurrentUser();
  const categories = useCategories();
  const { month, page, categoryId, showMonth } = useTransactionListParams();
  const { pathname, search } = useLocation();
  const headerActions = useOutletContext<ReactNode>();

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6 md:pt-2">
      <DocumentTitle title="Transactions" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-heading text-2xl font-semibold @xl/finance:text-3xl @4xl/finance:text-4xl">
          Transactions
        </h1>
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
        <div className="hidden items-center gap-1 border-l pl-3 md:flex">{headerActions}</div>
      </div>

      {categoryId ? (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4 text-sm">
          <strong className="mr-auto wrap-anywhere">
            {categories.find((category) => category.id === categoryId)?.name ?? "Selected category"}
          </strong>
          <Link className="underline" to={`/budgets?month=${month}`}>
            Back to budgets
          </Link>
          <Link className="underline" to={`/transactions?month=${month}`}>
            All transactions
          </Link>
        </div>
      ) : (
        <TransactionTotals month={month} />
      )}
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 @min-[52rem]/finance:grid-cols-[minmax(0,1fr)_22rem] @5xl/finance:gap-6">
        <TransactionList key={`${month}-${page}`} categories={categories} />
        <section
          aria-label="Add transaction"
          className="order-first hidden min-w-0 rounded-2xl border bg-card px-5 py-6 md:block @min-[52rem]/finance:order-last"
        >
          <TransactionForm categories={categories} today={todayIn(user.timezone ?? "UTC")} />
        </section>
      </div>
    </div>
  );
}
