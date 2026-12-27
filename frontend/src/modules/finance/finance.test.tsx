// @vitest-environment jsdom
import type { Bill, Budget, Category, MonthlyBudgets, Transaction } from "@keepitbalance/shared/finance";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, type RouteObject } from "react-router";
import { RouterProvider } from "react-router/dom";
import { Toaster } from "sonner";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { requireSession } from "@/modules/auth";
import { currentMonthIn, shiftMonth, todayIn } from "@keepitbalance/shared/dates";
import { formatMonth } from "@/shared/lib/format";
import { queryClient } from "@/shared/lib/query-client";
import { createFetchMock, json } from "@/shared/test/fetch-mock";
import { sessionFixture } from "@/shared/test/session-fixture";
import { financeRoute, lazyTransactionsPage } from "./index.ts";

const groceries: Category = {
  icon: null,
  id: "11111111-1111-4111-8111-111111111111",
  groupId: "44444444-4444-4444-8444-444444444444",
  name: "Groceries",
  type: "expense",
};
const transport: Category = {
  icon: null,
  id: "22222222-2222-4222-8222-222222222222",
  groupId: "44444444-4444-4444-8444-444444444444",
  name: "Transport",
  type: "expense",
};
const salary: Category = {
  icon: null,
  id: "33333333-3333-4333-8333-333333333333",
  name: "Salary",
  type: "income",
  groupId: "55555555-5555-4555-8555-555555555555",
};

const routes: RouteObject[] = [
  {
    path: "/",
    middleware: [requireSession],
    children: [financeRoute],
  },
  { path: "/login", Component: () => <h1>Log in</h1> },
];

const server = createFetchMock();

function renderFinance(path = "/transactions") {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>,
  );
}

async function fillValidExpense() {
  await userEvent.type(await screen.findByLabelText("Amount"), "42.5");
  await chooseOption(screen.getByLabelText("Category"), "Groceries");
}

const submit = () => userEvent.click(screen.getByRole("button", { name: "Add transaction" }));

async function chooseOption(trigger: HTMLElement, label: string) {
  await userEvent.click(trigger);
  await userEvent.click(await screen.findByRole("option", { name: label }));
}

async function optionNames() {
  await userEvent.click(screen.getByLabelText("Category"));
  const names = screen.getAllByRole("option").map((option) => option.textContent);
  await userEvent.keyboard("{Escape}");
  return names;
}

const thisMonth = currentMonthIn("Asia/Yangon");

function transactionFixture(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    type: "expense",
    amount: "42.50",
    date: `${thisMonth}-05`,
    note: "Weekly shop",
    category: groceries,
    receipt: null,
    createdAt: "2026-10-05T08:00:00.000Z",
    updatedAt: "2026-10-05T08:00:00.000Z",
    ...overrides,
  };
}

let storedTransactions: Transaction[];
let storedBudgets: Budget[];

function monthlyBudgetsResponse(month: string): MonthlyBudgets {
  return {
    month,
    totalBudget: "0.00",
    totalSpent: "0.00",
    outside: [],
    outsideSpent: "0.00",
    totalExpense: "0.00",
    groups: storedBudgets.length
      ? [
          {
            group: { id: groceries.groupId, name: "Essentials" },
            amount: "0.00",
            spent: "0.00",
            remaining: "0.00",
            budgets: storedBudgets,
          },
        ]
      : [],
  };
}

function budgetFixture(category: Category, amount: string, spent: string): Budget {
  const remainingCents = Math.round((Number(amount) - Number(spent)) * 100);
  const remaining = `${remainingCents < 0 ? "-" : ""}${(Math.abs(remainingCents) / 100).toFixed(2)}`;
  return {
    id: `budget-${category.id}`,
    category,
    amount,
    spent,
    remaining,
    singleMonth: false,
    rollover: false,
    available: amount,
    carried: "0.00",
  };
}

const requestedMonths = () =>
  server.calls("GET /api/v1/transactions").map((request) => new URL(request.url).searchParams.get("month"));

beforeAll(async () => {
  // Load route code before interaction tests so module transformation is outside DOM wait timeouts.
  await lazyTransactionsPage();
  // Radix dialogs rely on browser APIs jsdom doesn't implement.
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.releasePointerCapture = vi.fn();
});

beforeEach(() => {
  storedTransactions = [];
  storedBudgets = [];
  vi.stubGlobal("fetch", server.fetch);
  server.on("GET /api/v1/auth/get-session", () => json(200, sessionFixture()));
  server.on("GET /api/v1/category-groups", () =>
    json(200, {
      data: [
        { id: groceries.groupId, name: "Essentials", type: "expense", categories: [groceries, transport] },
        { id: salary.groupId, name: "Income", type: "income", categories: [salary] },
      ],
    }),
  );
  server.on("GET /api/v1/bills", () => json(200, { data: [] }));
  server.on("GET /api/v1/receipts", () =>
    json(200, { data: [], page: 1, pageSize: 5, total: 0, totalPages: 0 }),
  );
  server.on("GET /api/v1/categories", () => json(200, { data: [salary, groceries, transport] }));
  server.on("GET /api/v1/transactions", () =>
    json(200, {
      data: storedTransactions,
      page: 1,
      pageSize: 20,
      total: storedTransactions.length,
      totalPages: 1,
    }),
  );
  server.on("GET /api/v1/budgets", (request) =>
    json(200, monthlyBudgetsResponse(new URL(request.url).searchParams.get("month") ?? thisMonth)),
  );
  server.on("GET /api/v1/transactions/summary", (request) =>
    json(200, {
      month: new URL(request.url).searchParams.get("month"),
      totalIncome: "0.00",
      totalExpense: "0.00",
      net: "0.00",
      byCategory: [],
    }),
  );
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  server.reset();
  vi.unstubAllGlobals();
});

it("mounts only the mobile filters on phones and preserves a desktop draft across resizes", async () => {
  let width = 24;
  const viewport = new EventTarget();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query === "(width < 40rem)" ? width < 40 : query === "(width < 48rem)" && width < 48;
    },
    addEventListener: viewport.addEventListener.bind(viewport),
    removeEventListener: viewport.removeEventListener.bind(viewport),
  }));
  function resize(rem: number) {
    width = rem;
    act(() => {
      viewport.dispatchEvent(new Event("change"));
    });
  }

  renderFinance();
  await screen.findByRole("button", { name: "All categories" });
  expect(screen.queryByRole("combobox", { name: "Filter by category" })).toBeNull();
  expect(screen.queryByRole("region", { name: "Add transaction" })).toBeNull();

  resize(40);
  expect(screen.getByRole("combobox", { name: "Filter by category" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "All categories" })).toBeNull();
  expect(screen.queryByRole("region", { name: "Add transaction" })).toBeNull();

  resize(48);
  await userEvent.type(screen.getByLabelText("Amount"), "42");
  resize(24);
  resize(48);
  expect((screen.getByLabelText("Amount") as HTMLInputElement).value).toBe("42");
});

describe("add transaction form", () => {
  it("offers only the categories of the chosen type", async () => {
    renderFinance();
    await screen.findByLabelText("Category");

    expect(await optionNames()).toEqual(["Groceries", "Transport"]);
    await chooseOption(screen.getByLabelText("Category"), "Groceries");

    await userEvent.click(screen.getByRole("radio", { name: "Income" }));

    expect(await optionNames()).toEqual(["Salary"]);
    expect(screen.getByLabelText("Category").textContent).toBe("Choose a category");
  });

  it("defaults the date to today in the user's timezone", async () => {
    renderFinance();

    expect(((await screen.findByLabelText("Date")) as HTMLInputElement).value).toBe(todayIn("Asia/Yangon"));
  });

  it("validates with the shared schema before sending anything", async () => {
    renderFinance();
    await screen.findByLabelText("Amount");

    await submit();

    expect(await screen.findByText("Enter an amount like 12.50.")).toBeTruthy();
    expect(screen.getByText("Choose a category.")).toBeTruthy();
    expect(server.calls("POST /api/v1/transactions")).toHaveLength(0);
  });

  it("sends the normalized values, confirms, and clears the amount for the next entry", async () => {
    server.on("POST /api/v1/transactions", async (request) => {
      const body = (await request.json()) as Record<string, string>;
      return json(201, {
        id: "t-1",
        ...body,
        note: body.note ?? null,
        category: groceries,
        receipt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });
    renderFinance();
    await fillValidExpense();
    await userEvent.type(screen.getByLabelText("Note"), "  Weekly shop  ");

    await submit();

    expect((await screen.findByText(/Expense of .*added to Groceries/)).textContent).toBe(
      "Expense of 42.50 added to Groceries.",
    );
    const [request] = server.calls("POST /api/v1/transactions");
    expect(await request!.json()).toEqual({
      type: "expense",
      amount: "42.50",
      date: todayIn("Asia/Yangon"),
      categoryId: groceries.id,
      note: "Weekly shop",
    });
    expect((screen.getByLabelText("Amount") as HTMLInputElement).value).toBe("");
    expect(screen.getByLabelText("Category").textContent).toBe("Groceries");
  });

  it("shows the server's validation messages next to the fields", async () => {
    server.on("POST /api/v1/transactions", () =>
      json(400, {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request",
          details: [{ location: "body", path: "amount", message: "Amount is too large." }],
        },
      }),
    );
    renderFinance();
    await fillValidExpense();

    await submit();

    expect(await screen.findByText("Amount is too large.")).toBeTruthy();
    expect(screen.getByLabelText("Amount").getAttribute("aria-invalid")).toBe("true");
  });

  it("explains a category that no longer exists and reloads the list", async () => {
    server.on("POST /api/v1/transactions", () =>
      json(404, { error: { code: "NOT_FOUND", message: "Category not found" } }),
    );
    renderFinance();
    await fillValidExpense();

    await submit();

    expect(await screen.findByText("This category no longer exists. Choose another one.")).toBeTruthy();
    await waitFor(() => expect(server.calls("GET /api/v1/categories")).toHaveLength(2));
  });

  it("shows other failures above the form", async () => {
    server.on("POST /api/v1/transactions", () => {
      throw new TypeError("Failed to fetch");
    });
    renderFinance();
    await fillValidExpense();

    await submit();

    expect(
      await screen.findByText("Can't reach the server. Check your connection and try again."),
    ).toBeTruthy();
  });
});

describe("transaction list", () => {
  it("distinguishes identical amounts and categories by note on every row action", async () => {
    storedTransactions = [
      transactionFixture({ note: "  Weekly shop  " }),
      transactionFixture({ id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", note: "Dinner ingredients" }),
    ];
    renderFinance();

    const list = within(await screen.findByRole("region", { name: "Transactions" }));
    for (const action of ["View", "Edit", "Delete"]) {
      for (const note of ["Weekly shop", "Dinner ingredients"]) {
        expect(
          list.getByRole("button", { name: new RegExp(`^${action} Groceries, .*, ${note}$`) }),
        ).toBeTruthy();
      }
    }
  });

  it("shows this month's transactions in the user's timezone", async () => {
    storedTransactions = [
      transactionFixture(),
      transactionFixture({
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        type: "income",
        amount: "2500.00",
        category: salary,
        note: null,
      }),
    ];
    renderFinance();

    const list = within(await screen.findByRole("region", { name: "Transactions" }));
    expect(list.getByText("2 transactions")).toBeTruthy();
    expect(list.getByText("Groceries")).toBeTruthy();
    expect(list.getByText("Expense")).toBeTruthy();
    expect(list.getByText("Income")).toBeTruthy();
    expect(requestedMonths()).toEqual([thisMonth]);
    expect(new URL(server.calls("GET /api/v1/transactions")[0]!.url).searchParams.get("pageSize")).toBe("20");
  });

  it("groups transactions in separate daily cards with a net amount for each date", async () => {
    storedTransactions = [
      transactionFixture({ type: "income", amount: "50.00", category: salary }),
      transactionFixture({ id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" }),
      transactionFixture({
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        date: `${thisMonth}-04`,
        amount: "10.00",
      }),
    ];
    renderFinance();

    const activity = within(await screen.findByRole("region", { name: "Transactions" }));
    const lists = activity.getAllByRole("list");
    expect(lists).toHaveLength(2);
    expect(within(lists[0]!).getAllByRole("listitem")).toHaveLength(2);
    expect(within(lists[1]!).getAllByRole("listitem")).toHaveLength(1);
    expect(activity.getByText("+7.50")).toBeTruthy();
    expect(activity.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });

  it("shows totals for the selected month even when the activity page is empty", async () => {
    server.on("GET /api/v1/transactions/summary", (request) => {
      const month = new URL(request.url).searchParams.get("month");
      const current = month === thisMonth;
      return json(200, {
        month,
        totalIncome: "100.00",
        totalExpense: current ? "125.50" : "30.00",
        net: current ? "-25.50" : "70.00",
        byCategory: [],
      });
    });
    renderFinance();

    expect(await screen.findByText("-25.50")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(await screen.findByText("+70.00")).toBeTruthy();
  });

  it("says so when a month is empty and switches months", async () => {
    renderFinance();
    expect(await screen.findByText(`No transactions in ${formatMonth(thisMonth)} yet.`)).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Previous month" }));

    const previousMonth = shiftMonth(thisMonth, -1);
    expect(await screen.findByText(`No transactions in ${formatMonth(previousMonth)} yet.`)).toBeTruthy();
    expect(requestedMonths()).toContain(previousMonth);
  });

  it("edits a transaction in a dialog and refreshes the list", async () => {
    storedTransactions = [transactionFixture()];
    server.on("PUT /api/v1/transactions/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", async (request) => {
      const body = (await request.json()) as { amount: string; note?: string };
      storedTransactions = [transactionFixture({ amount: body.amount, note: body.note ?? null })];
      return json(200, storedTransactions[0]);
    });
    renderFinance();

    await userEvent.click(await screen.findByRole("button", { name: /^Edit Groceries, 42\.50/ }));
    const dialog = within(await screen.findByRole("dialog", { name: "Edit transaction" }));
    expect((dialog.getByLabelText("Note") as HTMLTextAreaElement).value).toBe("Weekly shop");
    await userEvent.clear(dialog.getByLabelText("Amount"));
    await userEvent.type(dialog.getByLabelText("Amount"), "50");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    expect((await screen.findByText(/Expense of .*updated/)).textContent).toBe("Expense of 50.00 updated.");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const [request] = server.calls("PUT /api/v1/transactions/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    expect(await request!.json()).toEqual({
      type: "expense",
      amount: "50.00",
      date: `${thisMonth}-05`,
      categoryId: groceries.id,
      note: "Weekly shop",
    });
    expect(await screen.findByRole("button", { name: /^Edit Groceries, 50\.00/ })).toBeTruthy();
  });

  it("asks before deleting, then removes the transaction", async () => {
    storedTransactions = [transactionFixture()];
    server.on("DELETE /api/v1/transactions/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", () => {
      storedTransactions = [];
      return new Response(null, { status: 204 });
    });
    renderFinance();

    await userEvent.click(await screen.findByRole("button", { name: /^Delete Groceries, 42\.50/ }));
    const confirmation = within(await screen.findByRole("alertdialog", { name: "Delete this transaction?" }));
    await userEvent.click(confirmation.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Transaction deleted.")).toBeTruthy();
    expect(await screen.findByText(`No transactions in ${formatMonth(thisMonth)} yet.`)).toBeTruthy();
    expect(server.calls("DELETE /api/v1/transactions/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")).toHaveLength(1);
  });
});

describe("finance sections", () => {
  it("opens finance pages from overview cards and preserves the selected month", async () => {
    renderFinance("/?month=2026-09");
    const shortcuts = within(await screen.findByRole("navigation", { name: "Finance shortcuts" }));
    expect(shortcuts.getByRole("link", { name: "Transactions" }).getAttribute("href")).toBe(
      "/transactions?month=2026-09",
    );
    expect(shortcuts.getByRole("link", { name: "Budgets" }).getAttribute("href")).toBe(
      "/budgets?month=2026-09",
    );
    expect(shortcuts.getByRole("link", { name: "Bills" }).getAttribute("href")).toBe("/bills");
    await userEvent.click(shortcuts.getByRole("link", { name: "Transactions" }));
    expect(await screen.findByRole("region", { name: "Transactions" })).toBeTruthy();
    const back = await screen.findByRole("link", { name: "Finance overview" });
    expect(back.getAttribute("href")).toBe("/?month=2026-09");
    await userEvent.click(back);
    expect(await screen.findByRole("region", { name: "Monthly balance" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Finance shortcuts" })).toBeTruthy();
  });

  it("opens on the overview with this month's totals and category breakdown", async () => {
    server.on("GET /api/v1/transactions/summary", () =>
      json(200, {
        month: thisMonth,
        totalIncome: "3000.00",
        totalExpense: "3250.50",
        net: "-250.50",
        byCategory: [
          { categoryId: groceries.id, name: "Groceries", icon: null, type: "expense", total: "3000.00" },
          { categoryId: salary.id, name: "Salary", icon: null, type: "income", total: "3000.00" },
          { categoryId: transport.id, name: "Transport", icon: null, type: "expense", total: "250.50" },
        ],
      }),
    );
    renderFinance("/");

    expect(await screen.findByRole("heading", { name: `${formatMonth(thisMonth)} overview` })).toBeTruthy();
    const hero = within(screen.getByRole("region", { name: "Monthly balance" }));
    expect(hero.getByText("Net this month")).toBeTruthy();
    expect(hero.getByText("−250.50", { selector: ".sr-only" })).toBeTruthy();
    expect(hero.getByRole("link", { name: "Set budget" }).getAttribute("href")).toBe(
      `/budgets?month=${thisMonth}`,
    );

    const spending = within(screen.getByRole("region", { name: "Spending by category" }));
    expect(spending.getByText("Groceries")).toBeTruthy();
    expect(spending.getByText("92%")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Income by category" })).toBeNull();
    await waitFor(() => expect(document.title).toBe("Finance overview · KeepItBalance"));
  });

  it("lists overdue and soon-due bills and warns when they exceed the budget left", async () => {
    const today = todayIn("Asia/Yangon");
    const bill = (id: string, name: string, amount: string, nextDueDate: string): Bill => ({
      id,
      name,
      amount,
      category: groceries,
      frequency: "monthly",
      nextDueDate,
      lastPaidDate: null,
      updatedAt: "2026-10-29T08:00:00.000Z",
    });
    server.on("GET /api/v1/bills", () =>
      json(200, {
        data: [
          bill("77777777-7777-4777-8777-777777777777", "Rent", "900.00", today),
          bill("88888888-8888-4888-8888-888888888888", "Internet", "42.50", "2020-01-01"),
          bill("99999999-9999-4999-8999-999999999999", "Insurance", "300.00", "2099-01-01"),
        ],
      }),
    );
    server.on("GET /api/v1/budgets", () =>
      json(200, { ...monthlyBudgetsResponse(thisMonth), totalBudget: "1000.00", totalSpent: "400.00" }),
    );
    renderFinance("/");

    const upcoming = within(await screen.findByRole("region", { name: "Upcoming bills" }));
    expect(upcoming.getAllByRole("listitem").map((item) => item.querySelector("p")?.textContent)).toEqual([
      "Internet",
      "Rent",
    ]);
    expect(upcoming.getByText("Due today")).toBeTruthy();
    expect(upcoming.getByText(/days overdue/)).toBeTruthy();
    expect(upcoming.getByText("More than what's left in this month's budget.")).toBeTruthy();
    expect(upcoming.getByRole("link", { name: "All bills" }).getAttribute("href")).toBe("/bills");
    const hero = within(screen.getByRole("region", { name: "Monthly balance" }));
    expect(hero.getByText(/a day for the \d+ days left|left to spend today/)).toBeTruthy();
  });

  it("invites adding bills when none exist", async () => {
    renderFinance("/");
    const upcoming = within(await screen.findByRole("region", { name: "Upcoming bills" }));
    expect(upcoming.getByText("No recurring bills yet.")).toBeTruthy();
    expect(upcoming.getByRole("link", { name: "Add a bill" }).getAttribute("href")).toBe("/bills");
    expect(screen.getByRole("link", { name: "Record transaction" }).getAttribute("href")).toBe(
      `/transactions?month=${thisMonth}`,
    );
  });
});

describe("budgets", () => {
  async function openBudgetForm() {
    await userEvent.click(await screen.findByRole("button", { name: "Manage budgets" }));
    return within(await screen.findByRole("form", { name: "Manage budgets" }));
  }

  it("starts with the selected month's income and subtracts spending once before limits are saved", async () => {
    server.on("GET /api/v1/transactions/summary", (request) =>
      json(200, {
        month: new URL(request.url).searchParams.get("month"),
        totalIncome: "1250.75",
        totalExpense: "200.50",
        net: "1050.25",
        byCategory: [],
      }),
    );
    server.on("GET /api/v1/budgets", () =>
      json(200, { ...monthlyBudgetsResponse("2026-09"), totalExpense: "200.50", outsideSpent: "200.50" }),
    );
    renderFinance("/budgets?month=2026-09");
    const form = await openBudgetForm();
    expect(form.getByText("1,250.75 unallocated")).toBeTruthy();
    await userEvent.type(form.getByLabelText("Monthly budget for Groceries"), "400.25");
    expect(form.getByText("850.50 unallocated")).toBeTruthy();
    await userEvent.click(form.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Monthly budget").nextElementSibling?.textContent).toBe("1,250.75");
    expect(screen.getByText("1,050.25")).toBeTruthy();
    expect(new URL(server.calls("GET /api/v1/transactions/summary")[0]!.url).searchParams.get("month")).toBe(
      "2026-09",
    );
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
  });

  it("updates the monthly budget from income even with a 0.10 category limit", async () => {
    storedBudgets = [budgetFixture(groceries, "0.10", "0.00")];
    let income = "0.00";
    server.on("GET /api/v1/transactions/summary", () =>
      json(200, { month: thisMonth, totalIncome: income, totalExpense: "25.00", byCategory: [] }),
    );
    server.on("GET /api/v1/budgets", () =>
      json(200, {
        ...monthlyBudgetsResponse(thisMonth),
        totalBudget: "0.10",
        totalExpense: "25.00",
        outsideSpent: "25.00",
      }),
    );
    renderFinance("/budgets");
    const budget = await screen.findByText("Monthly budget");
    expect(budget.nextElementSibling?.textContent).toBe("0.00");
    const monthlySlider = screen.getByRole("slider", { name: "Monthly budget slider" }) as HTMLInputElement;
    expect(monthlySlider.value).toBe("0");
    expect(monthlySlider.max).toBe("0");
    expect(monthlySlider.disabled).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Groceries" }));
    const groceriesSlider = screen.getByRole("slider", {
      name: "Groceries budget slider",
    }) as HTMLInputElement;
    expect(groceriesSlider.disabled).toBe(true);
    expect(groceriesSlider.max).toBe("0");
    expect(
      (screen.getByRole("button", { name: "Increase Groceries budget" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    income = "25.00";
    await queryClient.invalidateQueries({ queryKey: ["finance", "transactions"] });
    await waitFor(() => expect(budget.nextElementSibling?.textContent).toBe("25.00"));
    expect(monthlySlider.disabled).toBe(true);
    income = "950.75";
    await queryClient.invalidateQueries({ queryKey: ["finance", "transactions"] });
    await waitFor(() => expect(budget.nextElementSibling?.textContent).toBe("950.75"));
    expect(screen.getByText("Budget balance").nextElementSibling?.textContent).toBe("925.75");
    expect(screen.getByText(/allocated to categories/).textContent).toBe("0.10 allocated to categories");
    expect(monthlySlider.value).toBe("925.75");
    expect(monthlySlider.max).toBe("925.75");
    const increaseBudget = screen.getByRole("button", {
      name: "Increase Monthly budget",
    }) as HTMLButtonElement;
    expect(increaseBudget.disabled).toBe(true);
    fireEvent.change(monthlySlider, { target: { value: "920" } });
    await userEvent.click(increaseBudget);
    expect(monthlySlider.value).toBe("925.75");
    income = "825.00";
    await queryClient.invalidateQueries({ queryKey: ["finance", "transactions"] });
    await waitFor(() => expect(monthlySlider.value).toBe("800"));
    expect(screen.getByText(/allocated to categories/).textContent).toBe("800.00 allocated to categories");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(monthlySlider.value).toBe("800");
    expect(screen.getByText(/allocated to categories/).textContent).toBe("0.10 allocated to categories");
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
  });

  it("uses the remaining monthly income for each card's range and adjustment buttons", async () => {
    mockMonthlyIncome();
    storedBudgets = [budgetFixture(groceries, "0.10", "0.00"), budgetFixture(transport, "0.30", "0.00")];
    server.on("GET /api/v1/budgets", () =>
      json(200, { ...monthlyBudgetsResponse(thisMonth), totalExpense: "29.25" }),
    );
    renderFinance("/budgets");
    for (const categoryName of ["Groceries", "Transport"]) {
      await userEvent.click(await screen.findByRole("button", { name: categoryName }));
      const slider = screen.getByRole("slider", {
        name: categoryName + " budget slider",
      }) as HTMLInputElement;
      expect(slider.max).toBe("170.75");
      fireEvent.change(slider, { target: { value: "169.50" } });
      const increase = screen.getByRole("button", {
        name: "Increase " + categoryName + " budget",
      }) as HTMLButtonElement;
      await userEvent.click(increase);
      expect(slider.value).toBe("170.75");
      expect(increase.disabled).toBe(true);
      await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    }
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
  });

  it("shows expense cards immediately and keeps bulk editing inline", async () => {
    renderFinance("/budgets");
    expect(await screen.findByRole("button", { name: "Groceries" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Transport" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Salary" })).toBeNull();
    expect(screen.getAllByText("No limit")).toHaveLength(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
    const form = await openBudgetForm();

    expect(form.getByRole("checkbox", { name: "Groceries" })).toBeTruthy();
    expect(form.getByRole("checkbox", { name: "Transport" })).toBeTruthy();
    expect(form.queryByRole("checkbox", { name: "Salary" })).toBeNull();
    expect(form.getByText("No categories selected.")).toBeTruthy();
  });

  it("selects a category when its amount is typed, totals exactly, and saves as entered", async () => {
    server.on("PUT /api/v1/budgets", async (request) => {
      const { budgets } = (await request.json()) as { budgets: { categoryId: string; amount: string }[] };
      storedBudgets = budgets.map((entry) =>
        budgetFixture(entry.categoryId === groceries.id ? groceries : transport, entry.amount, "0.00"),
      );
      return json(200, monthlyBudgetsResponse(thisMonth));
    });
    renderFinance("/budgets");
    const form = await openBudgetForm();

    await userEvent.type(form.getByLabelText("Monthly budget for Groceries"), "412.3");
    await userEvent.type(form.getByLabelText("Monthly budget for Transport"), "0.2");

    expect((form.getByRole("checkbox", { name: "Groceries" }) as HTMLInputElement).checked).toBe(true);
    expect(form.getAllByText("412.50")).toHaveLength(2);
    await userEvent.click(form.getByRole("button", { name: "Save budgets" }));

    expect(await screen.findByText("Budgets saved.")).toBeTruthy();
    const [request] = server.calls("PUT /api/v1/budgets");
    expect(await request!.json()).toEqual({
      month: thisMonth,
      scope: "future",
      budgets: [
        { categoryId: groceries.id, amount: "412.30", rollover: false },
        { categoryId: transport.id, amount: "0.20", rollover: false },
      ],
    });
    expect(await screen.findByRole("region", { name: "Monthly budgets" })).toBeTruthy();
  });

  it("asks for an amount when a category is ticked without one", async () => {
    renderFinance("/budgets");
    const form = await openBudgetForm();

    await userEvent.click(form.getByRole("checkbox", { name: "Groceries" }));
    await userEvent.click(form.getByRole("button", { name: "Save budgets" }));

    expect(await form.findByText("Enter an amount like 12.50.")).toBeTruthy();
    expect(form.getByLabelText("Monthly budget for Groceries").getAttribute("aria-invalid")).toBe("true");
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
  });

  it("sets a first limit from a default card without creating limits for untouched categories", async () => {
    mockMonthlyIncome();
    server.on("PUT /api/v1/budgets", () => {
      storedBudgets = [budgetFixture(groceries, "70.00", "0.00")];
      return json(200, monthlyBudgetsResponse(thisMonth));
    });
    renderFinance("/budgets");
    await userEvent.click(await screen.findByRole("button", { name: "Groceries" }));
    const slider = screen.getByRole("slider", { name: "Groceries budget slider" }) as HTMLInputElement;
    expect(slider.value).toBe("0");
    fireEvent.change(slider, { target: { value: "70" } });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Save" })).toBeNull());
    expect(await server.calls("PUT /api/v1/budgets")[0]!.json()).toMatchObject({
      scope: "month",
      budgets: [{ categoryId: groceries.id, amount: "70.00", rollover: false }],
    });
    expect(screen.getByRole("button", { name: "Transport" })).toBeTruthy();
    expect(screen.getAllByText("No limit")).toHaveLength(1);
  });

  it("previews an even split across default cards when no limits exist", async () => {
    mockMonthlyIncome();
    renderFinance("/budgets");
    const slider = await screen.findByRole("slider", { name: "Monthly budget slider" });
    fireEvent.change(slider, { target: { value: "90.01" } });
    const remainingAmounts = screen.getAllByText(/remaining$/).map((label) => label.textContent);
    expect(remainingAmounts).toEqual(["45.01 remaining", "45.00 remaining"]);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getAllByText("No limit")).toHaveLength(2);
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
  });

  it("saves a one-month change with rollover for the displayed month", async () => {
    server.on("PUT /api/v1/budgets", () => json(200, monthlyBudgetsResponse("2026-09")));
    renderFinance("/budgets?month=2026-09");
    const form = await openBudgetForm();
    await chooseOption(form.getByRole("combobox"), "This month only");
    await userEvent.type(form.getByLabelText("Monthly budget for Groceries"), "75");
    await userEvent.click(form.getByRole("checkbox", { name: /Roll over .*Groceries/ }));
    await userEvent.click(form.getByRole("button", { name: "Save budgets" }));
    await waitFor(() => expect(server.calls("PUT /api/v1/budgets")).toHaveLength(1));
    expect(await server.calls("PUT /api/v1/budgets")[0]!.json()).toMatchObject({
      month: "2026-09",
      scope: "month",
      budgets: [{ categoryId: groceries.id, amount: "75.00", rollover: true }],
    });
  });

  it("allows a one-month limit to recur without retyping its amount", async () => {
    storedBudgets = [{ ...budgetFixture(groceries, "150.00", "0.00"), singleMonth: true }];
    server.on("PUT /api/v1/budgets", () => json(200, monthlyBudgetsResponse(thisMonth)));
    renderFinance("/budgets");
    await userEvent.click(await screen.findByRole("button", { name: "Manage budgets" }));
    const form = within(await screen.findByRole("form", { name: "Manage budgets" }));
    await userEvent.click(form.getByRole("checkbox", { name: /Keep this one-month limit for Groceries/ }));
    await userEvent.click(form.getByRole("button", { name: "Save budgets" }));
    await waitFor(() => expect(server.calls("PUT /api/v1/budgets")).toHaveLength(1));
    expect(await server.calls("PUT /api/v1/budgets")[0]!.json()).toMatchObject({
      scope: "future",
      budgets: [{ categoryId: groceries.id, amount: "150.00", promote: true }],
    });
  });

  it("shows spending even if no category has a limit", async () => {
    server.on("GET /api/v1/budgets", () =>
      json(200, {
        ...monthlyBudgetsResponse("2026-09"),
        totalExpense: "29.00",
        outsideSpent: "29.00",
        outside: [{ categoryId: groceries.id, name: groceries.name, spent: "29.00" }],
      }),
    );
    renderFinance("/budgets?month=2026-09");
    expect((await screen.findByText(/total expenses$/)).textContent).toBe("29.00 total expenses");
    expect(screen.queryByRole("dialog")).toBeNull();
    const groceriesCard = screen.getByRole("button", { name: "Groceries" }).closest("li")!;
    expect(within(groceriesCard).getByText("No limit")).toBeTruthy();
    expect(within(groceriesCard).getByText(/spent$/).textContent).toBe("29.00 spent");
    expect(screen.getByRole("link", { name: /Groceries/ }).getAttribute("href")).toBe(
      `/transactions?month=2026-09&categoryId=${groceries.id}`,
    );
  });

  it("previews the balance and saves only the selected month's category adjustment", async () => {
    mockMonthlyIncome();
    storedBudgets = [
      {
        ...budgetFixture(groceries, "100.00", "30.00"),
        rollover: true,
        carried: "5.00",
        available: "105.00",
      },
      budgetFixture(transport, "50.00", "0.00"),
    ];
    server.on("GET /api/v1/budgets", () =>
      json(200, { ...monthlyBudgetsResponse("2026-09"), totalSpent: "30.00", totalBudget: "155.00" }),
    );
    server.on("PUT /api/v1/budgets", () => {
      storedBudgets[0] = { ...storedBudgets[0]!, amount: "125.25", available: "130.25" };
      return json(200, monthlyBudgetsResponse("2026-09"));
    });
    renderFinance("/budgets?month=2026-09");
    const card = await screen.findByRole("button", { name: "Groceries" });
    await userEvent.click(card);
    const slider = screen.getByRole("slider", { name: "Groceries budget slider" });
    fireEvent.change(slider, { target: { value: "125.25" } });
    expect(screen.getByText("100.25").parentElement?.textContent).toBe("100.25 remaining");
    expect(screen.getByText("150.25")).toBeTruthy();
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(card.getAttribute("aria-expanded")).toBe("false"));
    expect(await server.calls("PUT /api/v1/budgets")[0]!.json()).toMatchObject({
      month: "2026-09",
      scope: "month",
      budgets: [
        { categoryId: groceries.id, amount: "125.25", rollover: true },
        { categoryId: transport.id, amount: "50.00", rollover: false },
      ],
    });
    expect(screen.getByText("100.25")).toBeTruthy();
  });

  function mockMonthlyIncome() {
    server.on("GET /api/v1/transactions/summary", () =>
      json(200, {
        month: thisMonth,
        totalIncome: "200.00",
        totalExpense: "30.00",
        net: "170.00",
        byCategory: [],
      }),
    );
  }

  it("previews a monthly adjustment across cards and discards it on cancel", async () => {
    mockMonthlyIncome();
    storedBudgets = [budgetFixture(groceries, "100.00", "10.00"), budgetFixture(transport, "50.00", "20.00")];
    renderFinance("/budgets");
    const slider = await screen.findByRole("slider", { name: "Monthly budget slider" });
    fireEvent.change(slider, { target: { value: "180" } });
    expect(screen.getByText("110.00")).toBeTruthy();
    expect(screen.getByText("40.00")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("90.00")).toBeTruthy();
    expect(screen.queryByText("110.00")).toBeNull();
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
  });

  it("keeps an over-budget preview after a failed save and retries with the same amounts", async () => {
    mockMonthlyIncome();
    storedBudgets = [budgetFixture(groceries, "100.00", "110.00")];
    server.on("PUT /api/v1/budgets", () =>
      json(400, { error: { code: "VALIDATION_ERROR", message: "Review this budget." } }),
    );
    renderFinance("/budgets");
    await userEvent.click(await screen.findByRole("button", { name: "Decrease Groceries budget" }));
    const groceriesCard = within(screen.getByRole("button", { name: "Groceries" }).closest("li")!);
    expect(groceriesCard.getByText("20.00").parentElement?.textContent).toBe("Over by 20.00");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Review this budget.");
    expect((screen.getByRole("slider", { name: "Groceries budget slider" }) as HTMLInputElement).value).toBe(
      "90",
    );
    server.on("PUT /api/v1/budgets", () => {
      storedBudgets = [budgetFixture(groceries, "90.00", "110.00")];
      return json(200, monthlyBudgetsResponse(thisMonth));
    });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(2);
    expect(groceriesCard.getByText("20.00")).toBeTruthy();
  });

  it("rounds a proportional adjustment to whole yen and preserves the monthly total", async () => {
    server.on("GET /api/v1/auth/get-session", () => json(200, sessionFixture({ currency: "JPY" })));
    mockMonthlyIncome();
    storedBudgets = [budgetFixture(groceries, "100.00", "10.00"), budgetFixture(transport, "50.00", "20.00")];
    server.on("PUT /api/v1/budgets", () => json(200, monthlyBudgetsResponse(thisMonth)));
    renderFinance("/budgets");
    const slider = await screen.findByRole("slider", { name: "Monthly budget slider" });
    expect(slider.getAttribute("step")).toBe("1");
    fireEvent.change(slider, { target: { value: "151" } });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(server.calls("PUT /api/v1/budgets")).toHaveLength(1));
    expect(await server.calls("PUT /api/v1/budgets")[0]!.json()).toMatchObject({
      budgets: [
        { categoryId: groceries.id, amount: "101.00" },
        { categoryId: transport.id, amount: "50.00" },
      ],
    });
  });

  it("opens the selected month's category transactions from a budget", async () => {
    storedBudgets = [budgetFixture(groceries, "100.00", "30.00")];
    renderFinance("/budgets?month=2026-09");
    await userEvent.click(await screen.findByRole("link", { name: /Groceries/ }));
    expect(await screen.findByRole("link", { name: "Back to budgets" })).toBeTruthy();
    expect(
      server
        .calls("GET /api/v1/transactions")
        .some((request) => new URL(request.url).searchParams.get("categoryId") === groceries.id),
    ).toBe(true);
  });

  it("shows spending against each budget and edits them with the same form", async () => {
    storedBudgets = [
      budgetFixture(groceries, "420.00", "389.80"),
      budgetFixture(transport, "100.00", "112.50"),
    ];
    server.on("PUT /api/v1/budgets", async (request) => {
      const { budgets } = (await request.json()) as { budgets: unknown[] };
      storedBudgets = budgets.length === 0 ? [] : storedBudgets;
      return json(200, monthlyBudgetsResponse(thisMonth));
    });
    renderFinance("/budgets");

    const list = within(await screen.findByRole("region", { name: "Monthly budgets" }));
    expect(list.getByText("30.20").parentElement?.textContent).toBe("30.20 remaining");
    expect(list.getByText("389.80").parentElement?.textContent).toBe("389.80 spent · Cap 420.00 · 93% used");
    expect(list.getByText("12.50").parentElement?.textContent).toBe("Over by 12.50");

    await userEvent.click(list.getByRole("button", { name: "Manage budgets" }));
    const form = within(await screen.findByRole("form", { name: "Manage budgets" }));
    expect((form.getByLabelText("Monthly budget for Groceries") as HTMLInputElement).value).toBe("420.00");
    await userEvent.click(form.getByRole("checkbox", { name: "Groceries" }));
    await userEvent.click(form.getByRole("checkbox", { name: "Transport" }));
    await userEvent.click(form.getByRole("button", { name: "Save budgets" }));

    expect(await screen.findByText("Budgets removed.")).toBeTruthy();
    expect(await screen.findAllByText("No limit")).toHaveLength(2);
    expect(screen.queryByRole("form", { name: "Manage budgets" })).toBeNull();
  });

  it("removes a cleared budget after validation while keeping other amounts", async () => {
    storedBudgets = [
      budgetFixture(groceries, "420.00", "20.00"),
      budgetFixture(transport, "100.00", "10.00"),
    ];
    server.on("PUT /api/v1/budgets", async (request) => {
      const { budgets } = (await request.json()) as { budgets: { categoryId: string; amount: string }[] };
      storedBudgets = budgets.map((entry) =>
        budgetFixture(entry.categoryId === groceries.id ? groceries : transport, entry.amount, "0.00"),
      );
      return json(200, monthlyBudgetsResponse(thisMonth));
    });
    renderFinance("/budgets");
    await userEvent.click(await screen.findByRole("button", { name: "Manage budgets" }));
    const form = within(await screen.findByRole("form", { name: "Manage budgets" }));
    const amount = form.getByLabelText("Monthly budget for Groceries");
    await userEvent.clear(amount);
    await userEvent.type(amount, "0");
    await userEvent.click(form.getByRole("button", { name: "Save budgets" }));
    expect(await form.findByText("Amount must be greater than 0.")).toBeTruthy();
    await userEvent.clear(amount);
    expect((form.getByRole("checkbox", { name: "Groceries" }) as HTMLInputElement).checked).toBe(false);
    expect(form.queryByText("Amount must be greater than 0.")).toBeNull();
    await userEvent.click(form.getByRole("button", { name: "Save budgets" }));
    await waitFor(() => expect(screen.queryByRole("form", { name: "Manage budgets" })).toBeNull());
    expect(await server.calls("PUT /api/v1/budgets")[0]!.json()).toEqual({
      month: thisMonth,
      scope: "future",
      budgets: [{ categoryId: transport.id, amount: "100.00", rollover: false }],
    });
    expect(
      within(screen.getByRole("region", { name: "Monthly budgets" })).getByRole("button", {
        name: "Groceries",
      }),
    ).toBeTruthy();
  });

  it.each(["clear fields", "clear all button"])(
    "starts over after saving empty amounts using %s",
    async (method) => {
      storedBudgets = [
        budgetFixture(groceries, "420.00", "20.00"),
        budgetFixture(transport, "100.00", "10.00"),
      ];
      server.on("PUT /api/v1/budgets", () => {
        storedBudgets = [];
        return json(200, monthlyBudgetsResponse(thisMonth));
      });
      renderFinance("/budgets");
      await userEvent.click(await screen.findByRole("button", { name: "Manage budgets" }));
      const form = within(await screen.findByRole("form", { name: "Manage budgets" }));
      if (method === "clear fields") {
        await userEvent.clear(form.getByLabelText("Monthly budget for Groceries"));
        await userEvent.clear(form.getByLabelText("Monthly budget for Transport"));
      } else {
        await userEvent.click(form.getByRole("button", { name: "Clear all amounts" }));
      }
      expect(form.getByText("No categories selected.")).toBeTruthy();
      expect((form.getByLabelText("Monthly budget for Groceries") as HTMLInputElement).value).toBe("");
      expect((form.getByLabelText("Monthly budget for Transport") as HTMLInputElement).value).toBe("");
      expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);
      await userEvent.click(form.getByRole("button", { name: "Save budgets" }));
      await waitFor(() => expect(screen.queryByRole("form", { name: "Manage budgets" })).toBeNull());
      expect(await server.calls("PUT /api/v1/budgets")[0]!.json()).toEqual({
        month: thisMonth,
        scope: "future",
        budgets: [],
      });
      expect(await screen.findAllByText("No limit")).toHaveLength(2);
      const setup = await openBudgetForm();
      expect((setup.getByLabelText("Monthly budget for Groceries") as HTMLInputElement).value).toBe("");
    },
  );

  it("closes inline editing with Escape, restores focus, and discards unsaved changes", async () => {
    storedBudgets = [budgetFixture(groceries, "420.00", "20.00")];
    renderFinance("/budgets");
    const trigger = await screen.findByRole("button", { name: "Manage budgets" });
    await userEvent.click(trigger);
    let inlineForm = within(await screen.findByRole("form", { name: "Manage budgets" }));
    const amount = inlineForm.getByLabelText("Monthly budget for Groceries");
    await userEvent.clear(amount);
    await userEvent.type(amount, "999");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("form", { name: "Manage budgets" })).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(server.calls("PUT /api/v1/budgets")).toHaveLength(0);

    await userEvent.click(trigger);
    inlineForm = within(await screen.findByRole("form", { name: "Manage budgets" }));
    expect((inlineForm.getByLabelText("Monthly budget for Groceries") as HTMLInputElement).value).toBe(
      "420.00",
    );
    await userEvent.click(inlineForm.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("form", { name: "Manage budgets" })).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("shows only budgets near or over their cap on the overview", async () => {
    const coffee: Category = { ...transport, id: "66666666-6666-4666-8666-666666666666", name: "Coffee" };
    storedBudgets = [
      budgetFixture(groceries, "420.00", "389.80"),
      budgetFixture(transport, "100.00", "112.50"),
      budgetFixture(coffee, "100.00", "40.00"),
    ];
    renderFinance("/");

    const highlights = within(await screen.findByRole("region", { name: "Budgets" }));
    const names = highlights.getAllByRole("listitem").map((item) => item.querySelector("span")?.textContent);
    expect(names).toEqual(["Transport", "Groceries"]);
    expect(highlights.getByRole("link", { name: "All budgets" }).getAttribute("href")).toBe(
      `/budgets?month=${thisMonth}`,
    );
  });

  it("reassures when every budget is on track", async () => {
    storedBudgets = [budgetFixture(groceries, "420.00", "20.00")];
    renderFinance("/");
    const highlights = within(await screen.findByRole("region", { name: "Budgets" }));
    expect(highlights.getByText("All budgets on track")).toBeTruthy();
    expect(highlights.queryByRole("listitem")).toBeNull();
  });
});

describe("category management", () => {
  it("groups transaction choices and links to category management", async () => {
    renderFinance();
    const select = await screen.findByLabelText("Category");
    await userEvent.click(select);
    const group = screen.getByRole("group", { name: "Essentials" });
    expect(
      within(group)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Groceries", "Transport"]);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("link", { name: "Manage categories" }));
    const essentials = within(await screen.findByRole("region", { name: "Essentials" }));
    expect(essentials.getByText("Groceries")).toBeTruthy();
    expect((essentials.getByRole("button", { name: "Delete group" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    await userEvent.click(screen.getByRole("link", { name: "Back to transactions" }));
    expect(await screen.findByRole("region", { name: "Add transaction" })).toBeTruthy();
  });

  it("returns to the selected budget month from category management", async () => {
    storedBudgets = [budgetFixture(groceries, "420.00", "20.00")];
    renderFinance("/budgets?month=2026-09");
    await userEvent.click(await screen.findByRole("link", { name: "Manage categories" }));
    const back = await screen.findByRole("link", { name: "Back to budgets" });
    expect(screen.queryByRole("link", { name: "Finance overview" })).toBeNull();
    expect(back.getAttribute("href")).toBe("/budgets?month=2026-09");
    await userEvent.click(back);
    expect(await screen.findByRole("region", { name: "Monthly budgets" })).toBeTruthy();
    expect(screen.getByText(formatMonth("2026-09"))).toBeTruthy();
  });

  it("creates a group through the shared validated form and refreshes the hierarchy", async () => {
    server.on("POST /api/v1/category-groups", async (request) => {
      const input = await request.json();
      server.on("GET /api/v1/category-groups", () =>
        json(200, {
          data: [
            { id: "66666666-6666-4666-8666-666666666666", name: "Travel", type: "expense", categories: [] },
          ],
        }),
      );
      return json(201, input);
    });
    renderFinance("/categories");
    await userEvent.click(await screen.findByRole("button", { name: "Add group" }));
    await userEvent.type(screen.getByLabelText("Group name"), " Travel ");
    await userEvent.click(screen.getByRole("button", { name: "Save group" }));
    expect(await screen.findByRole("region", { name: "Travel" })).toBeTruthy();
    expect(await server.calls("POST /api/v1/category-groups")[0]!.json()).toEqual({
      name: "Travel",
      type: "expense",
    });
    expect(screen.queryByLabelText("Group name")).toBeNull();
  });

  it("moves a category using only groups of its type and invalidates budgets", async () => {
    const destinationId = "66666666-6666-4666-8666-666666666666";
    let moved = false;
    server.on("GET /api/v1/category-groups", () =>
      json(200, {
        data: [
          {
            id: groceries.groupId,
            name: "Essentials",
            type: "expense",
            categories: moved ? [transport] : [groceries, transport],
          },
          {
            id: destinationId,
            name: "Lifestyle",
            type: "expense",
            categories: moved ? [{ ...groceries, groupId: destinationId }] : [],
          },
          { id: salary.groupId, name: "Income", type: "income", categories: [salary] },
        ],
      }),
    );
    server.on(`PATCH /api/v1/categories/${groceries.id}`, async (request) => {
      moved = true;
      return json(200, { ...groceries, ...(await request.json()) });
    });
    queryClient.setQueryData(["finance", "budgets", thisMonth], monthlyBudgetsResponse(thisMonth));
    renderFinance("/categories");
    await userEvent.click(await screen.findByRole("button", { name: "Edit Groceries" }));
    const select = screen.getByLabelText("Group");
    await userEvent.click(select);
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Essentials",
      "Lifestyle",
    ]);
    await userEvent.click(screen.getByRole("option", { name: "Lifestyle" }));
    await userEvent.click(screen.getByRole("button", { name: "Save category" }));
    const lifestyle = within(screen.getByRole("region", { name: "Lifestyle" }));
    expect(await lifestyle.findByText("Groceries")).toBeTruthy();
    expect(await server.calls(`PATCH /api/v1/categories/${groceries.id}`)[0]!.json()).toEqual({
      name: "Groceries",
      icon: null,
      groupId: destinationId,
    });
    expect(queryClient.getQueryState(["finance", "budgets", thisMonth])?.isInvalidated).toBe(true);
  });

  it("chooses an optional category icon and clears it when editing", async () => {
    let created: Category | null = null;
    server.on("GET /api/v1/category-groups", () =>
      json(200, {
        data: [
          {
            id: groceries.groupId,
            name: "Essentials",
            type: "expense",
            categories: [groceries, ...(created ? [created] : [])],
          },
        ],
      }),
    );
    server.on("POST /api/v1/categories", async (request) => {
      const values = (await request.json()) as Pick<Category, "name" | "groupId" | "icon">;
      created = { ...values, id: "77777777-7777-4777-8777-777777777777", type: "expense" };
      return json(201, created);
    });
    server.on("PATCH /api/v1/categories/77777777-7777-4777-8777-777777777777", async (request) => {
      const values = (await request.json()) as Pick<Category, "name" | "groupId" | "icon">;
      created = { ...created!, ...values };
      return json(200, created);
    });
    renderFinance("/categories");
    const group = within(await screen.findByRole("region", { name: "Essentials" }));
    await userEvent.click(group.getByRole("button", { name: "Add category" }));
    expect(screen.getByRole("button", { name: "Automatic icon" }).getAttribute("aria-pressed")).toBe("true");
    await userEvent.type(screen.getByLabelText("Category name"), "Snacks");
    await userEvent.click(screen.getByRole("button", { name: "Groceries icon" }));
    await userEvent.click(screen.getByRole("button", { name: "Save category" }));
    await userEvent.click(await screen.findByRole("button", { name: "Edit Snacks" }));
    expect(screen.getByRole("button", { name: "Groceries icon" }).getAttribute("aria-pressed")).toBe("true");
    expect(await server.calls("POST /api/v1/categories")[0]!.json()).toMatchObject({ icon: "grocery" });
    await userEvent.click(screen.getByRole("button", { name: "Automatic icon" }));
    await userEvent.click(screen.getByRole("button", { name: "Save category" }));
    await waitFor(() => expect(screen.queryByLabelText("Category name")).toBeNull());
    expect(
      await server.calls("PATCH /api/v1/categories/77777777-7777-4777-8777-777777777777")[0]!.json(),
    ).toMatchObject({ icon: null });
  });

  it("shows deletion errors and keeps categories in use", async () => {
    server.on(`DELETE /api/v1/categories/${groceries.id}`, () =>
      json(409, {
        error: { code: "CATEGORY_IN_USE", message: "This category is used by transactions or budgets." },
      }),
    );
    renderFinance("/categories");
    await userEvent.click(await screen.findByRole("button", { name: "Delete Groceries" }));
    expect(await screen.findByText("This category is used by transactions or budgets.")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Essentials" })).getByText("Groceries")).toBeTruthy();
  });
});

describe("recurring bills", () => {
  const today = todayIn("Asia/Yangon");
  const billFixture = (overrides: Partial<Bill> = {}): Bill => ({
    id: "77777777-7777-4777-8777-777777777777",
    name: "Internet",
    amount: "42.50",
    category: groceries,
    frequency: "monthly",
    nextDueDate: today,
    lastPaidDate: null,
    updatedAt: "2026-10-29T08:00:00.000Z",
    ...overrides,
  });

  it("separates overdue, due-today and upcoming payments", async () => {
    server.on("GET /api/v1/bills", () =>
      json(200, {
        data: [
          billFixture({ name: "Overdue internet", nextDueDate: "2020-01-01" }),
          billFixture({ id: "88888888-8888-4888-8888-888888888888", name: "Rent today" }),
          billFixture({
            id: "99999999-9999-4999-8999-999999999999",
            name: "Future subscription",
            nextDueDate: "2099-01-01",
          }),
        ],
      }),
    );
    renderFinance("/bills");
    expect(
      within(await screen.findByRole("region", { name: "Overdue" })).getByText("Overdue internet"),
    ).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Due today" })).getByText("Rent today")).toBeTruthy();
    expect(
      within(screen.getByRole("region", { name: "Upcoming" })).getByText("Future subscription"),
    ).toBeTruthy();
  });

  it("separates paid future bills from outstanding totals and shows previously paid bills when due again", async () => {
    server.on("GET /api/v1/bills", () =>
      json(200, {
        data: [
          billFixture({ name: "Paid subscription", nextDueDate: "2099-01-01", lastPaidDate: today }),
          billFixture({
            id: "88888888-8888-4888-8888-888888888888",
            name: "Unpaid rent",
            nextDueDate: "2099-01-02",
          }),
          billFixture({
            id: "99999999-9999-4999-8999-999999999999",
            name: "Due again",
            lastPaidDate: "2020-01-01",
          }),
        ],
      }),
    );
    renderFinance("/bills");
    const paid = within(await screen.findByRole("region", { name: "Paid" }));
    expect(paid.getByText("Paid subscription")).toBeTruthy();
    expect(paid.getByText(/1 bill paid · next payments scheduled/)).toBeTruthy();
    expect(paid.queryByRole("button", { name: /Mark .* paid/ })).toBeNull();
    const upcoming = within(screen.getByRole("region", { name: "Upcoming" }));
    expect(upcoming.getByText("Unpaid rent")).toBeTruthy();
    expect(upcoming.queryByText("Paid subscription")).toBeNull();
    expect(upcoming.getByText(/^1 bill ·/).textContent).toMatch(/^1 bill · .* due$/);
    const due = within(screen.getByRole("region", { name: "Due today" }));
    expect(due.getByRole("button", { name: "Mark Due again paid" })).toBeTruthy();
    expect(due.queryByLabelText(/^Last payment paid on /)).toBeNull();
    expect(screen.queryByText("All bills paid for now")).toBeNull();
  });

  it("creates a bill in a side drawer with grouped expense categories", async () => {
    server.on("POST /api/v1/bills", async (request) => {
      const values = (await request.json()) as Partial<Bill>;
      const bill = billFixture(values);
      server.on("GET /api/v1/bills", () => json(200, { data: [bill] }));
      return json(201, bill);
    });
    renderFinance("/bills");
    await userEvent.click(await screen.findByRole("button", { name: "Add bill" }));
    const drawer = within(await screen.findByRole("dialog", { name: "Add bill" }));
    await userEvent.type(drawer.getByLabelText("Bill name"), " Internet ");
    await userEvent.type(drawer.getByLabelText("Expected amount"), "42.5");
    const category = drawer.getByLabelText("Expense category");
    await userEvent.click(category);
    expect(screen.getByRole("group", { name: "Essentials" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Salary" })).toBeNull();
    await userEvent.click(screen.getByRole("option", { name: "Groceries" }));
    await userEvent.click(drawer.getByRole("button", { name: "Save bill" }));
    expect(await screen.findByText("Bill created.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await server.calls("POST /api/v1/bills")[0]!.json()).toEqual({
      name: "Internet",
      amount: "42.50",
      categoryId: groceries.id,
      frequency: "monthly",
      nextDueDate: today,
    });
    expect(screen.getByText("Internet")).toBeTruthy();
  });

  it("edits existing bills and submits their version", async () => {
    const bill = billFixture();
    server.on("GET /api/v1/bills", () => json(200, { data: [bill] }));
    server.on(`PUT /api/v1/bills/${bill.id}`, async (request) =>
      json(200, { ...bill, ...(await request.json()) }),
    );
    renderFinance("/bills");
    await userEvent.click(await screen.findByRole("button", { name: "Edit Internet" }));
    const drawer = within(await screen.findByRole("dialog", { name: "Edit bill" }));
    expect((drawer.getByLabelText("Expected amount") as HTMLInputElement).value).toBe("42.50");
    await userEvent.clear(drawer.getByLabelText("Expected amount"));
    await userEvent.type(drawer.getByLabelText("Expected amount"), "55");
    await chooseOption(drawer.getByLabelText("Repeats"), "Yearly");
    await userEvent.click(drawer.getByRole("button", { name: "Save bill" }));
    expect(await screen.findByText("Bill updated.")).toBeTruthy();
    expect(await server.calls(`PUT /api/v1/bills/${bill.id}`)[0]!.json()).toMatchObject({
      amount: "55.00",
      frequency: "yearly",
      updatedAt: bill.updatedAt,
    });
  });

  it("records an actual payment and refreshes bills, transactions and budgets", async () => {
    const bill = billFixture();
    server.on("GET /api/v1/bills", () => json(200, { data: [bill] }));
    server.on(`POST /api/v1/bills/${bill.id}/payments`, () => {
      server.on("GET /api/v1/bills", () =>
        json(200, { data: [billFixture({ nextDueDate: "2099-01-01", lastPaidDate: today })] }),
      );
      return json(201, { bill, transactionId: "transaction-paid" });
    });
    queryClient.setQueryData(["finance", "budgets", thisMonth], monthlyBudgetsResponse(thisMonth));
    queryClient.setQueryData(["finance", "transactions", "summary", thisMonth], {});
    renderFinance("/bills");
    await userEvent.click(await screen.findByRole("button", { name: "Mark Internet paid" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Mark bill paid" }));
    await userEvent.clear(dialog.getByLabelText("Amount paid"));
    await userEvent.type(dialog.getByLabelText("Amount paid"), "40.1");
    await userEvent.click(dialog.getByRole("button", { name: "Record payment" }));
    expect(await screen.findByText("Bill paid. Expense recorded.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await server.calls(`POST /api/v1/bills/${bill.id}/payments`)[0]!.json()).toEqual({
      amount: "40.10",
      date: today,
      dueDate: today,
      updatedAt: bill.updatedAt,
    });
    const paid = within(await screen.findByRole("region", { name: "Paid" }));
    expect(paid.getByLabelText(/^Last payment paid on /)).toBeTruthy();
    expect(paid.getByText(/^Last paid /)).toBeTruthy();
    expect(paid.queryByRole("button", { name: "Mark Internet paid" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Upcoming" })).toBeNull();
    expect(screen.getByText("All bills paid for now")).toBeTruthy();
    expect(queryClient.getQueryState(["finance", "budgets", thisMonth])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["finance", "transactions", "summary", thisMonth])?.isInvalidated).toBe(
      true,
    );
  });

  it("keeps the payment dialog open on stale or duplicate payments", async () => {
    const bill = billFixture();
    server.on("GET /api/v1/bills", () => json(200, { data: [bill] }));
    server.on(`POST /api/v1/bills/${bill.id}/payments`, () =>
      json(409, { error: { code: "BILL_CHANGED", message: "This bill was already paid." } }),
    );
    renderFinance("/bills");
    await userEvent.click(await screen.findByRole("button", { name: "Mark Internet paid" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Mark bill paid" }));
    await userEvent.click(dialog.getByRole("button", { name: "Record payment" }));
    expect(await dialog.findByText("This bill was already paid.")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("confirms deletion and returns to bills from category management", async () => {
    const bill = billFixture();
    server.on("GET /api/v1/bills", () => json(200, { data: [bill] }));
    server.on(`DELETE /api/v1/bills/${bill.id}`, () => {
      server.on("GET /api/v1/bills", () => json(200, { data: [] }));
      return new Response(null, { status: 204 });
    });
    renderFinance("/bills");
    await userEvent.click(await screen.findByRole("link", { name: "Manage categories" }));
    await userEvent.click(await screen.findByRole("link", { name: "Back to bills" }));
    await userEvent.click(await screen.findByRole("button", { name: "Delete Internet" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    expect(dialog.getByText(/Expenses already recorded stay/)).toBeTruthy();
    await userEvent.click(dialog.getByRole("button", { name: /^Delete$/ }));
    expect(await screen.findByRole("region", { name: "No bills yet" })).toBeTruthy();
    expect(server.calls(`DELETE /api/v1/bills/${bill.id}`)).toHaveLength(1);
  });
});
