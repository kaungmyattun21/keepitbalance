import { useSearchParams } from "react-router";
import { useCurrentUser } from "@/modules/auth";
import { readTransactionListParams } from "../transaction-list-params.ts";

export function useTransactionListParams() {
  const user = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const { month, page, categoryId } = readTransactionListParams(searchParams, user.timezone ?? "UTC");

  const filter: Record<string, string> = categoryId ? { categoryId } : {};
  function showMonth(nextMonth: string) {
    setSearchParams({ month: nextMonth, ...filter }, { preventScrollReset: true });
  }

  function showPage(nextPage: number) {
    setSearchParams({ month, page: String(nextPage), ...filter }, { preventScrollReset: true });
  }

  return { month, page, categoryId, showMonth, showPage };
}
