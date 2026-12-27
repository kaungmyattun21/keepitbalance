import { configure } from "@codegenie/serverless-express";
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { app } from "../app.ts";

export const handler = configure<APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2>({
  app,
  respondWithErrors: false,
});
