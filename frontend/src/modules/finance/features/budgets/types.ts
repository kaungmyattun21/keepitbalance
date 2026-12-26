import type { Budget, CategoryGroup } from "@keepitbalance/shared/finance";

export type BudgetFormRow = {
  categoryId: string;
  categoryName: string;
  selected: boolean;
  promote: boolean;
  rollover: boolean;
  amount: string;
};

export type BudgetFormValues = { scope: "month" | "future"; rows: BudgetFormRow[] };

export type BudgetFormOptions = {
  month: string;
  expenseGroups: CategoryGroup[];
  budgets: Budget[];
  onSaved: () => void;
};
