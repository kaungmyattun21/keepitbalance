import { isIP } from "node:net";
import { configure } from "@codegenie/serverless-express";
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2, Handler } from "aws-lambda";
import { app } from "../app.ts";

type ApiHandler = Handler<APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2>;
const serve: ApiHandler = configure({
  app,
  respondWithErrors: false,
});

export const handler: ApiHandler = (event, context, callback) => {
  const secret = process.env.CLOUDFRONT_ORIGIN_SECRET;
  if (secret) {
    // API Gateway normalizes header names. Only our distribution can assert the viewer IP.
    const ip = event.headers["x-viewer-ip"];
    if (event.headers["x-origin-secret"] !== secret || !ip || !isIP(ip)) {
      return Promise.resolve({
        statusCode: 403,
        headers: { "cache-control": "no-store" },
        body: "Forbidden",
      });
    }
    delete event.headers["x-origin-secret"];
    event.requestContext.http.sourceIp = ip;
  }
  return serve(event, context, callback);
};
