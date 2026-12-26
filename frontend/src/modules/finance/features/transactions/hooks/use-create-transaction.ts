import { useMoneyWrite } from "../../../shared/hooks/use-money.ts";
import type { CreateTransactionValues, Transaction } from "@keepitbalance/shared/finance";
import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/lib/api";
import { invalidateMoneyQueries } from "../../../shared/invalidate-money-queries.ts";
import { invalidateReceiptQueries } from "../../receipts/queries.ts";

const createKey = ["finance", "transactions", "create"] as const;

export function useCreatedTransactionId() {
  const savedIds = useMutationState({
    filters: { mutationKey: createKey, status: "success" },
    select: (mutation) => (mutation.state.data as Transaction).id,
  });
  return savedIds.at(-1);
}

export function useCreateTransaction() {
  const { expectedCurrency, onError } = useMoneyWrite();
  const queryClient = useQueryClient();

  return useMutation({
    onError,
    mutationKey: createKey,
    mutationFn: (values: CreateTransactionValues) =>
      api.post<Transaction>("/transactions", { ...values, expectedCurrency }),
    onSuccess: () =>
      Promise.all([invalidateMoneyQueries(queryClient), invalidateReceiptQueries(queryClient)]),
  });
}
