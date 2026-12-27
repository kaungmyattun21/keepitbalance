import type { LoaderFunctionArgs } from "react-router";
import { cachedUserTimezone } from "@/modules/auth";
import { ensureQuery } from "@/shared/lib/query-client";
import { categoryGroupsQuery } from "../../shared/hooks/use-category-groups.ts";
import { monthlyBudgetsQuery } from "../../shared/hooks/use-monthly-budgets.ts";
import { transactionSummaryQuery } from "../../shared/hooks/use-transaction-summary.ts";
import { readMonthParam } from "../../shared/month-param.ts";

export async function budgetsPageLoader({ request }: LoaderFunctionArgs) {
  const month = readMonthParam(new URL(request.url).searchParams, cachedUserTimezone());
  await Promise.all([
    ensureQuery(categoryGroupsQuery),
    ensureQuery(monthlyBudgetsQuery(month)),
    ensureQuery(transactionSummaryQuery(month)),
  ]);
  return null;
}
