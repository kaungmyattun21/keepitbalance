import { expect, it } from "vitest";
import { newAgent, signUp } from "../../../../test/http.ts";
import { prisma } from "../../../../shared/db.ts";

const endpoint = "/api/v1/me/currency";
it("validates currency changes and protects the setting from generic auth updates", async () => {
  const agent = newAgent();
  await agent.patch(endpoint).send({ currency: "USD", expectedCurrency: null }).expect(401);
  await signUp(agent);
  await agent.patch(endpoint).send({ currency: "ABC", expectedCurrency: null }).expect(400);
  await agent.patch(endpoint).send({ currency: "THB", expectedCurrency: null }).expect(200);
  await agent.patch(endpoint).send({ currency: "THB", expectedCurrency: null }).expect(200);
  await agent.patch(endpoint).send({ currency: "JPY", expectedCurrency: null }).expect(409);
  await agent.post("/api/v1/auth/update-user").send({ name: "Test", currency: "EUR" });
  expect((await agent.get("/api/v1/auth/get-session")).body.user.currency).toBe("THB");
});
it("checks existing fractions, concurrent changes and writes without converting history", async () => {
  const agent = newAgent();
  await signUp(agent);
  const category = await prisma.category.findFirstOrThrow({ where: { type: "EXPENSE" } });
  const record = { categoryId: category.id, amount: "1.25", type: "expense", date: "2026-11-01" };
  await agent.post("/api/v1/transactions").send(record).expect(201);
  const failed = await agent.patch(endpoint).send({ currency: "JPY", expectedCurrency: null }).expect(409);
  expect(failed.body.error.code).toBe("CURRENCY_PRECISION_CONFLICT");
  await agent.patch(endpoint).send({ currency: "MMK", expectedCurrency: null }).expect(200);
  await agent.patch(endpoint).send({ currency: "USD", expectedCurrency: "MMK" }).expect(409);
  expect((await prisma.transaction.findFirstOrThrow()).amount.toFixed(2)).toBe("1.25");
});
it("serializes selection against a first fractional write", async () => {
  const agent = newAgent();
  await signUp(agent);
  const category = await prisma.category.findFirstOrThrow({ where: { type: "EXPENSE" } });
  const [choice, write] = await Promise.all([
    agent.patch(endpoint).send({ currency: "JPY", expectedCurrency: null }),
    agent.put("/api/v1/budgets").send({ budgets: [{ categoryId: category.id, amount: "10.50" }] }),
  ]);
  expect([choice.status, write.status].sort()).toEqual([200, 409]);
  if (choice.status === 200) {
    await agent
      .put("/api/v1/budgets")
      .send({ expectedCurrency: "JPY", budgets: [{ categoryId: category.id, amount: "10.50" }] })
      .expect(400);
    expect(await prisma.budget.count()).toBe(0);
  }
});

it("rejects fractional bill payments and stale writes without advancing the schedule", async () => {
  const agent = newAgent();
  await signUp(agent);
  await agent.patch(endpoint).send({ currency: "JPY", expectedCurrency: null }).expect(200);
  const category = await prisma.category.findFirstOrThrow({ where: { type: "EXPENSE" } });
  const bill = {
    name: "Internet",
    amount: "2500.00",
    categoryId: category.id,
    frequency: "monthly",
    nextDueDate: "2026-12-01",
    expectedCurrency: "JPY",
  };
  await agent
    .post("/api/v1/bills")
    .send({ ...bill, expectedCurrency: "THB" })
    .expect(409);
  await agent
    .post("/api/v1/bills")
    .send({ ...bill, amount: "2500.25" })
    .expect(400);
  const { body } = await agent.post("/api/v1/bills").send(bill).expect(201);
  const payment = {
    amount: "2200.75",
    date: bill.nextDueDate,
    dueDate: bill.nextDueDate,
    updatedAt: body.updatedAt,
    expectedCurrency: "JPY",
  };
  await agent.post(`/api/v1/bills/${body.id}/payments`).send(payment).expect(400);
  expect(await prisma.transaction.count()).toBe(0);
  expect((await prisma.bill.findFirstOrThrow()).nextDueDate.toISOString().slice(0, 10)).toBe(
    bill.nextDueDate,
  );
  await agent
    .post(`/api/v1/bills/${body.id}/payments`)
    .send({ ...payment, amount: "2200.00" })
    .expect(201);
  expect((await prisma.transaction.findFirstOrThrow()).amount.toFixed(2)).toBe("2200.00");
});

it("flags fractional pending receipts and leaves their drafts intact", async () => {
  const agent = newAgent();
  await signUp(agent);
  const user = await prisma.user.findFirstOrThrow();
  const draft = { total: "250.50", date: null, merchant: null, warnings: [] };
  await prisma.receipt.create({
    data: { userId: user.id, contentHash: "a".repeat(64), draft, status: "needs_review" },
  });
  expect((await agent.get("/api/v1/me")).body.fractionalReceiptDrafts).toBe(1);
  await agent.patch(endpoint).send({ currency: "JPY", expectedCurrency: null }).expect(200);
  expect((await prisma.receipt.findFirstOrThrow()).draft).toEqual(draft);
});

it("corrects a migrated budget only with explicit approval and a successful JPY assignment", async () => {
  const agent = newAgent();
  await signUp(agent);
  const category = await prisma.category.findFirstOrThrow({ where: { type: "EXPENSE" } });
  const { id } = await prisma.budget.create({
    data: { userId: category.userId, categoryId: category.id, amount: "10.50" },
  });
  await agent.put("/api/v1/budgets").send({ month: "2026-12", budgets: [] }).expect(200);
  const profile = await agent.get("/api/v1/me").expect(200);
  expect(profile.body.fractionalBudgets).toEqual([
    { id, category: category.name, month: "0000-01", singleMonth: false, amount: "10.50" },
  ]);
  const choice = { currency: "JPY", expectedCurrency: null };
  await agent.patch(endpoint).send(choice).expect(409);
  const correction = { id, previousAmount: "10.50", amount: "10" };
  await agent
    .patch(endpoint)
    .send({ ...choice, budgetCorrections: [{ ...correction, previousAmount: "9.50" }] })
    .expect(409);
  const request = { ...choice, budgetCorrections: [correction] };
  const exception = await prisma.budget.create({
    data: {
      userId: category.userId,
      categoryId: category.id,
      amount: "12.10",
      month: "2025-01",
      singleMonth: true,
    },
  });
  await agent.patch(endpoint).send(request).expect(409);
  expect((await prisma.budget.findUniqueOrThrow({ where: { id } })).amount?.toFixed(2)).toBe("10.50");
  await agent
    .patch(endpoint)
    .send({
      ...choice,
      budgetCorrections: [correction, { id: exception.id, previousAmount: "12.10", amount: "12" }],
    })
    .expect(200);
  expect((await prisma.budget.findUniqueOrThrow({ where: { id } })).amount?.toFixed(2)).toBe("10.00");
});
