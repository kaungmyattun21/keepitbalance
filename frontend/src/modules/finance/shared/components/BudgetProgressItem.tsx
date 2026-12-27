import { Money } from "./Money";
import { categoryChartColor } from "../category-chart-colors";
import { CategoryIcon } from "./CategoryIcon";
import type { Budget } from "@keepitbalance/shared/finance";

import { Link } from "react-router";
import { cn } from "@/shared/lib/utils";

export function BudgetProgressItem({ budget, month }: { budget: Budget; month: string }) {
  const amount = Number(budget.available);
  const share = amount > 0 ? Number(budget.spent) / amount : 0;
  const isOver = budget.remaining.startsWith("-");
  const percentage = Math.round(share * 100);

  return (
    <li className="flex min-w-0 flex-col gap-2">
      <Link
        className="flex flex-col gap-2 rounded-md hover:underline"
        to={`/transactions?month=${month}&categoryId=${budget.category.id}`}
      >
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="flex min-w-0 basis-32 items-center gap-2.5 text-row">
            <CategoryIcon
              icon={budget.category.icon}
              name={budget.category.name}
              categoryId={budget.category.id}
            />
            <span className="min-w-0 wrap-anywhere">{budget.category.name}</span>
          </span>
          <span
            className={cn(
              "max-w-full text-body font-semibold wrap-anywhere tabular-nums",
              isOver ? "text-expense" : "text-emerald",
            )}
          >
            {isOver && "Over by "}
            <Money amount={isOver ? budget.remaining.slice(1) : budget.remaining} />
            {!isOver && " remaining"}
          </span>
        </div>
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full",
              isOver ? "bg-expense" : categoryChartColor(budget.category.id),
            )}
            style={{ width: `${Math.min(share, 1) * 100}%` }}
          />
        </div>
        <p className="text-caption wrap-anywhere text-muted-foreground tabular-nums">
          <Money amount={budget.spent} /> spent · Cap <Money amount={budget.amount} />
          {budget.rollover && (
            <>
              {" "}
              + <Money amount={budget.carried} /> carried
            </>
          )}{" "}
          · <span className="font-heading">{percentage}%</span> used
        </p>
      </Link>
    </li>
  );
}
