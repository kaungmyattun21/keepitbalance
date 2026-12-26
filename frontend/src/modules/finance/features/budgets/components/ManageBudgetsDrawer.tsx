import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/shared/components/ui/sheet";
import type { BudgetFormOptions } from "../types.ts";
import { BudgetForm } from "./BudgetForm.tsx";

type ManageBudgetsDrawerProps = BudgetFormOptions & {
  onDismiss: () => void;
};

export function ManageBudgetsDrawer({ onDismiss, ...options }: ManageBudgetsDrawerProps) {
  const mode = options.budgets.length > 0 ? "edit" : "setup";
  return (
    <SheetContent>
      <SheetHeader>
        <SheetTitle>{mode === "setup" ? "Set up your monthly budgets" : "Manage budgets"}</SheetTitle>
        <SheetDescription>
          Clear an amount to remove a limit. With rollover enabled, only unused money carries forward.
        </SheetDescription>
      </SheetHeader>
      <BudgetForm {...options} mode={mode} onDismiss={onDismiss} />
    </SheetContent>
  );
}
