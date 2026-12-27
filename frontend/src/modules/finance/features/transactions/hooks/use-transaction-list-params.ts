import type { TransactionFilters } from "../types.ts";
import { useSearchParams } from "react-router";
import { useCurrentUser } from "@/modules/auth";
import { readTransactionListParams } from "../transaction-list-params.ts";

export function useTransactionListParams() {
  const user = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const params = readTransactionListParams(searchParams, user.timezone ?? "UTC");

  const { month, type, categoryId } = params;
  const filters = { type, categoryId };

  function navigate(nextMonth: string, next: TransactionFilters, nextPage = 1) {
    const search = new URLSearchParams({ month: nextMonth });
    if (next.type) search.set("type", next.type);
    if (next.categoryId) search.set("categoryId", next.categoryId);
    if (nextPage > 1) search.set("page", String(nextPage));
    setSearchParams(search, { preventScrollReset: true });
  }

  return {
    params,
    filters,
    applyFilters: (next: TransactionFilters) => navigate(month, next),
    showMonth: (nextMonth: string) => navigate(nextMonth, filters),
    showPage: (nextPage: number) => navigate(month, filters, nextPage),
  };
}
