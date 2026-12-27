import { useCurrentUser } from "@/modules/auth";
import { Money } from "../../../shared/components/Money";
import type { MonthlyBudgets, TransactionSummary } from "@keepitbalance/shared/finance";
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";

import { cn } from "@/shared/lib/utils";
import { DiamondMascot } from "@/shared/components/DiamondMascot";
import { useRollingNumber } from "../../../shared/hooks/use-rolling-number.ts";
import { mascotMood, type MascotReason, type MascotState } from "../../../shared/mascot-state.ts";
import {
  dailyAllowance,
  heroFigure,
  monthElapsedShare,
  type BudgetStatus,
  type DailyAllowance,
} from "../hero-figure.ts";

const centsToAmount = (cents: number) => (Math.abs(cents) / 100).toFixed(2);

const moodCaptions: Record<MascotReason, string> = {
  "no-budget": "Set a budget to track what is left.",
  "over-budget": "Over budget. Take it easy this month.",
  "nearly-out": "Under 15% left. Go easy for now.",
  "ahead-of-pace": "Spending faster than the month. Slow down a little.",
  "slightly-ahead": "A little ahead of pace. Watch your spending.",
  "on-pace": "On pace with the month. You are doing well.",
};

const barColors: Partial<Record<MascotState, string>> = {
  "near-limit": "bg-expense",
  steady: "bg-champagne",
};

function budgetLine(budget: BudgetStatus) {
  const amount = <Money amount={centsToAmount(budget.remainingCents)} />;
  if (budget.remainingCents < 0) return <>Over by {amount}</>;
  return (
    <>
      {amount} left · <span className="font-heading">{Math.round(budget.remainingRatio * 100)}%</span>
    </>
  );
}

function allowanceLine({ cents, daysLeft }: DailyAllowance) {
  return (
    <>
      <Money amount={centsToAmount(cents)} />{" "}
      {daysLeft === 1 ? "left to spend today" : `a day for the ${daysLeft} days left`}
    </>
  );
}

export function SummaryStats({
  summary,
  monthlyBudgets,
  today,
}: {
  summary: TransactionSummary;
  monthlyBudgets: MonthlyBudgets;
  today: string;
}) {
  const formatMoney = useMoneyFormatter();
  const { netCents, budget } = heroFigure(summary, monthlyBudgets);
  const { currency } = useCurrentUser();
  const allowance = dailyAllowance(budget, summary.month, today, currency === "JPY" ? 100 : 1);
  const rolling = useRollingNumber(netCents);
  const elapsedShare = monthElapsedShare(summary.month, today);
  const { state, reason } = mascotMood(budget, elapsedShare);
  const sign = netCents < 0 ? "−" : netCents > 0 ? "+" : "";
  const budgetsLink = `/budgets?month=${summary.month}`;

  return (
    <section
      aria-label="Monthly balance"
      className="flex min-w-0 flex-1 flex-col gap-3 motion-safe:animate-content-fade"
    >
      <Card className="gap-5 p-5 sm:p-6">
        <div className="flex min-w-0 items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-body text-muted-foreground">Net this month</p>
            <p className={cn("mt-1.5 font-heading text-hero wrap-anywhere", netCents < 0 && "text-expense")}>
              <span className="sr-only">
                {sign}
                {formatMoney(centsToAmount(netCents))}
              </span>
              <span aria-hidden>
                {sign}
                {formatMoney(centsToAmount(rolling))}
              </span>
            </p>
          </div>
          <DiamondMascot state={state} className="size-20 sm:size-24" />
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="flex min-w-0 items-baseline justify-between gap-3 text-body">
            <p
              className={cn(
                "min-w-0",
                budget && budget.remainingCents < 0 ? "text-expense" : "text-muted-foreground",
              )}
            >
              {budget ? budgetLine(budget) : "No budget set"}
            </p>
            <Link
              to={budgetsLink}
              className="shrink-0 rounded-full text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {budget ? "Edit budget" : "Set budget"}
            </Link>
          </div>
          {budget && (
            <div aria-hidden className="relative">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-700 ease-out",
                    barColors[state] ?? "bg-emerald",
                  )}
                  style={{ width: `${budget.spentShare * 100}%` }}
                />
              </div>
              {elapsedShare > 0 && elapsedShare < 1 && (
                <span
                  className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-foreground/70"
                  style={{ left: `${elapsedShare * 100}%` }}
                />
              )}
            </div>
          )}
          {allowance && <p className="text-body font-medium tabular-nums">{allowanceLine(allowance)}</p>}
          <p className="text-body leading-relaxed text-muted-foreground">{moodCaptions[reason]}</p>
        </div>
      </Card>
      <dl className="grid min-w-0 grid-cols-2 gap-3">
        {[
          {
            label: "Income",
            amount: summary.totalIncome,
            icon: ArrowDownLeft,
            color: "text-income",
            tint: "bg-income-subtle",
          },
          {
            label: "Expenses",
            amount: summary.totalExpense,
            icon: ArrowUpRight,
            color: "text-expense",
            tint: "bg-expense-subtle",
          },
        ].map(({ label, amount, icon: Icon, color, tint }) => (
          <Card key={label} className="min-h-24 justify-between gap-0 p-4 sm:min-h-28 sm:p-5">
            <dt className="mb-1 flex items-center gap-2 text-body text-muted-foreground">
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", tint, color)}>
                <Icon className="size-3" aria-hidden />
              </span>
              {label}
            </dt>
            <dd
              className={cn(
                "font-heading text-xl leading-6.5 font-semibold wrap-anywhere tabular-nums",
                color,
              )}
            >
              {formatMoney(amount)}
            </dd>
          </Card>
        ))}
      </dl>
      <div className="hidden flex-wrap items-center gap-3 pt-1 md:flex">
        <Button asChild size="sm" variant="outline" className="px-4">
          <Link to={`/transactions?month=${summary.month}`}>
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
