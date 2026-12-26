import { useMoneyWrite } from "../../../shared/hooks/use-money.ts";
import type { Transaction, UpdateTransactionValues } from "@keepitbalance/shared/finance";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/lib/api";
import { invalidateMoneyQueries } from "../../../shared/invalidate-money-queries.ts";
import { invalidateReceiptQueries } from "../../receipts/queries.ts";

type UpdateTransactionRequest = { id: string; values: UpdateTransactionValues };

export function useUpdateTransaction() {
  const { expectedCurrency, onError } = useMoneyWrite();
  const queryClient = useQueryClient();

  return useMutation({
    onError,
    mutationFn: ({ id, values }: UpdateTransactionRequest) =>
      api.put<Transaction>(`/transactions/${id}`, { ...values, expectedCurrency }),
    onSuccess: () =>
      Promise.all([invalidateMoneyQueries(queryClient), invalidateReceiptQueries(queryClient)]),
  });
}
