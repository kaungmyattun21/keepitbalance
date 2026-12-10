import type { Category, Transaction } from "@keepitbalance/shared/finance";
import { todayIn } from "@keepitbalance/shared/dates";
import { ReceiptText } from "lucide-react";
import { useId, useState } from "react";
import { useCurrentUser } from "@/modules/auth";
import { Pagination } from "@/shared/components/Pagination";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { formatMoney, formatMonth } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { dayHeading, groupTransactionsByDay } from "../group-transactions-by-day.ts";
import { useTransactionListParams } from "../hooks/use-transaction-list-params.ts";
import { useTransactions } from "../hooks/use-transactions.ts";
import { DeleteTransactionDialog } from "./DeleteTransactionDialog.tsx";
import { EditTransactionDialog } from "./EditTransactionDialog.tsx";
import { MonthSwitcher } from "../../../shared/components/MonthSwitcher.tsx";
import { TransactionListItem } from "./TransactionListItem.tsx";
import { TransactionDetailsDialog } from "./TransactionDetailsDialog.tsx";

export function TransactionList({ categories }: { categories: Category[] }) {
  const headingId = useId();
  const user = useCurrentUser();
  const today = todayIn(user.timezone ?? "UTC");
  const { month, page, showMonth, showPage } = useTransactionListParams();
  const transactionPage = useTransactions({ month, page });
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
  const isEmpty = transactionPage.data.length === 0;
  const days = groupTransactionsByDay(transactionPage.data);

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-title">
            Transactions
          </h2>
          <p className="text-body text-muted-foreground">
            {transactionPage.total} in {formatMonth(month)}
          </p>
        </div>
        <MonthSwitcher month={month} onMonthChange={showMonth} />
      </div>

      {isEmpty ? (
        <Card className="items-center gap-3 px-4 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ReceiptText className="size-5" aria-hidden />
          </span>
          <p className="text-sm text-muted-foreground">
            {page > 1 ? "Nothing on this page." : `No transactions in ${formatMonth(month)} yet.`}
          </p>
          {page > 1 && (
            <Button variant="outline" size="sm" onClick={() => showPage(1)}>
              Back to the first page
            </Button>
          )}
        </Card>
      ) : (
        days.map((day) => (
          <Card key={day.date} className="gap-0 py-0">
            <div className="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-2.5">
              <h3 className="text-body font-semibold">{dayHeading(day.date, today)}</h3>
              <p
                className={cn(
                  "text-body tabular-nums",
                  day.netSign === "+" && "text-income",
                  day.netSign === "−" && "text-expense",
                  day.netSign === "" && "text-muted-foreground",
                )}
              >
                {day.netSign}
                {formatMoney(day.netAmount)}
              </p>
            </div>
            <ul className="divide-y divide-border/75 dark:divide-border">
              {day.transactions.map((transaction) => (
                <TransactionListItem
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={setEditingTransaction}
                  onDelete={setDeletingTransaction}
                  onView={setViewingTransaction}
                />
              ))}
            </ul>
          </Card>
        ))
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
