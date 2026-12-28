import { isIP } from "node:net";
import { configure } from "@codegenie/serverless-express";
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2, Context } from "aws-lambda";
import { app } from "../app.ts";

const serve = configure<APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2>({
  app,
  respondWithErrors: false,
});

// Lambda Node.js 24 rejects handlers that declare a third (callback) argument.
export async function handler(event: APIGatewayProxyEventV2, context: Context) {
  const secret = process.env.CLOUDFRONT_ORIGIN_SECRET;
  if (secret) {
    // API Gateway normalizes header names. Only our distribution can assert the viewer IP.
    const ip = event.headers["x-viewer-ip"];
    if (event.headers["x-origin-secret"] !== secret || !ip || !isIP(ip)) {
      const forbidden: APIGatewayProxyStructuredResultV2 = {
        statusCode: 403,
        headers: { "cache-control": "no-store" },
        body: "Forbidden",
      };
      return forbidden;
    }
    delete event.headers["x-origin-secret"];
    event.requestContext.http.sourceIp = ip;
  }
  return serve(event, context, () => {});
}
