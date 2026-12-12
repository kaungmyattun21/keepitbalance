import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import type { Transaction } from "@keepitbalance/shared/finance";
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2, Paperclip } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatCalendarDate, formatMoney } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";

type TransactionListItemProps = {
  transaction: Transaction;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
  onView: (transaction: Transaction) => void;
};

export function TransactionListItem({ transaction, onEdit, onDelete, onView }: TransactionListItemProps) {
  const isIncome = transaction.type === "income";
  const formattedDate = formatCalendarDate(transaction.date);
  const formattedAmount = formatMoney(transaction.amount);
  const accessibleName = `${transaction.category.name}, ${formattedAmount} on ${formattedDate}`;
  const TypeIcon = isIncome ? ArrowDownLeft : ArrowUpRight;

  return (
    <li className="flex min-h-[3.625rem] min-w-0 items-center gap-3 py-2 pr-2 pl-4">
      {transaction.category.icon ? (
        <CategoryIcon
          icon={transaction.category.icon}
          categoryId={transaction.category.id}
          className="size-10"
        />
      ) : (
        <span
          aria-hidden
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            isIncome ? "bg-income-subtle text-income" : "bg-expense-subtle text-expense",
          )}
        >
          <TypeIcon className="size-4" />
        </span>
      )}

      <button
        type="button"
        className="min-w-0 flex-1 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={`View ${accessibleName}`}
        onClick={() => onView(transaction)}
      >
        <p className="flex min-w-0 items-center gap-1.5 text-row">
          <span className="min-w-0 truncate">{transaction.category.name}</span>
          {transaction.receipt && (
            <Paperclip
              role="img"
              aria-label="Receipt attached"
              className="size-3.5 shrink-0 text-muted-foreground"
            />
          )}
        </p>
        {transaction.note && (
          <p className="truncate text-caption text-muted-foreground">{transaction.note}</p>
        )}
      </button>

      <p className={cn("shrink-0 text-row", isIncome ? "text-income" : "text-expense")}>
        <span className="sr-only">{isIncome ? "Income" : "Expense"} </span>
        <span aria-hidden>{isIncome ? "+" : "−"}</span>
        {formattedAmount}
      </p>

      <div className="flex shrink-0 items-center">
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
