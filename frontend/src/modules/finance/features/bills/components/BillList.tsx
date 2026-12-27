import { Money } from "../../../shared/components/Money";
import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import { Check } from "lucide-react";
import { billStatus, type BillStatus } from "../bill-status.ts";
import { cn } from "@/shared/lib/utils";
import type { Bill } from "@keepitbalance/shared/finance";
import { SectionCard } from "@/shared/components/SectionCard";
import { Button } from "@/shared/components/ui/button";
import { SheetTrigger } from "@/shared/components/ui/sheet";
import { formatCalendarDate } from "@/shared/lib/format";
import { sumMoney } from "@/shared/lib/money";

type BillListProps = {
  title: string;
  paid?: boolean;
  today: string;
  bills: Bill[];
  onEdit: (bill: Bill) => void;
  onPay: (bill: Bill) => void;
  onDelete: (bill: Bill) => void;
};
const chipClasses: Record<Exclude<BillStatus, "upcoming">, { label: string; classes: string }> = {
  paid: { label: "Paid", classes: "bg-emerald-tint text-emerald" },
  "due-soon": { label: "Due soon", classes: "bg-champagne-tint text-champagne" },
  overdue: { label: "Overdue", classes: "bg-rosewood-tint text-rosewood" },
};

function StatusChip({ status, paidLabel }: { status: BillStatus; paidLabel?: string }) {
  if (status === "upcoming") return null;
  const { label, classes } = chipClasses[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold",
        classes,
      )}
      aria-label={status === "paid" ? paidLabel : undefined}
    >
      {status === "paid" && <Check className="size-3.5" aria-hidden />}
      {label}
    </span>
  );
}

export function BillList({ title, bills, paid = false, today, onEdit, onPay, onDelete }: BillListProps) {
  if (!bills.length) return null;
  return (
    <SectionCard
      title={title}
      description={
        paid ? (
          `${bills.length} ${bills.length === 1 ? "bill" : "bills"} paid · next payments scheduled`
        ) : (
          <>
            {bills.length} {bills.length === 1 ? "bill" : "bills"} ·{" "}
            <Money amount={sumMoney(bills.map((bill) => bill.amount))} /> due
          </>
        )
      }
    >
      <ul className="divide-y divide-border/75 dark:divide-border">
        {bills.map((bill) => (
          <li key={bill.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 text-row break-words">{bill.name}</h3>
              <StatusChip
                status={billStatus(bill, today)}
                paidLabel={
                  bill.lastPaidDate
                    ? `Last payment paid on ${formatCalendarDate(bill.lastPaidDate)}`
                    : undefined
                }
              />
            </div>
            <div className="flex min-w-0 flex-col gap-3 @2xl/section:flex-row @2xl/section:items-center @2xl/section:justify-between">
              <div className="min-w-0 flex-1 wrap-anywhere">
                <p className="mt-1 flex items-center gap-2 text-body text-muted-foreground">
                  <CategoryIcon
                    icon={bill.category.icon}
                    name={bill.category.name}
                    categoryId={bill.category.id}
                  />
                  <span className="min-w-0">
                    {bill.category.name} · {bill.frequency} · {paid ? "Next due" : "Due"}{" "}
                    {formatCalendarDate(bill.nextDueDate)}
                  </span>
                </p>
                {bill.lastPaidDate && (
                  <p className="mt-1 text-caption text-muted-foreground">
                    Last paid {formatCalendarDate(bill.lastPaidDate)}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "w-full min-w-0 text-row font-bold wrap-anywhere @2xl/section:mr-2 @2xl/section:w-auto",
                  )}
                >
                  {paid && (
                    <span className="mr-2 text-xs font-normal text-muted-foreground">Next payment</span>
                  )}
                  <Money amount={bill.amount} />
                </span>
                {!paid && (
                  <Button size="sm" aria-label={`Mark ${bill.name} paid`} onClick={() => onPay(bill)}>
                    Mark paid
                  </Button>
                )}
                <SheetTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Edit ${bill.name}`}
                    onClick={() => onEdit(bill)}
                  >
                    Edit
                  </Button>
                </SheetTrigger>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete ${bill.name}`}
                  onClick={() => onDelete(bill)}
                >
                  Delete
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
