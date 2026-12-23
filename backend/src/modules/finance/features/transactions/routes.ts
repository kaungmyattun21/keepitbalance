import {
  categorySuggestionQuerySchema,
  createTransactionSchema,
  listTransactionsQuerySchema,
  transactionParamsSchema,
  transactionSummaryQuerySchema,
  updateTransactionSchema,
} from "@keepitbalance/shared/finance";
import { Router } from "express";
import { requireAuth } from "../../../auth/index.ts";
import { validate } from "../../../../shared/middleware/validate.ts";
import * as controller from "./controller.ts";
import { voiceEntryRoutes } from "../voice-entry/routes.ts";

export const transactionRoutes = Router();
transactionRoutes.use("/voice-entry", voiceEntryRoutes);

transactionRoutes.get(
  "/",
  requireAuth,
  validate({ query: listTransactionsQuerySchema }),
  controller.listTransactions,
);

// Before any "/:id" route, so "summary" is never read as an id.
transactionRoutes.get(
  "/summary",
  requireAuth,
  validate({ query: transactionSummaryQuerySchema }),
  controller.summarizeTransactions,
);

transactionRoutes.get(
  "/category-suggestion",
  requireAuth,
  validate({ query: categorySuggestionQuerySchema }),
  controller.suggestCategory,
);

transactionRoutes.post(
  "/",
  requireAuth,
  validate({ body: createTransactionSchema }),
  controller.createTransaction,
);

transactionRoutes.get(
  "/:id",
  requireAuth,
  validate({ params: transactionParamsSchema }),
  controller.getTransaction,
);

transactionRoutes.put(
  "/:id",
  requireAuth,
  validate({ params: transactionParamsSchema, body: updateTransactionSchema }),
  controller.updateTransaction,
);

transactionRoutes.delete(
  "/:id",
  requireAuth,
  validate({ params: transactionParamsSchema }),
  controller.deleteTransaction,
);
