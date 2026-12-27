import { Money } from "../../../shared/components/Money";
import type { Bill } from "@keepitbalance/shared/finance";
import { ArrowRight, CalendarClock, TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import { SectionCard } from "@/shared/components/SectionCard";
import { Button } from "@/shared/components/ui/button";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";

import { sumMoney } from "@/shared/lib/money";
import { cn } from "@/shared/lib/utils";
import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import { dueLabel, UPCOMING_WINDOW_DAYS, upcomingBills } from "../upcoming-bills.ts";

const SHOWN_COUNT = 5;
const toCents = (amount: string) => Math.round(Number(amount) * 100);

type UpcomingBillsProps = {
  bills: Bill[];
  today: string;
  budgetRemainingCents: number | null;
};

export function UpcomingBills({ bills, today, budgetRemainingCents }: UpcomingBillsProps) {
  const formatMoney = useMoneyFormatter();
  const upcoming = upcomingBills(bills, today);
  const totalDue = sumMoney(upcoming.map(({ bill }) => bill.amount));
  const exceedsBudget = budgetRemainingCents !== null && toCents(totalDue) > budgetRemainingCents;
  const hidden = upcoming.length - SHOWN_COUNT;

  return (
    <SectionCard
      title="Upcoming bills"
      description={
        upcoming.length > 0 ? (
          <>
            <Money amount={totalDue} /> due in the next {UPCOMING_WINDOW_DAYS} days
          </>
        ) : (
          `Next ${UPCOMING_WINDOW_DAYS} days`
        )
      }
      className="h-full"
      action={
        bills.length > 0 && (
          <Button asChild variant="ghost" size="sm">
            <Link to="/bills">
              All bills
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        )
      }
    >
      {upcoming.length === 0 ? (
        <div className="flex min-h-52 flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
            <CalendarClock className="size-4" aria-hidden />
          </span>
          <p className="text-sm text-muted-foreground">
            {bills.length === 0 ? "No recurring bills yet." : "Nothing due in the next two weeks."}
          </p>
          {bills.length === 0 && (
            <Button asChild variant="outline" size="sm">
              <Link to="/bills">Add a bill</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          <ul className="divide-y divide-border/75 dark:divide-border">
            {upcoming.slice(0, SHOWN_COUNT).map(({ bill, daysUntilDue }) => (
              <li key={bill.id} className="flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0">
                <CategoryIcon
                  icon={bill.category.icon}
                  name={bill.category.name}
                  categoryId={bill.category.id}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-row" title={bill.name}>
                    {bill.name}
                  </p>
                  <p
                    className={cn(
                      "text-caption",
                      daysUntilDue < 0 ? "font-medium text-expense" : "text-muted-foreground",
                    )}
                  >
                    {dueLabel(daysUntilDue)}
                  </p>
                </div>
                <span className="shrink-0 font-heading text-body font-semibold tabular-nums">
                  {formatMoney(bill.amount)}
                </span>
              </li>
            ))}
          </ul>
          {hidden > 0 && (
            <p className="text-caption text-muted-foreground">
              +{hidden} more {hidden === 1 ? "bill" : "bills"}
            </p>
          )}
          {exceedsBudget && (
            <p className="mt-auto flex items-start gap-2 text-body text-expense">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              More than what's left in this month's budget.
            </p>
          )}
        </div>
      )}
    </SectionCard>
  );
}
