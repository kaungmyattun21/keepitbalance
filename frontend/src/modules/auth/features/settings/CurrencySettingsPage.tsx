import type { Profile } from "@keepitbalance/shared/api";
import { currencySchema, type ChangeCurrency, type CurrencyCode } from "@keepitbalance/shared/currency";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, ViewTransition } from "react";
import { toast } from "sonner";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router";
import { CurrencyPreview } from "./CurrencyPreview";
import { CurrencyPicker } from "./CurrencyPicker";
import { api, ApiError } from "@/shared/lib/api";
import { refetchSession, useCurrentUser } from "../../shared/session.ts";

export function CurrencySettingsPage() {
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
    <div className="@container space-y-6">
      <DocumentTitle title="Currency" />
      <header>
        <Link
          className="mb-3 inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          to="/settings"
        >
          <ChevronLeft aria-hidden className="size-4" /> Back to Settings
        </Link>
        <h1 className="font-heading text-2xl font-semibold">Currency</h1>
        <p className="mt-1 text-muted-foreground">
          Display preferences · {currencySchema.options.length} currencies available
        </p>
      </header>
      {profile.isError ? (
        <p role="alert">
          Couldn’t load settings.{" "}
          <Button variant="outline" onClick={() => void profile.refetch()}>
            Retry
          </Button>
        </p>
      ) : !profile.data ? (
        <ViewTransition exit="view-swap">
          <p role="status" className="motion-safe:animate-content-fade">
            Loading settings…
          </p>
        </ViewTransition>
      ) : (
        <ViewTransition enter="view-swap" update="none">
          <form
            className="space-y-6 motion-safe:animate-content-fade"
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
            <CurrencyPreview code={selected} />
            <CurrencyPicker
              selected={selected}
              disabled={locked || save.isPending}
              onSelect={(code) => {
                save.reset();
                setChoice(code);
              }}
            />
            <p className="text-sm text-muted-foreground">
              {locked
                ? "Your currency is locked because you have transactions, budgets or bills. You can still change how amounts appear on this device."
                : "Display preferences save automatically on this device. Saving an account currency keeps existing amounts and locks the currency once you have financial records."}
            </p>
            {fractionalBudgets.length > 0 && (
              <fieldset className="space-y-3 rounded-lg border bg-card p-5" disabled={save.isPending}>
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
                      className="h-11 rounded-lg border bg-background px-3 font-heading"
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
            {!locked && selected && selected !== saved && (
              <Button type="submit" disabled={save.isPending} className="h-11 w-full sm:w-auto">
                {save.isPending ? "Saving…" : "Save changes"}
              </Button>
            )}
          </form>
        </ViewTransition>
      )}
    </div>
  );
}
