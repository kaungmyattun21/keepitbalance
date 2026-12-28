// Node 24. Writes two synthetic accounts to the selected portfolio database.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const runtime = process.argv[2] === "--local-image";
const origin = runtime ? "https://localhost" : process.argv[2];
assert(
  origin && new URL(origin).protocol === "https:" && new URL(origin).origin === origin,
  "Pass --local-image or an HTTPS portfolio origin without a trailing slash",
);
const fixture = JSON.parse(readFileSync(new URL("health.json", import.meta.url), "utf8"));

async function request(path, cookies = [], body, method = body ? "POST" : "GET") {
  const url = new URL("/api/v1" + path, origin);
  const headers = {
    origin,
    "content-type": "application/json",
    "x-forwarded-for": "198.51.100.11",
    "x-viewer-ip": "198.51.100.12",
    "x-keepitbalance-client-ip": "198.51.100.10",
  };
  const payload = body && JSON.stringify(body);
  let status, data, setCookies, cache, location;
  if (runtime) {
    const event = {
      ...fixture,
      rawPath: url.pathname,
      rawQueryString: url.search.slice(1),
      headers: { host: url.host, ...headers },
      cookies,
      body: payload,
      requestContext: { http: { ...fixture.requestContext.http, method, path: url.pathname } },
    };
    const result = await fetch("http://127.0.0.1:19002/2015-03-31/functions/function/invocations", {
      method: "POST",
      body: JSON.stringify(event),
    }).then((response) => response.json());
    status = result.statusCode;
    data = result.body;
    setCookies = result.cookies ?? [];
    cache = result.headers?.["cache-control"];
    location = result.headers?.location;
  } else {
    const response = await fetch(url, {
      headers: { ...headers, cookie: cookies.join("; ") },
      method,
      body: payload,
      redirect: "manual",
    });
    status = response.status;
    data = await response.text();
    setCookies = response.headers.getSetCookie();
    cache = response.headers.get("cache-control");
    location = response.headers.get("location");
    assert(!response.headers.get("age") || response.headers.get("age") === "0", "Cached API response");
  }
  return { status, data, setCookies, cache, location };
}

async function check(path, expected, cookies, body, method) {
  const response = await request(path, cookies, body, method);
  assert.equal(response.status, expected, `${path} expected ${expected}, got ${response.status}`);
  assert(response.cache?.includes("no-store"), `Missing no-store on ${path}`);
  return response.data && JSON.parse(response.data);
}

function session(response) {
  assert.equal(response.status, 200, "Authentication failed");
  assert(
    response.setCookies.some((cookie) => /session_token=.*;.*Secure/i.test(cookie)),
    "Missing secure cookie",
  );
  return response.setCookies.map((cookie) => cookie.split(";")[0]);
}

const credentials = { email: `smoke-${randomUUID()}@example.com`, password: randomBytes(24).toString("hex") };
const account = { name: "Release Check", timezone: "Asia/Yangon", ...credentials };
const profile = "/me";
assert.equal((await check("/health", 200)).status, "ok");
if (!runtime) {
  const nested = await fetch(origin + "/login");
  assert(nested.ok && (await nested.text()).includes('id="root"'), "SPA deep link failed");
}
const redirect = await request("/auth/callback/google?error=access_denied");
assert.equal(redirect.status, 302, "Provider error redirect lost");
assert.equal(new URL(redirect.location).origin, origin, "Redirect left the web origin");
assert.equal((await request("/auth/request-password-reset", [], {})).status, 404);
assert.equal((await request("/auth/send-verification-email", [], {})).status, 404);
const first = session(await request("/auth/sign-up/email", [], account));
if (process.argv.includes("--check-ip")) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log("In the Neon SQL Editor, check this synthetic session against your egress IP:");
    console.log(
      `SELECT ip_address FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email = '${account.email}';`,
    );
    const answer = await terminal.question(
      "Does it match your actual address, excluding both spoofed headers? [y/N] ",
    );
    assert.equal(answer.toLowerCase(), "y", "Client address check failed");
  } finally {
    terminal.close();
  }
}
const second = session(
  await request("/auth/sign-up/email", [], { ...account, email: `second-${randomUUID()}@example.com` }),
);
assert.equal((await check(profile, 200, first)).email, account.email);
assert((await check(profile, 200, second)).email !== account.email);
await check(profile, 401);
const categoryId = (await check("/categories", 200, first)).data.find((row) => row.type === "expense").id;
const month = "2026-09";
const transaction = await check("/transactions", 201, first, {
  categoryId,
  amount: "42.50",
  type: "expense",
  date: month + "-27",
});
await check("/budgets", 200, first, { month, budgets: [{ categoryId, amount: "120" }] }, "PUT");
await check("/transactions/" + transaction.id, 404, second);
await check("/receipts", 503, first, {});
const logout = await request("/auth/sign-out", first, {});
assert.equal(logout.status, 200);
assert(logout.setCookies.length > 1, "Sign-out must forward separate cookies");
await check(profile, 401, first);
const renewed = session(await request("/auth/sign-in/email", [], credentials));
assert.equal((await check("/budgets?month=" + month, 200, renewed)).totalBudget, "120.00");
assert.equal(
  (await check("/transactions?month=" + month + "&type=expense", 200, renewed)).data[0].id,
  transaction.id,
);
assert.equal((await check("/transactions?month=" + month + "&type=income", 200, renewed)).data.length, 0);
await check("/auth/sign-out", 200, renewed, {});
await check("/auth/sign-out", 200, second, {});
console.log(
  "Health, secure cookies, profile isolation, transaction, budget, filters, receipt gate and sign-out passed.",
);
