import { transactionTypeSchema } from "@keepitbalance/shared/finance";
import { z } from "zod";
import { readMonthParam } from "../../shared/month-param.ts";
import type { TransactionListParams } from "./types.ts";

export const TRANSACTIONS_PAGE_SIZE = 20;

export function readTransactionListParams(
  searchParams: URLSearchParams,
  timezone: string,
): TransactionListParams {
  const page = Number(searchParams.get("page"));
  const type = transactionTypeSchema.safeParse(searchParams.get("type"));
  const category = z.uuid().safeParse(searchParams.get("categoryId"));
  return {
    ...(type.success ? { type: type.data } : {}),
    ...(category.success ? { categoryId: category.data } : {}),
    month: readMonthParam(searchParams, timezone),
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}
