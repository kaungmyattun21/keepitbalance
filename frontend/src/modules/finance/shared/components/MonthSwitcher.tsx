import { shiftMonth } from "@keepitbalance/shared/dates";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { formatMonth } from "@/shared/lib/format";

type MonthSwitcherProps = {
  month: string;
  className?: string;
  onMonthChange: (month: string) => void;
};

export function MonthSwitcher({ month, onMonthChange, className }: MonthSwitcherProps) {
  return (
    <div
      className={cn(
        "flex w-full max-w-full min-w-0 items-center justify-between gap-1 rounded-lg bg-muted p-1.5 sm:w-auto sm:justify-start",
        className,
      )}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        className="hover:bg-card"
        aria-label="Previous month"
        onClick={() => onMonthChange(shiftMonth(month, -1))}
      >
        <ChevronLeft />
      </Button>
      <p
        aria-live="polite"
        className="min-w-0 flex-1 text-center text-body font-semibold tabular-nums sm:min-w-28 sm:flex-none"
      >
        {formatMonth(month)}
      </p>
      <Button
        variant="ghost"
        size="icon-sm"
        className="hover:bg-card"
        aria-label="Next month"
        onClick={() => onMonthChange(shiftMonth(month, 1))}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
