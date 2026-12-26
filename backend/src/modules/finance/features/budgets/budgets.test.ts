import { currentMonthIn } from "@keepitbalance/shared/dates";
import type { MonthlyBudgets } from "@keepitbalance/shared/finance";
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db.ts";
import { newAgent, signUp, testUser, type Agent } from "../../../../test/http.ts";

const otherUser = { ...testUser, name: "Other", email: "other@example.com" };

let agent: Agent;

function categoryOf(email: string, type: "INCOME" | "EXPENSE", name: string) {
  return prisma.category.findFirstOrThrow({ where: { user: { email }, type, name } });
}

async function spend(owner: Agent, categoryId: string, amount: string, date: string) {
  const response = await owner
    .post("/api/v1/transactions")
    .send({ type: "expense", amount, date, categoryId });
  expect(response.status).toBe(201);
}

async function saveBudgets(owner: Agent, budgets: { categoryId: string; amount: string }[]) {
  return owner.put("/api/v1/budgets").send({ month: "2026-09", budgets });
}

beforeEach(async () => {
  agent = newAgent();
  await signUp(agent);
});

describe("GET /api/v1/budgets", () => {
  it("returns an empty set for a new user, which means the setup screen should show", async () => {
    const response = await agent.get("/api/v1/budgets");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      month: currentMonthIn(testUser.timezone),
      totalBudget: "0.00",
      totalSpent: "0.00",
      outsideSpent: "0.00",
      totalExpense: "0.00",
      outside: [],
      groups: [],
    });
  });

  it("reports each budget's spending for the chosen month, sorted by category name", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");
    const eatingOut = await categoryOf(testUser.email, "EXPENSE", "Eating out");
    const transport = await categoryOf(testUser.email, "EXPENSE", "Transport");
    await saveBudgets(agent, [
      { categoryId: groceries.id, amount: "420" },
      { categoryId: eatingOut.id, amount: "100" },
    ]);
    await spend(agent, groceries.id, "389.80", "2026-09-03");
    await spend(agent, eatingOut.id, "60", "2026-09-10");
    await spend(agent, eatingOut.id, "52.5", "2026-09-30");
    await spend(agent, eatingOut.id, "999", "2026-10-01");
    await spend(agent, transport.id, "45", "2026-09-12");

    const response = await agent.get("/api/v1/budgets?month=2026-09");
    const body = response.body as MonthlyBudgets;

    expect(body).toMatchObject({
      month: "2026-09",
      totalBudget: "520.00",
      totalSpent: "502.30",
      outsideSpent: "45.00",
      totalExpense: "547.30",
      outside: [{ categoryId: transport.id, spent: "45.00" }],
    });
    expect(body.groups).toMatchObject([
      { group: { name: "Essentials" }, amount: "420.00", spent: "389.80", remaining: "30.20" },
      { group: { name: "Lifestyle" }, amount: "100.00", spent: "112.50", remaining: "-12.50" },
    ]);
    expect(
      body.groups
        .flatMap((group) => group.budgets)
        .sort((a, b) => a.category.name.localeCompare(b.category.name)),
    ).toEqual([
      {
        id: expect.any(String),
        singleMonth: false,
        category: {
          icon: null,
          groupId: eatingOut.groupId,
          id: eatingOut.id,
          name: "Eating out",
          type: "expense",
        },
        amount: "100.00",
        rollover: false,
        carried: "0.00",
        available: "100.00",
        spent: "112.50",
        remaining: "-12.50",
      },
      {
        id: expect.any(String),
        singleMonth: false,
        category: {
          icon: null,
          groupId: groceries.groupId,
          id: groceries.id,
          name: "Groceries",
          type: "expense",
        },
        amount: "420.00",
        rollover: false,
        carried: "0.00",
        available: "420.00",
        spent: "389.80",
        remaining: "30.20",
      },
    ]);
  });

  it("sums multiple category budgets within a group using exact decimals", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");
    const transport = await categoryOf(testUser.email, "EXPENSE", "Transport");
    await saveBudgets(agent, [
      { categoryId: groceries.id, amount: "0.10" },
      { categoryId: transport.id, amount: "0.20" },
    ]);
    await spend(agent, groceries.id, "0.15", "2026-09-01");
    const response = await agent.get("/api/v1/budgets?month=2026-09");
    expect(response.body).toMatchObject({
      totalBudget: "0.30",
      totalSpent: "0.15",
      groups: [
        {
          group: { name: "Essentials" },
          amount: "0.30",
          spent: "0.15",
          remaining: "0.15",
          budgets: [
            { category: { id: groceries.id }, remaining: "-0.05" },
            { category: { id: transport.id }, remaining: "0.20" },
          ],
        },
      ],
    });
  });

  it("never shows another user's budgets", async () => {
    const otherAgent = newAgent();
    await signUp(otherAgent, otherUser);
    const theirGroceries = await categoryOf(otherUser.email, "EXPENSE", "Groceries");
    await saveBudgets(otherAgent, [{ categoryId: theirGroceries.id, amount: "50" }]);

    const response = await agent.get("/api/v1/budgets");

    expect((response.body as MonthlyBudgets).groups.flatMap((group) => group.budgets)).toEqual([]);
  });

  it("validates the month and requires a session", async () => {
    expect((await agent.get("/api/v1/budgets?month=2026-13")).status).toBe(400);
    expect((await newAgent().get("/api/v1/budgets")).status).toBe(401);
  });
});

it("preserves history and recalculates positive rollover across a one-month change", async () => {
  const { id: categoryId } = await categoryOf(testUser.email, "EXPENSE", "Groceries");
  const write = (month: string, amount: string, scope = "future") =>
    agent
      .put("/api/v1/budgets")
      .send({ month, scope, budgets: [{ categoryId, amount, rollover: true }] })
      .expect(200);
  const read = async (month: string) =>
    (await agent.get("/api/v1/budgets").query({ month }).expect(200)).body as MonthlyBudgets;
  await write("2026-11", "100");
  await spend(agent, categoryId, "40.10", "2026-11-28");
  const december = await write("2026-12", "150", "month");
  expect(december.body).toMatchObject({ month: "2026-12", totalBudget: "209.90" });
  expect((await read("2027-01")).groups[0]?.budgets[0]).toMatchObject({
    amount: "100.00",
    carried: "209.90",
    available: "309.90",
  });
  await spend(agent, categoryId, "80", "2026-11-01");
  expect((await read("2027-01")).totalBudget).toBe("250.00");
  await write("2026-12", "80");
  expect((await read("2026-11")).totalBudget).toBe("100.00");
  expect((await read("2027-01")).totalBudget).toBe("160.00");
});

it("promotes only the requested one-month limit even when the amount is unchanged", async () => {
  const a = await categoryOf(testUser.email, "EXPENSE", "Groceries");
  const b = await categoryOf(testUser.email, "EXPENSE", "Transport");
  const limits = [a, b].map(({ id }) => ({ categoryId: id, amount: "100" }));
  await saveBudgets(agent, limits);
  const exceptions = limits.map((entry) => ({ ...entry, amount: "150" }));
  const month = "2026-12";
  await agent.put("/api/v1/budgets").send({ month, scope: "month", budgets: exceptions }).expect(200);
  const result = await agent
    .put("/api/v1/budgets")
    .send({
      month,
      scope: "future",
      budgets: [{ ...exceptions[0], promote: true }, exceptions[1]],
    })
    .expect(200);
  expect(result.body.totalBudget).toBe("300.00");
  const january = await agent.get("/api/v1/budgets?month=2027-01").expect(200);
  expect(january.body.totalBudget).toBe("250.00");
});

it("pauses a category for one month and lists its transactions outside the plan", async () => {
  const { id: categoryId } = await categoryOf(testUser.email, "EXPENSE", "Groceries");
  const other = await categoryOf(testUser.email, "EXPENSE", "Transport");
  await saveBudgets(agent, [{ categoryId, amount: "80" }]);
  await spend(agent, categoryId, "19.10", "2026-10-10");
  await spend(agent, other.id, "10", "2026-10-12");
  const response = await agent
    .put("/api/v1/budgets")
    .send({ month: "2026-10", scope: "month", budgets: [] })
    .expect(200);
  expect(response.body).toMatchObject({ groups: [], outsideSpent: "29.10", totalExpense: "29.10" });
  expect((await agent.get("/api/v1/budgets?month=2026-11")).body.totalBudget).toBe("80.00");
  const page = await agent.get("/api/v1/transactions").query({ month: "2026-10", categoryId }).expect(200);
  expect(page.body).toMatchObject({ total: 1, data: [{ category: { id: categoryId } }] });
});

describe("PUT /api/v1/budgets", () => {
  it("saves amounts as entered and returns the selected month", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");

    const response = await saveBudgets(agent, [{ categoryId: groceries.id, amount: "412.3" }]);

    expect(response.status).toBe(200);
    expect(response.body.month).toBe("2026-09");
    expect((response.body as MonthlyBudgets).groups.flatMap((group) => group.budgets)).toEqual([
      expect.objectContaining({ amount: "412.30", spent: "0.00" }),
    ]);
  });

  it("replaces the whole set: updates kept categories and removes left-out ones", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");
    const transport = await categoryOf(testUser.email, "EXPENSE", "Transport");
    const first = await saveBudgets(agent, [
      { categoryId: groceries.id, amount: "400" },
      { categoryId: transport.id, amount: "80" },
    ]);
    const groceriesBudgetId = (first.body as MonthlyBudgets).groups
      .flatMap((group) => group.budgets)
      .find((budget) => budget.category.id === groceries.id)?.id;

    const second = await saveBudgets(agent, [{ categoryId: groceries.id, amount: "450" }]);

    expect((second.body as MonthlyBudgets).groups.flatMap((group) => group.budgets)).toEqual([
      expect.objectContaining({ id: groceriesBudgetId, amount: "450.00" }),
    ]);
    expect(await prisma.budget.count()).toBe(1);
  });

  it("removes every budget when the list is empty", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");
    await saveBudgets(agent, [{ categoryId: groceries.id, amount: "400" }]);

    const response = await saveBudgets(agent, []);

    expect((response.body as MonthlyBudgets).groups.flatMap((group) => group.budgets)).toEqual([]);
    expect(await prisma.budget.count()).toBe(0);
  });

  it("rejects an income category and changes nothing", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");
    const salary = await categoryOf(testUser.email, "INCOME", "Salary");
    await saveBudgets(agent, [{ categoryId: groceries.id, amount: "400" }]);

    const response = await saveBudgets(agent, [
      { categoryId: groceries.id, amount: "999" },
      { categoryId: salary.id, amount: "100" },
    ]);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("CATEGORY_TYPE_MISMATCH");
    const [kept] = await prisma.budget.findMany();
    expect(kept?.amount?.toFixed(2)).toBe("400.00");
  });

  it("treats another user's category as not found", async () => {
    const otherAgent = newAgent();
    await signUp(otherAgent, otherUser);
    const theirs = await categoryOf(otherUser.email, "EXPENSE", "Groceries");

    const response = await saveBudgets(agent, [{ categoryId: theirs.id, amount: "100" }]);

    expect(response.status).toBe(404);
    expect(await prisma.budget.count()).toBe(0);
  });

  it("rejects the same category twice and invalid amounts", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");

    const duplicate = await saveBudgets(agent, [
      { categoryId: groceries.id, amount: "100" },
      { categoryId: groceries.id, amount: "200" },
    ]);
    const zero = await saveBudgets(agent, [{ categoryId: groceries.id, amount: "0" }]);

    expect(duplicate.status).toBe(400);
    expect(zero.status).toBe(400);
    expect(zero.body.error.details).toEqual([expect.objectContaining({ path: "budgets.0.amount" })]);
  });

  it("requires a session", async () => {
    expect((await newAgent().put("/api/v1/budgets").send({ budgets: [] })).status).toBe(401);
  });
});

describe("budget database rules", () => {
  it("only allows expense categories, even when writing to the database directly", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: testUser.email } });
    const salary = await categoryOf(testUser.email, "INCOME", "Salary");

    await expect(
      prisma.budget.create({ data: { userId: user.id, categoryId: salary.id, amount: "10" } }),
    ).rejects.toThrow();
    await expect(
      prisma.budget.create({
        data: { userId: user.id, categoryId: salary.id, type: "INCOME", amount: "10" },
      }),
    ).rejects.toThrow(/budgets_type_check/);
  });

  it("blocks deleting a category that has a budget", async () => {
    const groceries = await categoryOf(testUser.email, "EXPENSE", "Groceries");
    await saveBudgets(agent, [{ categoryId: groceries.id, amount: "100" }]);

    await expect(prisma.category.delete({ where: { id: groceries.id } })).rejects.toThrow();
  });
});
