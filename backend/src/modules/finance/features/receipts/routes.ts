import { Router, type RequestHandler } from "express";
import { config } from "../../../../shared/config.ts";
import { AppError } from "../../../../shared/errors.ts";
import {
  confirmReceiptSchema,
  receiptParamsSchema,
  uploadReceiptSchema,
  listReceiptsQuerySchema,
} from "@keepitbalance/shared/receipts";
import { requireAuth } from "../../../auth/index.ts";
import { validate } from "../../../../shared/middleware/validate.ts";
import * as controller from "./controller.ts";

const requireProcessing: RequestHandler = (_req, _res, next) => {
  if (config.isProduction) {
    return next(new AppError(503, "SERVICE_UNAVAILABLE", "Receipt scanning is temporarily unavailable."));
  }
  next();
};

export const receiptRoutes = Router();
receiptRoutes.use(requireAuth);
receiptRoutes.get("/", validate({ query: listReceiptsQuerySchema }), controller.list);
receiptRoutes.post("/", requireProcessing, validate({ body: uploadReceiptSchema }), controller.upload);
receiptRoutes.get("/:id", validate({ params: receiptParamsSchema }), controller.get);
receiptRoutes.get("/:id/image", validate({ params: receiptParamsSchema }), controller.image);
receiptRoutes.post(
  "/:id/retry",
  requireProcessing,
  validate({ params: receiptParamsSchema }),
  controller.retry,
);
receiptRoutes.post(
  "/:id/confirm",
  validate({ params: receiptParamsSchema, body: confirmReceiptSchema }),
  controller.confirm,
);
