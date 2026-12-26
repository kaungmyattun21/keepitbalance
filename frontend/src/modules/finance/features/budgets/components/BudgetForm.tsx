import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import { formatMonth } from "@/shared/lib/format";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { FormAlert } from "@/shared/components/form/FormAlert";
import { Button } from "@/shared/components/ui/button";
import { FieldError } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { localAmount, parseAmountInput } from "@keepitbalance/shared/currency";
import { useCurrentUser } from "@/modules/auth";
import { useMoneyFormatter } from "@/modules/finance/shared/hooks/use-money";

import { cn } from "@/shared/lib/utils";
import { useBudgetForm } from "../hooks/use-budget-form.ts";
import type { BudgetFormOptions } from "../types.ts";

type BudgetFormProps = BudgetFormOptions & {
  mode: "setup" | "edit";
  onDismiss: () => void;
};

export function BudgetForm({ mode, onDismiss, ...options }: BudgetFormProps) {
  const formatMoney = useMoneyFormatter();
  const { currency } = useCurrentUser();
  const idPrefix = useId();
  const {
    form,
    fields,
    scope,
    groups,
    rows,
    formError,
    monthlyTotal,
    selectedCount,
    selectRow,
    changeAmount,
    clearAmounts,
    handleSubmit,
  } = useBudgetForm(options);
  const { isSubmitting } = form.formState;
  const exceptions = new Set(
    options.budgets.filter((budget) => budget.singleMonth).map((budget) => budget.category.id),
  );
  const iconByCategoryId = new Map(
    options.expenseGroups.flatMap((group) =>
      group.categories.map((category) => [category.id, category.icon] as const),
    ),
  );

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-6">
        <FormAlert message={formError} />
        <label className="flex flex-col gap-2 text-sm font-medium">
          Apply changes from {formatMonth(options.month)}
          <select className="h-10 rounded-lg border bg-card px-3" {...form.register("scope")}>
            <option value="future">This month and future months</option>
            <option value="month">This month only</option>
          </select>
        </label>

        {fields.length === 0 ? (
          <p className="text-sm text-muted-foreground">You don't have any expense categories yet.</p>
        ) : (
          <div className="flex flex-col gap-5">
            {groups.map((group) => (
              <fieldset key={group.id} className="min-w-0">
                <legend className="mb-2 w-full text-sm font-semibold">
                  {group.name} <span className="float-right tabular-nums">{formatMoney(group.total)}</span>
                </legend>
                {group.indices.length === 0 && (
                  <p className="text-sm text-muted-foreground">No categories in this group yet.</p>
                )}
                <ul className="space-y-1">
                  {group.indices.map((index) => {
                    const field = fields[index]!;
                    const selected = rows[index]?.selected ?? false;
                    const checkboxId = `${idPrefix}-${field.categoryId}-selected`;
                    const errorId = `${idPrefix}-${field.categoryId}-error`;
                    return (
                      <li
                        key={field.id}
                        className="grid grid-cols-[minmax(0,1fr)_minmax(0,7rem)] items-start gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_9.5rem]"
                      >
                        <label
                          htmlFor={checkboxId}
                          className="flex min-h-9 min-w-0 cursor-pointer items-center gap-3"
                        >
                          <input
                            id={checkboxId}
                            type="checkbox"
                            className="size-4 shrink-0 cursor-pointer accent-brand"
                            checked={selected}
                            onChange={(event) => selectRow(index, event.target.checked)}
                          />
                          <CategoryIcon
                            icon={iconByCategoryId.get(field.categoryId)}
                            name={field.categoryName}
                            categoryId={field.categoryId}
                          />
                          <span
                            className={cn(
                              "min-w-0 font-medium wrap-anywhere",
                              !selected && "text-muted-foreground",
                            )}
                          >
                            {field.categoryName}
                          </span>
                        </label>
                        <Controller
                          control={form.control}
                          name={`rows.${index}.amount`}
                          render={({ field: amountField, fieldState }) => (
                            <div className="flex flex-col gap-1.5">
                              <Input
                                {...amountField}
                                value={localAmount(amountField.value)}
                                onChange={(event) =>
                                  changeAmount(index, parseAmountInput(event.target.value))
                                }
                                inputMode="decimal"
                                placeholder={currency === "JPY" ? "0" : localAmount("0.00")}
                                aria-label={`Monthly budget for ${field.categoryName}${currency ? " (" + currency + ")" : ""}`}
                                aria-invalid={fieldState.invalid}
                                aria-describedby={fieldState.invalid ? errorId : undefined}
                                className={cn("text-right tabular-nums", !selected && "opacity-60")}
                              />
                              <FieldError id={errorId} errors={[fieldState.error]} />
                            </div>
                          )}
                        />
                        {selected && scope === "future" && exceptions.has(field.categoryId) && (
                          <label className="col-span-2 flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="size-4 accent-brand"
                              {...form.register(`rows.${index}.promote`)}
                            />
                            Keep this one-month limit for {field.categoryName} in future months
                          </label>
                        )}
                        {selected && (
                          <label className="col-span-2 flex items-center gap-2 text-sm text-muted-foreground">
                            <input
                              type="checkbox"
                              className="size-4 accent-brand"
                              aria-label={`Roll over unused money for ${field.categoryName}`}
                              {...form.register(`rows.${index}.rollover`)}
                            />
                            Roll over unused money
                          </label>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            ))}
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-4 bg-popover px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {selectedCount === 0 ? (
            "No categories selected."
          ) : (
            <>
              Monthly limits{" "}
              <span className="font-semibold text-foreground tabular-nums">{formatMoney(monthlyTotal)}</span>{" "}
              across {selectedCount} {selectedCount === 1 ? "category" : "categories"}
            </>
          )}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {mode === "edit" && (
            <Button
              type="button"
              variant="ghost"
              className="sm:mr-auto"
              onClick={clearAmounts}
              disabled={isSubmitting}
            >
              Clear all amounts
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onDismiss}>
            {mode === "setup" ? "Skip for now" : "Cancel"}
          </Button>
          <Button type="submit" className="sm:min-w-32" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save budgets"}
          </Button>
        </div>
      </div>
    </form>
  );
}
