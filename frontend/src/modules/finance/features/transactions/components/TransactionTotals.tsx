import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";

import { cn } from "@/shared/lib/utils";
import { useTransactionSummary } from "../../../shared/hooks/use-transaction-summary.ts";

import type { TransactionFilters } from "../types";

export function TransactionTotals({ month, filters }: { month: string; filters: TransactionFilters }) {
  const formatMoney = useMoneyFormatter();
  const summary = useTransactionSummary(month);
  const { type, categoryId } = filters;
  const category = summary.byCategory.find((entry) => entry.categoryId === categoryId);

  function totalFor(kind: "income" | "expense", monthlyTotal: string) {
    if (type && type !== kind) return "0.00";
    if (!categoryId) return monthlyTotal;
    return category?.type === kind ? category.total : "0.00";
  }

  const totalIncome = totalFor("income", summary.totalIncome);
  const totalExpense = totalFor("expense", summary.totalExpense);
  // A filtered selection contains only one transaction type, so keep its exact decimal string.
  const net =
    type || categoryId ? (Number(totalExpense) > 0 ? `-${totalExpense}` : totalIncome) : summary.net;
  const totals = [
    { label: "Income", amount: totalIncome, icon: ArrowDownLeft, color: "bg-income-subtle text-income" },
    { label: "Expenses", amount: totalExpense, icon: ArrowUpRight, color: "bg-expense-subtle text-expense" },
    { label: "Net balance", amount: net, icon: Wallet, balance: true, color: "bg-brand/15 text-income" },
  ];

  return (
    <dl className="grid min-w-0 grid-cols-2 gap-3 @2xl/finance:grid-cols-3 @2xl/finance:gap-4">
      {totals.map(({ label, amount, icon: Icon, color, balance }) => (
        <div
          key={label}
          className={cn(
            "relative flex min-w-0 flex-col gap-2 rounded-lg border bg-card p-4 @3xl/finance:p-5 @4xl/finance:min-h-[7.25rem]",
            balance && "col-span-2 border-brand/35 bg-brand/10 @2xl/finance:col-span-1",
          )}
        >
          <dt className="flex min-h-5 items-center justify-between text-muted-foreground @4xl/finance:pr-12 @4xl/finance:text-base">
            {label}
            <span
              className={cn(
                "absolute top-5 right-5 hidden size-10 items-center justify-center rounded-xl @4xl/finance:flex",
                color,
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
          </dt>
          <dd
            key={month}
            className={cn(
              "font-heading text-xl leading-tight font-semibold wrap-anywhere motion-safe:animate-content-fade @2xl/finance:text-2xl @4xl/finance:text-[2rem]",
              balance && (Number(net) < 0 ? "text-expense" : "text-income"),
            )}
          >
            {balance && Number(net) > 0 && "+"}
            {formatMoney(amount)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
