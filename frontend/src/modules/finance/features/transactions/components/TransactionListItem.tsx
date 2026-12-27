import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import type { Transaction } from "@keepitbalance/shared/finance";
import { Pencil, Trash2, Paperclip } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";
import { formatCalendarDate } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";

type TransactionListItemProps = {
  transaction: Transaction;
  highlight: boolean;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
  onView: (transaction: Transaction) => void;
};

export function TransactionListItem({
  transaction,
  highlight,
  onEdit,
  onDelete,
  onView,
}: TransactionListItemProps) {
  const formatMoney = useMoneyFormatter();
  const isIncome = transaction.type === "income";
  const note = transaction.note?.trim();
  const formattedDate = formatCalendarDate(transaction.date);
  const formattedAmount = formatMoney(transaction.amount);
  const details = `${transaction.category.name}, ${formattedAmount} on ${formattedDate}`;
  const accessibleName = note ? `${details}, ${note}` : details;

  return (
    <li
      className={cn(
        highlight && "motion-safe:animate-transaction-added",
        "grid min-h-16 min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-2 py-3 @min-[32rem]/activity:min-h-[4.75rem] @min-[32rem]/activity:grid-cols-[minmax(0,1fr)_minmax(6rem,auto)_5rem] @min-[32rem]/activity:gap-3 @min-[32rem]/activity:px-5",
      )}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring @min-[32rem]/activity:gap-3"
        aria-label={`View ${accessibleName}`}
        onClick={() => onView(transaction)}
      >
        <CategoryIcon
          icon={transaction.category.icon}
          name={transaction.category.name}
          categoryId={transaction.category.id}
          className="hidden size-8 @xs/activity:inline-flex @min-[32rem]/activity:size-10"
        />

        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-1.5 text-row">
            <span className="min-w-0 truncate">{note || transaction.category.name}</span>
            {transaction.receipt && (
              <Paperclip
                role="img"
                aria-label="Receipt attached"
                className="size-3.5 shrink-0 text-muted-foreground"
              />
            )}
          </span>
          {note && (
            <span className="block truncate text-sm text-muted-foreground">{transaction.category.name}</span>
          )}
        </span>
      </button>
      <p
        className={cn(
          "max-w-[32cqi] min-w-0 text-right font-heading text-row font-semibold wrap-anywhere",
          isIncome ? "text-income" : "text-expense",
        )}
      >
        <span className="sr-only">{isIncome ? "Income" : "Expense"} </span>
        <span aria-hidden>{isIncome ? "+" : "−"}</span>
        {formattedAmount}
      </p>

      <div className="flex shrink-0 items-center @min-[32rem]/activity:gap-1 @min-[32rem]/activity:[&_button]:size-9">
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground"
          aria-label={`Edit ${accessibleName}`}
          onClick={() => onEdit(transaction)}
        >
          <Pencil />
        </Button>
        {!transaction.receipt && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-destructive"
            aria-label={`Delete ${accessibleName}`}
            onClick={() => onDelete(transaction)}
          >
            <Trash2 />
          </Button>
        )}
      </div>
    </li>
  );
}
