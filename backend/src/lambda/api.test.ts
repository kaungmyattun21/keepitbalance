import type { APIGatewayProxyEventV2, Context } from "aws-lambda";
import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { prisma } from "../shared/db.ts";
import { newAgent, signUp, testUser, WEB_ORIGIN } from "../test/http.ts";
import { handler } from "./api.ts";

afterEach(() => vi.unstubAllEnvs());

it("exports a promise handler without the callback parameter rejected by Lambda Node.js 24", () => {
  expect(handler.length).toBeLessThan(3);
});

async function invoke(
  url: string,
  cookies: string[] = [],
  body?: object,
  headers: Record<string, string> = {},
) {
  const [rawPath = "", rawQueryString = ""] = url.split("?");
  const routeKey = "ANY /api/v1/{proxy+}";
  const event: APIGatewayProxyEventV2 = {
    version: "2.0",
    routeKey,
    rawPath,
    rawQueryString,
    cookies,
    headers: {
      host: "localhost:3000",
      origin: WEB_ORIGIN,
      "content-type": "application/json",
      "x-forwarded-for": "198.51.100.11",
      ...headers,
      "x-keepitbalance-client-ip": "198.51.100.10",
    },
    requestContext: {
      accountId: "000000000000",
      apiId: "local",
      domainName: "localhost",
      domainPrefix: "localhost",
      http: {
        method: body ? "POST" : "GET",
        path: rawPath,
        protocol: "HTTP/1.1",
        sourceIp: "192.0.2.1",
        userAgent: "vitest",
      },
      requestId: "test",
      routeKey,
      stage: "$default",
      time: new Date().toISOString(),
      timeEpoch: Date.now(),
    },
    body: body && JSON.stringify(body),
    isBase64Encoded: false,
  };
  const response = await handler(event, {} as Context);
  if (!response) throw new Error("Missing Lambda response");
  return response;
}

it("accepts the viewer address only from the configured distribution", async () => {
  const secret = "a".repeat(64);
  vi.stubEnv("CLOUDFRONT_ORIGIN_SECRET", secret);
  const path = "/api/v1/health";
  const viewer = { "x-viewer-ip": "203.0.113.4" };
  expect((await invoke(path, [], undefined, viewer)).statusCode).toBe(403);
  expect((await invoke(path, [], undefined, { ...viewer, "x-origin-secret": "wrong" })).statusCode).toBe(403);
  const origin = { "x-origin-secret": secret };
  expect((await invoke(path, [], undefined, { ...origin, "x-viewer-ip": "invalid" })).statusCode).toBe(403);
  const signup = await invoke("/api/v1/auth/sign-up/email", [], testUser, { ...origin, ...viewer });
  expect(signup.statusCode).toBe(200);
  const session = await prisma.session.findFirstOrThrow();
  expect(session.ipAddress).toBe(viewer["x-viewer-ip"]);
});

it("keeps a session across HTTP API v2 requests and forwards the query and sign-out cookies", async () => {
  expect(await invoke("/api/v1/health")).toMatchObject({ statusCode: 200 });
  await signUp(newAgent());
  const login = await invoke("/api/v1/auth/sign-in/email", [], {
    email: testUser.email,
    password: testUser.password,
  });
  expect(login.statusCode).toBe(200);
  expect(login.headers?.["cache-control"]).toBe("private, no-store");
  const latest = await prisma.session.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
  expect(latest.ipAddress).toBe("192.0.2.1");
  const cookies = login.cookies!.map((value) => value.split(";")[0]!);
  const profile = await invoke("/api/v1/me", cookies);
  expect(profile.statusCode).toBe(200);
  expect(profile.headers?.["cache-control"]).toBe("private, no-store");
  expect((await invoke("/api/v1/me")).statusCode).toBe(401);
  const categories = await invoke("/api/v1/categories", cookies);
  const category = JSON.parse(categories.body!).data.find((row: { type: string }) => row.type === "expense");
  const created = await invoke("/api/v1/transactions", cookies, {
    type: "expense",
    date: "2026-09-27",
    amount: "42.50",
    categoryId: category.id,
  });
  expect(created.statusCode).toBe(201);
  const list = await invoke("/api/v1/transactions?month=2026-09&type=expense", cookies);
  expect(JSON.parse(list.body!).data).toMatchObject([{ id: JSON.parse(created.body!).id }]);
  const logout = await invoke("/api/v1/auth/sign-out", cookies, {});
  expect(logout.statusCode).toBe(200);
  expect(logout.cookies!.length).toBeGreaterThan(1);
  expect((await invoke("/api/v1/me", cookies)).statusCode).toBe(401);
});

it("round-trips a synthetic PNG as a binary HTTP API response", async () => {
  const signup = await invoke("/api/v1/auth/sign-up/email", [], testUser);
  const cookies = signup.cookies!.map((value) => value.split(";")[0]!);
  const image = await sharp({ create: { width: 100, height: 100, channels: 3, background: "white" } })
    .png()
    .toBuffer();
  const data = image.toString("base64");
  const upload = await invoke("/api/v1/receipts", cookies, { contentType: "image/png", data });
  expect(upload.statusCode).toBe(202);
  const response = await invoke(`/api/v1/receipts/${JSON.parse(upload.body!).data.id}/image`, cookies);
  expect(response).toMatchObject({ statusCode: 200, isBase64Encoded: true, body: data });
});
