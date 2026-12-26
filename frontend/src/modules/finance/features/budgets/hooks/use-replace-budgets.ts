import { useMoneyWrite } from "../../../shared/hooks/use-money.ts";
import type { MonthlyBudgets, ReplaceBudgetsValues } from "@keepitbalance/shared/finance";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/lib/api";
import { financeKeys } from "../../../shared/query-keys.ts";

export function useReplaceBudgets() {
  const { expectedCurrency, onError } = useMoneyWrite();
  const queryClient = useQueryClient();

  return useMutation({
    onError,
    mutationFn: (values: ReplaceBudgetsValues) =>
      api.put<MonthlyBudgets>("/budgets", { ...values, expectedCurrency }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: financeKeys.budgets() }),
  });
}
