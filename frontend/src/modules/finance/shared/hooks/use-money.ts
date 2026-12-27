import { sessionKeys, useCurrentUser } from "@/modules/auth";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/lib/api";
import { useCurrencyDisplay } from "@/shared/lib/currency-display";
import { formatMoney } from "@/shared/lib/format";

export function useMoneyFormatter() {
  const { currency } = useCurrentUser();
  const display = useCurrencyDisplay();
  return (amount: string) => formatMoney(amount, { currency, display });
}

// Refresh the displayed currency on a stale write. The user must review the draft before retrying.
export function useMoneyWrite() {
  const { currency } = useCurrentUser();
  const client = useQueryClient();
  function onError(error: Error) {
    if (error instanceof ApiError && error.code === "CURRENCY_STALE")
      return client.invalidateQueries({ queryKey: sessionKeys.all });
  }
  return { expectedCurrency: currency ?? undefined, onError };
}
