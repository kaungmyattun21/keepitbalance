import type { MonthlyBudgets, TransactionSummary } from "@keepitbalance/shared/finance";
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { formatMoney } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { DiamondMascot } from "../../../shared/components/DiamondMascot.tsx";
import { useRollingNumber } from "../../../shared/hooks/use-rolling-number.ts";
import { mascotStateFor, type MascotState } from "../../../shared/mascot-state.ts";
import { heroFigure } from "../hero-figure.ts";

const centsToAmount = (cents: number) => (Math.abs(cents) / 100).toFixed(2);

function stateCaption(state: MascotState, remainingRatio: number | null, over: boolean): string {
  if (remainingRatio === null) return "Set a budget to see how much is left each month.";
  if (over) return "Over budget. Take it easy for the rest of the month.";
  if (state === "under-budget") return "Plenty left. You are doing well this month.";
  if (state === "near-limit") return "Less than 15% left. Take it easy for now.";
  return "Steady so far. Keep an eye on spending.";
}

export function SummaryStats({
  summary,
  monthlyBudgets,
}: {
  summary: TransactionSummary;
  monthlyBudgets: MonthlyBudgets;
}) {
  const hero = heroFigure(summary, monthlyBudgets);
  const rolling = useRollingNumber(hero.cents);
  const over = hero.cents < 0 && hero.remainingRatio !== null;
  const state = mascotStateFor(hero.remainingRatio);
  const sign = hero.cents < 0 ? "−" : hero.remainingRatio === null && hero.cents > 0 ? "+" : "";
  const budgetsLink = `/finance/budgets?month=${summary.month}`;

  return (
    <section aria-label="Monthly balance" className="flex min-w-0 flex-1 flex-col gap-3">
      <Card className="animate-rise gap-4 p-5 sm:p-6">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 text-body text-muted-foreground">
              {hero.label}
              <Link
                to={budgetsLink}
                className="rounded-full text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {hero.remainingRatio === null ? "Set budget" : "Edit budget"}
              </Link>
            </p>
            <p className={cn("mt-1 text-hero wrap-anywhere", over && "text-expense")}>
              <span className="sr-only">
                {sign}
                {formatMoney(centsToAmount(hero.cents))}
              </span>
              <span aria-hidden>
                {sign}
                {formatMoney(centsToAmount(rolling))}
              </span>
            </p>
            <p className="mt-1 text-body text-muted-foreground">
              {hero.remainingRatio === null
                ? hero.detail
                : over
                  ? `Over by ${formatMoney(centsToAmount(hero.cents))}`
                  : `${Math.round(hero.remainingRatio * 100)}% ${hero.detail}`}
            </p>
          </div>
          <DiamondMascot state={state} />
        </div>
        {hero.remainingRatio !== null && (
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-700 ease-out",
                state === "near-limit" ? "bg-expense" : "bg-emerald",
              )}
              style={{ width: `${hero.spentShare * 100}%` }}
            />
          </div>
        )}
        <p className="text-body text-muted-foreground">
          {stateCaption(state, hero.remainingRatio, over)}
        </p>
      </Card>
      <dl className="grid min-w-0 grid-cols-2 gap-3">
        {[
          {
            label: "Income",
            amount: summary.totalIncome,
            icon: ArrowDownLeft,
            color: "text-emerald",
            tint: "bg-emerald-tint",
          },
          {
            label: "Expenses",
            amount: summary.totalExpense,
            icon: ArrowUpRight,
            color: "text-foreground",
            tint: "bg-muted",
          },
        ].map(({ label, amount, icon: Icon, color, tint }, index) => (
          <Card
            key={label}
            className="animate-rise min-h-24 justify-between gap-0 p-4 sm:min-h-28 sm:p-5"
            style={{ animationDelay: `${(index + 1) * 60}ms` }}
          >
            <dt className="mb-1 flex items-center gap-2 text-body text-muted-foreground">
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", tint, color)}>
                <Icon className="size-3" aria-hidden />
              </span>
              {label}
            </dt>
            <dd className={cn("text-title wrap-anywhere tabular-nums", color)}>{formatMoney(amount)}</dd>
          </Card>
        ))}
      </dl>
      <div className="hidden flex-wrap items-center gap-3 pt-1 md:flex">
        <Button asChild size="sm" variant="outline" className="px-4">
          <Link to={`/finance/transactions?month=${summary.month}`}>
            <Plus className="size-3.5" aria-hidden /> Record transaction
          </Link>
        </Button>
        <Link
          to={budgetsLink}
          className="rounded-full px-2 py-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Manage budgets
        </Link>
      </div>
    </section>
  );
}
