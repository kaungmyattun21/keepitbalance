import { changeCurrencySchema } from "@keepitbalance/shared/currency";
import { validate } from "../../../../shared/middleware/validate.ts";
import { Router } from "express";
import { requireAuth } from "../../shared/require-auth.ts";
import * as controller from "./controller.ts";

export const meRoutes = Router();

meRoutes.get("/", requireAuth, controller.getMe);
meRoutes.patch("/currency", requireAuth, validate({ body: changeCurrencySchema }), controller.changeCurrency);
