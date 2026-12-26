import type { Profile } from "@keepitbalance/shared/api";
import { currencySchema, type ChangeCurrency, type CurrencyCode } from "@keepitbalance/shared/currency";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { api, ApiError } from "@/shared/lib/api";
import { formatMoney } from "@/shared/lib/format";
import { refetchSession, useCurrentUser } from "../../shared/session.ts";

const currencyNames = new Intl.DisplayNames(undefined, { type: "currency" });

export function SettingsPage() {
  const user = useCurrentUser();
  const client = useQueryClient();
  const queryKey = ["profile", user.id] as const;
  const profile = useQuery({
    queryKey,
    queryFn: ({ signal }) => api.get<Profile>("/me", { signal }),
    staleTime: 0,
    gcTime: 0,
  });
  const [choice, setChoice] = useState<CurrencyCode>();
  const saved = profile.data?.currency ?? null;
  const selected = choice ?? saved;
  const locked = Boolean(saved && profile.data?.hasFinancialRecords);
  const fractionalBudgets = selected === "JPY" ? (profile.data?.fractionalBudgets ?? []) : [];
  const save = useMutation({
    mutationFn: (request: ChangeCurrency) => api.patch<Profile>("/me/currency", request),
    onSuccess: async (updated) => {
      client.setQueryData(queryKey, updated);
      setChoice(undefined);
      await Promise.all([refetchSession(), client.invalidateQueries({ queryKey: ["finance", "budgets"] })]);
      toast.success("Currency saved.");
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) {
        await Promise.all([profile.refetch(), refetchSession()]);
        setChoice(undefined);
      }
    },
  });
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <DocumentTitle title="Settings" />
      <h1 className="text-title font-heading">Settings</h1>
      <Card className="gap-4 p-5 sm:p-6">
        {profile.isError ? (
          <p role="alert">
            Couldn’t load settings.{" "}
            <Button variant="outline" onClick={() => void profile.refetch()}>
              Retry
            </Button>
          </p>
        ) : !profile.data ? (
          <p role="status">Loading settings…</p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!selected || locked || saved === selected || save.isPending) return;
              const fields = new FormData(event.currentTarget);
              const budgetCorrections = fractionalBudgets.map(({ id, amount }) => ({
                id,
                previousAmount: amount,
                amount: String(fields.get(id)),
              }));
              if (
                !saved &&
                profile.data.hasFinancialRecords &&
                !window.confirm(
                  budgetCorrections.length
                    ? "Apply the entered budget corrections to past and future months covered by each rule and lock the account to JPY?"
                    : `Use ${selected} for all existing amounts? Their values will stay the same. This choice will be locked.`,
                )
              )
                return;
              save.mutate({
                currency: selected,
                expectedCurrency: saved,
                ...(budgetCorrections.length ? { budgetCorrections } : {}),
              });
            }}
          >
            <label className="block font-semibold" htmlFor="currency">
              Currency
            </label>
            <select
              id="currency"
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
              value={selected ?? ""}
              disabled={locked || save.isPending}
              onChange={(event) => {
                save.reset();
                setChoice(currencySchema.parse(event.target.value));
              }}
            >
              <option value="" disabled>
                Choose a currency
              </option>
              {currencySchema.options.map((code) => (
                <option key={code} value={code}>
                  {code} — {currencyNames.of(code)}
                </option>
              ))}
            </select>
            {selected && (
              <p className="text-sm text-muted-foreground">
                Preview{" "}
                <span className="ml-2 font-semibold text-foreground tabular-nums">
                  {formatMoney("12345.00", { currency: selected })}
                </span>
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {locked
                ? "Your currency is locked because you have transactions, budgets or bills."
                : fractionalBudgets.length
                  ? "Once you save these changes, your currency will be locked."
                  : "This currency applies to all transactions, budgets and bills. Existing amounts keep their values. Once you have financial records and a currency, the choice is locked."}
            </p>
            {fractionalBudgets.length > 0 && (
              <fieldset className="space-y-3" disabled={save.isPending}>
                <legend className="font-semibold">Review fractional budgets for JPY</legend>
                <p className="text-sm text-muted-foreground">
                  Enter a whole amount for each rule. Saving updates every month the rule covers, including
                  past months.
                </p>
                {fractionalBudgets.map(({ id, category, month, singleMonth, amount }) => (
                  <label key={id + amount} className="grid gap-1 text-sm">
                    {category} ·{" "}
                    {month === "0000-01"
                      ? "Original recurring limit"
                      : singleMonth
                        ? month + " only"
                        : "From " + month}{" "}
                    · {amount}
                    <input
                      name={id}
                      required
                      inputMode="numeric"
                      pattern="[1-9][0-9]{0,9}"
                      placeholder="Whole JPY amount"
                      className="h-11 rounded-lg border bg-background px-3"
                    />
                  </label>
                ))}
              </fieldset>
            )}
            {selected === "JPY" && profile.data.fractionalReceiptDrafts > 0 && (
              <p role="status" className="text-sm text-muted-foreground">
                Pending receipts with fractional totals ({profile.data.fractionalReceiptDrafts}) will need a
                whole JPY amount before saving.
              </p>
            )}
            {save.error && (
              <p role="alert" className="text-sm text-destructive">
                {save.error.message}
              </p>
            )}
            {!locked && (
              <Button type="submit" disabled={!selected || selected === saved || save.isPending}>
                {save.isPending ? "Saving…" : "Save changes"}
              </Button>
            )}
          </form>
        )}
      </Card>
    </div>
  );
}
