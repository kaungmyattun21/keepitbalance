import type { Category, Transaction } from "@keepitbalance/shared/finance";
import { todayIn } from "@keepitbalance/shared/dates";
import { ReceiptText } from "lucide-react";
import { useState } from "react";
import { useCurrentUser } from "@/modules/auth";
import { Pagination } from "@/shared/components/Pagination";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";
import { formatMonth } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { dayHeading, groupTransactionsByDay } from "../group-transactions-by-day.ts";
import { useCreatedTransactionId } from "../hooks/use-create-transaction.ts";
import { useTransactionListParams } from "../hooks/use-transaction-list-params.ts";
import { useTransactions } from "../hooks/use-transactions.ts";
import { DeleteTransactionDialog } from "./DeleteTransactionDialog.tsx";
import { EditTransactionDialog } from "./EditTransactionDialog.tsx";
import { TransactionListItem } from "./TransactionListItem.tsx";
import { TransactionDetailsDialog } from "./TransactionDetailsDialog.tsx";

export function TransactionList({ categories }: { categories: Category[] }) {
  const formatMoney = useMoneyFormatter();
  const user = useCurrentUser();
  const today = todayIn(user.timezone ?? "UTC");
  const { params, showPage } = useTransactionListParams();
  const { month, page, categoryId, type } = params;
  const transactionPage = useTransactions(params);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
  // Ignore cached saves when opening a month or returning to this page.
  const createdId = useCreatedTransactionId();
  const [initialId] = useState(createdId);
  const isEmpty = transactionPage.data.length === 0;
  const days = groupTransactionsByDay(transactionPage.data);

  return (
    <section
      aria-label="Transactions"
      className="@container/activity flex min-w-0 flex-col gap-4 motion-safe:animate-content-fade"
    >
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="font-heading text-2xl font-medium">Activity</h2>
        <p className="text-sm text-muted-foreground">
          {transactionPage.total} {transactionPage.total === 1 ? "transaction" : "transactions"}
        </p>
      </header>

      {isEmpty ? (
        <Card className="items-center gap-3 px-4 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ReceiptText className="size-5" aria-hidden />
          </span>
          <p className="text-sm text-muted-foreground">
            {page > 1
              ? "Nothing on this page."
              : categoryId || type
                ? `No transactions match these filters in ${formatMonth(month)}.`
                : `No transactions in ${formatMonth(month)} yet.`}
          </p>
          {page > 1 && (
            <Button variant="outline" size="sm" onClick={() => showPage(1)}>
              Back to the first page
            </Button>
          )}
        </Card>
      ) : (
        days.map((day, index) => {
          const heading = dayHeading(day.date, today);
          const atPageBoundary =
            (index === 0 && page > 1) || (index === days.length - 1 && page < transactionPage.totalPages);
          return (
            <Card key={day.date} className="gap-0 py-0">
              <header className="flex items-center justify-between gap-3 border-b bg-muted/50 px-4 py-3 @min-[32rem]/activity:px-5">
                <h3 className="text-body font-bold">
                  <time dateTime={day.date}>{heading}</time>
                </h3>
                <p
                  className={cn(
                    "text-right font-heading text-body font-semibold wrap-anywhere tabular-nums",
                    day.netSign === "+" && "text-income",
                    day.netSign === "−" && "text-expense",
                    day.netSign === "" && "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "font-sans text-xs font-normal text-muted-foreground",
                      !atPageBoundary && "sr-only",
                    )}
                  >
                    {atPageBoundary ? "Page subtotal" : "Daily net"}{" "}
                  </span>
                  {day.netSign}
                  {formatMoney(day.netAmount)}
                </p>
              </header>
              <ul aria-label={heading} className="divide-y divide-border">
                {day.transactions.map((transaction) => (
                  <TransactionListItem
                    key={transaction.id}
                    transaction={transaction}
                    highlight={transaction.id === createdId && createdId !== initialId}
                    onEdit={setEditingTransaction}
                    onDelete={setDeletingTransaction}
                    onView={setViewingTransaction}
                  />
                ))}
              </ul>
            </Card>
          );
        })
      )}
      {transactionPage.totalPages > 1 && (
        <div className="pt-2">
          <Pagination page={page} totalPages={transactionPage.totalPages} onPageChange={showPage} />
        </div>
      )}

      <TransactionDetailsDialog
        transaction={viewingTransaction}
        onClose={() => setViewingTransaction(null)}
        onEdit={setEditingTransaction}
      />
      <EditTransactionDialog
        transaction={editingTransaction}
        categories={categories}
        onClose={() => setEditingTransaction(null)}
      />
      <DeleteTransactionDialog
        transaction={deletingTransaction}
        onClose={() => setDeletingTransaction(null)}
      />
    </section>
  );
}
