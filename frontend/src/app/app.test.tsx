// @vitest-environment jsdom
import { QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { todayIn } from "@keepitbalance/shared/dates";
import { useCurrencyDisplay } from "@/shared/lib/currency-display";
import { formatCalendarDate } from "@/shared/lib/format";
import { api, setUnauthorizedHandler } from "@/shared/lib/api";
import { queryClient } from "@/shared/lib/query-client";
import { createFetchMock, json } from "@/shared/test/fetch-mock";
import { sessionFixture } from "@/shared/test/session-fixture";
import { Toaster } from "@/modules/shell";
import { routes } from "./routes.ts";
import { redirectToLoginOnSessionExpiry } from "./session-expiry.ts";

const server = createFetchMock();
let session: ReturnType<typeof sessionFixture> | null;

function emptySummary(request: Request) {
  return {
    month: new URL(request.url).searchParams.get("month"),
    totalIncome: "0.00",
    totalExpense: "0.00",
    net: "0.00",
    byCategory: [],
  };
}

const findOverview = () => screen.findByRole("region", { name: "Upcoming bills" });

function renderAt(path: string) {
  const memoryRouter = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={memoryRouter} />
      <Toaster />
    </QueryClientProvider>,
  );
  return memoryRouter;
}

beforeEach(() => {
  session = sessionFixture();
  vi.stubGlobal("fetch", server.fetch);
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  server.on("GET /api/v1/auth/get-session", () => json(200, session));
  server.on("GET /api/v1/auth-config", () => json(200, { google: false }));
  server.on("GET /api/v1/transactions/summary", (request) => json(200, emptySummary(request)));
  server.on("GET /api/v1/bills", () => json(200, { data: [] }));
  server.on("GET /api/v1/budgets", (request) =>
    json(200, {
      month: new URL(request.url).searchParams.get("month"),
      totalBudget: "0.00",
      outside: [],
      outsideSpent: "0.00",
      totalExpense: "0.00",
      totalSpent: "0.00",
      groups: [],
    }),
  );
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  server.reset();
  vi.unstubAllGlobals();
  localStorage.clear();
  setUnauthorizedHandler(undefined);
});

describe("app shell", () => {
  it("opens the finance overview from the root", async () => {
    const router = renderAt("/");

    expect(await findOverview()).toBeTruthy();
    expect(router.state.location.pathname).toBe("/");
  });

  it.each([
    ["/finance", "/", "Finance overview"],
    ["/budgets", "/budgets", "Budgets"],
  ])("redirects bookmarks from %s and keeps the selected month", async (from, to, title) => {
    server.on("GET /api/v1/category-groups", () => json(200, { data: [] }));
    const router = renderAt(`${from}?month=2026-09`);

    await waitFor(() => expect(document.title).toBe(`${title} · KeepItBalance`));
    expect(router.state.location.pathname).toBe(to);
    expect(router.state.location.search).toBe("?month=2026-09");
  });

  it("switches finance sections from the main navigation and marks the current one", async () => {
    renderAt("/");
    await findOverview();
    const nav = within(document.querySelector('[data-slot="bottom-navigation"]') as HTMLElement);
    expect(nav.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBe("page");

    server.on("GET /api/v1/category-groups", () => json(200, { data: [] }));
    await userEvent.click(nav.getByRole("link", { name: "Bills" }));

    expect(await screen.findByRole("heading", { name: "Recurring bills" }, { timeout: 3000 })).toBeTruthy();
    expect(nav.getByRole("link", { name: "Bills" }).getAttribute("aria-current")).toBe("page");
    expect(nav.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBeNull();
  });

  it("names each page in the document title and lets keyboard users skip to the content", async () => {
    renderAt("/");
    await findOverview();

    await waitFor(() => expect(document.title).toBe("Finance overview · KeepItBalance"));
    const skipLink = screen.getByRole("link", { name: "Skip to content" });
    expect(document.querySelector(skipLink.getAttribute("href")!)?.tagName).toBe("MAIN");
  });

  it("shows the missing path and navigation shortcuts for unknown routes", async () => {
    renderAt("/does-not-exist");

    expect(await screen.findByText(/does-not-exist/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to Overview" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Go Back" }));
    expect(await findOverview()).toBeTruthy();
  });

  it("retries a temporary server error automatically", async () => {
    let calls = 0;
    server.on("GET /api/v1/transactions/summary", (request) => {
      calls += 1;
      return calls === 1
        ? json(500, { error: { code: "INTERNAL_ERROR", message: "Oops" } })
        : json(200, emptySummary(request));
    });

    renderAt("/");

    expect(await screen.findByRole("region", { name: "Upcoming bills" }, { timeout: 3000 })).toBeTruthy();
    expect(calls).toBe(2);
  });

  it("shows an error with a working retry when a loader fails for good", async () => {
    let calls = 0;
    server.on("GET /api/v1/transactions/summary", (request) => {
      calls += 1;
      return calls === 1
        ? json(404, { error: { code: "NOT_FOUND", message: "Gone for now" } })
        : json(200, emptySummary(request));
    });

    renderAt("/");

    expect(await screen.findByRole("heading", { name: "Couldn't load this page" })).toBeTruthy();
    expect(screen.getByText("Gone for now")).toBeTruthy();
    expect(screen.getAllByRole("navigation", { name: "Main" }).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await findOverview()).toBeTruthy();
  });
});

describe("authentication", () => {
  it("keeps the account menu unmounted when the session endpoint serves the SPA", async () => {
    server.on(
      "GET /api/v1/auth/get-session",
      () =>
        new Response('<!doctype html><div id="root"></div>', { headers: { "Content-Type": "text/html" } }),
    );
    renderAt("/");

    expect(
      await screen.findByText(/sign-in service returned an unexpected response/i, {}, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Account menu for/ })).toBeNull();
    expect(server.calls("GET /api/v1/transactions/summary")).toHaveLength(0);
  });

  it("sends logged-out visitors to /login and remembers where they were going", async () => {
    session = null;
    const router = renderAt("/does-not-exist?month=2026-09");

    expect(await screen.findByRole("heading", { name: "Log in" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/login");
    expect(new URLSearchParams(router.state.location.search).get("redirectTo")).toBe(
      "/does-not-exist?month=2026-09",
    );
  });

  it("keeps logged-in users away from the login page", async () => {
    const router = renderAt("/login");

    expect(await findOverview()).toBeTruthy();
    expect(router.state.location.pathname).toBe("/");
  });
});

describe("session expiry", () => {
  it("clears cached data and redirects to /login, remembering where the user was", async () => {
    const router = renderAt("/somewhere?month=2026-09");
    redirectToLoginOnSessionExpiry(router);
    await screen.findByRole("heading", { name: "No page found" });
    queryClient.setQueryData(["finance", "transactions"], ["private data"]);

    session = null;
    server.on("GET /api/v1/me", () =>
      json(401, { error: { code: "UNAUTHORIZED", message: "Not logged in" } }),
    );
    await api.get("/me").catch(() => {});

    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(new URLSearchParams(router.state.location.search).get("redirectTo")).toBe(
      "/somewhere?month=2026-09",
    );
    expect(queryClient.getQueryData(["finance", "transactions"])).toBeUndefined();
  });
});

describe("quick transaction log", () => {
  const expenseId = "11111111-1111-4111-8111-111111111111";
  const incomeId = "22222222-2222-4222-8222-222222222222";
  const categories = [
    { id: expenseId, name: "Groceries", type: "expense", groupId: "33333333-3333-4333-8333-333333333333" },
    { id: incomeId, name: "Salary", type: "income", groupId: "44444444-4444-4444-8444-444444444444" },
  ];
  const groups = categories.map((category) => ({
    id: category.groupId,
    name: category.type === "expense" ? "Essentials" : "Income",
    type: category.type,
    categories: [category],
  }));
  function savedTransaction(values: Record<string, unknown>) {
    return {
      id: "transaction-1",
      ...values,
      category: categories.find((category) => category.id === values.categoryId),
      receipt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
  beforeEach(() => {
    Element.prototype.hasPointerCapture = vi.fn(() => false);
    Element.prototype.releasePointerCapture = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    server.on("GET /api/v1/category-groups", () => json(200, { data: groups }));
    server.on("POST /api/v1/transactions", async (request) =>
      json(201, savedTransaction(await request.json())),
    );
  });
  async function openLog() {
    await screen.findByRole("button", { name: "Log transaction" });
    const nav = within(document.querySelector('[data-slot="bottom-navigation"]') as HTMLElement);
    const trigger = nav.getByRole("button", { name: "Log transaction" });
    await userEvent.click(trigger);
    const drawer = within(await screen.findByRole("dialog", { name: "Quick Entry" }));
    await drawer.findByRole("group", { name: "Amount keypad" });
    return { drawer, trigger };
  }
  async function chooseCategory(option: string) {
    await userEvent.click(screen.getByRole("radio", { name: option }));
  }
  it.each([
    ["/?month=2026-09", "Back to overview"],
    ["/transactions?month=2026-09&page=2", "Back to transactions"],
  ])("returns to %s after managing categories from Quick Entry", async (path, label) => {
    server.on("GET /api/v1/category-groups", () => json(200, { data: [] }));
    server.on("GET /api/v1/categories", () => json(200, { data: [] }));
    server.on("GET /api/v1/transactions", () =>
      json(200, { data: [], page: 2, total: 0, totalPages: 0, pageSize: 20 }),
    );
    const router = renderAt(path);
    const { drawer } = await openLog();
    await userEvent.click(drawer.getByRole("link", { name: "Manage categories" }));
    await userEvent.click(await screen.findByRole("link", { name: label }));
    await waitFor(() => {
      const { pathname, search } = router.state.location;
      expect(pathname + search).toBe(path);
    });
  });
  it("logs from the center button without leaving the screen and refreshes finance totals", async () => {
    const router = renderAt("/");
    await findOverview();
    expect(server.calls("GET /api/v1/category-groups")).toHaveLength(0);
    const nav = within(document.querySelector('[data-slot="bottom-navigation"]') as HTMLElement);
    const plus = nav.getByRole("button", { name: "Log transaction" });
    expect(
      nav.getByRole("link", { name: "Transactions" }).compareDocumentPosition(plus) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      plus.compareDocumentPosition(nav.getByRole("link", { name: "Budgets" })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    queryClient.setQueryData(["finance", "budgets", "2026-10"], {});
    queryClient.setQueryData(["finance", "transactions", "summary", "2026-10"], {});
    const { drawer, trigger } = await openLog();
    for (const key of ["1", "2", "3", "Decimal point", "4", "5", "Delete last digit", "5"])
      await userEvent.click(drawer.getByRole("button", { name: key }));
    expect((drawer.getByLabelText("Amount") as HTMLInputElement).value).toBe("123.45");
    await chooseCategory("Groceries");
    await userEvent.type(drawer.getByLabelText("Note"), "Market trip");
    expect(drawer.queryByRole("group", { name: "Amount keypad" })).toBeNull();
    await userEvent.click(drawer.getByRole("button", { name: "Show keypad" }));
    expect(drawer.getByRole("group", { name: "Amount keypad" })).toBeTruthy();

    await userEvent.click(drawer.getByRole("button", { name: "Save Expense -123.45" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Quick Entry" })).toBeNull());
    expect((await screen.findByText(/Expense of .*added to Groceries/)).textContent).toBe(
      "Expense of 123.45 added to Groceries.",
    );
    expect(await server.calls("POST /api/v1/transactions")[0]!.json()).toEqual({
      type: "expense",
      amount: "123.45",
      date: todayIn("Asia/Yangon"),
      categoryId: expenseId,
      note: "Market trip",
    });
    expect(router.state.location.pathname).toBe("/");
    expect(queryClient.getQueryState(["finance", "budgets", "2026-10"])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["finance", "transactions", "summary", "2026-10"])?.isInvalidated).toBe(
      true,
    );
    expect(document.activeElement).toBe(trigger);
  });
  it("keeps a picked date through a type change and submits it with the transaction", async () => {
    renderAt("/");
    const { drawer } = await openLog();
    const date = drawer.getByRole("button", { name: "Date" }) as HTMLButtonElement;
    const today = todayIn("Asia/Yangon");
    expect(date.value).toBe(today);
    expect(date.textContent).toBe("Today");
    await userEvent.click(date);
    await screen.findByRole("grid", {}, { timeout: 3000 });
    await userEvent.keyboard("{ArrowLeft}{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Choose date" })).toBeNull());

    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const chosen = yesterday.toISOString().slice(0, 10);
    expect(date.value).toBe(chosen);
    expect(drawer.getByRole("group", { name: "Amount keypad" })).toBeTruthy();
    await userEvent.click(drawer.getByRole("radio", { name: "Income" }));
    await chooseCategory("Salary");
    await userEvent.click(drawer.getByRole("button", { name: "5" }));
    await userEvent.click(drawer.getByRole("button", { name: "Save Income +5.00" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Quick Entry" })).toBeNull());
    expect(await server.calls("POST /api/v1/transactions")[0]!.json()).toMatchObject({
      type: "income",
      date: chosen,
    });
  });
  it("validates, switches category type, accepts keyboard input, and keeps a failed draft for retry", async () => {
    renderAt("/");
    const { drawer } = await openLog();
    await userEvent.click(drawer.getByRole("button", { name: "Save Expense" }));
    expect(server.calls("POST /api/v1/transactions")).toHaveLength(0);
    expect(await drawer.findByText("Choose a category.")).toBeTruthy();
    await userEvent.click(drawer.getByLabelText("Amount"));
    await userEvent.keyboard("42.");
    await chooseCategory("Groceries");
    await userEvent.click(drawer.getByRole("radio", { name: "Income" }));
    expect(drawer.queryByRole("radio", { name: "Groceries" })).toBeNull();
    expect(drawer.getByRole("radio", { name: "Salary" }).getAttribute("aria-checked")).toBe("false");
    await chooseCategory("Salary");
    server.on("POST /api/v1/transactions", () =>
      json(500, { error: { code: "INTERNAL_ERROR", message: "Couldn't save this transaction." } }),
    );
    await userEvent.click(drawer.getByRole("button", { name: "Save Income +42.00" }));
    expect(await drawer.findByText("Couldn't save this transaction.")).toBeTruthy();
    expect((drawer.getByLabelText("Amount") as HTMLInputElement).value).toBe("42");
    expect(drawer.getByRole("radio", { name: "Salary" }).getAttribute("aria-checked")).toBe("true");
    let finish: (() => void) | undefined;
    server.on("POST /api/v1/transactions", async (request) => {
      const values = await request.json();
      return new Promise<Response>((resolve) => {
        finish = () => resolve(json(201, savedTransaction(values)));
      });
    });
    await userEvent.click(drawer.getByRole("button", { name: "Save Income +42.00" }));
    await waitFor(() => expect(finish).toBeTypeOf("function"));
    expect((drawer.getByRole("button", { name: "Saving…" }) as HTMLButtonElement).disabled).toBe(true);
    expect((drawer.getByRole("button", { name: "1" }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => finish!());
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Quick Entry" })).toBeNull());
    expect(await server.calls("POST /api/v1/transactions")[1]!.json()).toMatchObject({
      type: "income",
      amount: "42.00",
      categoryId: incomeId,
    });
  });
  it("fills the form from a scanned receipt, keeping what was typed during the scan", async () => {
    const receipt = {
      id: "66666666-6666-4666-8666-666666666666",
      extractionVersion: 1,
      status: "needs_review",
      draft: { merchant: "Fresh Market", date: "2026-10-01", total: "325.00", warnings: [] },
      error: null,
      rawText: "TOTAL 325.00",
      transactionId: null,
      imageUrl: "/receipts/66666666-6666-4666-8666-666666666666/image",
      createdAt: "2026-10-01T00:00:00.000Z",
    };
    let scanned = false;
    const current = () => (scanned ? receipt : { ...receipt, status: "processing", draft: null });
    server.on("POST /api/v1/receipts", () => json(202, { data: current(), duplicate: false }));
    server.on(`GET /api/v1/receipts/${receipt.id}`, () => json(200, { data: current() }));
    renderAt("/");
    const { drawer } = await openLog();
    await userEvent.upload(
      drawer.getByLabelText("Receipt image"),
      new File(["image"], "receipt.png", { type: "image/png" }),
    );
    expect(await drawer.findByText("Scanning receipt…")).toBeTruthy();
    await userEvent.type(drawer.getByLabelText("Note"), "Dinner");
    scanned = true;
    expect(await drawer.findByText("Receipt scanned", undefined, { timeout: 4000 })).toBeTruthy();
    const summary = within(drawer.getByLabelText("Scanned receipt"));
    expect(summary.getByText("Fresh Market")).toBeTruthy();
    expect(summary.getByText(formatCalendarDate("2026-10-01"))).toBeTruthy();
    expect(summary.getByText("325.00")).toBeTruthy();
    expect((drawer.getByLabelText("Amount") as HTMLInputElement).value).toBe("325");
    const date = drawer.getByRole("button", { name: "Date" }) as HTMLButtonElement;
    expect(date.value).toBe("2026-10-01");
    await userEvent.click(date);
    await userEvent.click(await screen.findByRole("button", { name: "Today" }));
    expect(date.value).toBe(todayIn("Asia/Yangon"));
    expect((drawer.getByLabelText("Note") as HTMLInputElement).value).toBe("Dinner");
    await userEvent.click(drawer.getByRole("button", { name: "Remove receipt" }));
    expect(drawer.queryByLabelText("Scanned receipt")).toBeNull();
  });
  it("shows a local retry when categories fail to load and resets after dismissal", async () => {
    server.on("GET /api/v1/category-groups", () =>
      json(404, { error: { code: "NOT_FOUND", message: "Unavailable" } }),
    );
    renderAt("/");
    await findOverview();
    const nav = within(document.querySelector('[data-slot="bottom-navigation"]') as HTMLElement);
    await userEvent.click(nav.getByRole("button", { name: "Log transaction" }));
    const drawer = within(await screen.findByRole("dialog", { name: "Quick Entry" }));
    expect(await drawer.findByText("Couldn't load categories. Please try again.")).toBeTruthy();
    server.on("GET /api/v1/category-groups", () => json(200, { data: groups }));
    await userEvent.click(drawer.getByRole("button", { name: "Retry" }));
    await drawer.findByRole("group", { name: "Amount keypad" });
    await userEvent.click(drawer.getByRole("button", { name: "9" }));
    await userEvent.click(drawer.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Quick Entry" })).toBeNull());
    const reopened = await openLog();
    expect((reopened.drawer.getByLabelText("Amount") as HTMLInputElement).value).toBe("");
    expect(server.calls("POST /api/v1/transactions")).toHaveLength(0);
  });
});

describe("currency settings", () => {
  it("opens the picker from settings and filters by region and country", async () => {
    session = sessionFixture({ currency: "THB" });
    server.on("GET /api/v1/category-groups", () => json(200, { data: [] }));
    server.on("GET /api/v1/me", () => json(200, { ...session!.user, hasFinancialRecords: false }));
    renderAt("/settings");
    expect(await screen.findByText(/0 total categories/)).toBeTruthy();
    await userEvent.click(screen.getByRole("link", { name: /Currency.*Thai Baht/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Asia" }));
    expect(screen.queryByRole("button", { name: /US Dollar/ })).toBeNull();
    await userEvent.type(screen.getByRole("searchbox"), "japan");
    expect(screen.queryByRole("button", { name: /Thai Baht/ })).toBeNull();
    expect(screen.getByRole("button", { name: /Japanese Yen/ })).toBeTruthy();
    await userEvent.click(screen.getByRole("link", { name: "Back to Settings" }));
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeTruthy();
  });

  it("updates the device preview for a locked account without writing to the profile", async () => {
    session = sessionFixture({ currency: "USD" });
    server.on("GET /api/v1/me", () => json(200, { ...session!.user, hasFinancialRecords: true }));
    server.on("GET /api/v1/category-groups", () => json(200, { data: [] }));
    renderAt("/settings/currency");
    try {
      await userEvent.click(await screen.findByRole("radio", { name: /After/ }));
      await userEvent.click(screen.getByRole("radio", { name: "Hide .00" }));
      await userEvent.click(screen.getByRole("radio", { name: "Show code" }));
      expect(screen.getByText("43,200 USD")).toBeTruthy();
      expect(screen.getByText("-12.50 USD")).toBeTruthy();
      await userEvent.click(screen.getByRole("link", { name: "Back to Settings" }));
      expect(await screen.findByText("43,200 USD")).toBeTruthy();
      expect(server.calls("PATCH /api/v1/me/currency")).toHaveLength(0);
    } finally {
      useCurrencyDisplay.setState({}, true);
    }
  });

  it("retains the saved code when a change fails", async () => {
    session = sessionFixture({ currency: "EUR" });
    server.on("GET /api/v1/me", () => json(200, { ...session!.user, hasFinancialRecords: false }));
    server.on("PATCH /api/v1/me/currency", () =>
      json(400, { error: { code: "VALIDATION_ERROR", message: "Choose another currency." } }),
    );
    renderAt("/settings/currency");
    await userEvent.click(await screen.findByRole("button", { name: /US Dollar/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Choose another currency.");
    expect(queryClient.getQueryData<{ user: { currency: string } }>(["auth", "session"])?.user.currency).toBe(
      "EUR",
    );
  });
  it("opens from the overview, previews JPY, and applies it to the session", async () => {
    server.on("GET /api/v1/me", () =>
      json(200, { ...session!.user, currency: null, hasFinancialRecords: false }),
    );
    server.on("PATCH /api/v1/me/currency", async (request) => {
      expect(await request.json()).toEqual({ currency: "JPY", expectedCurrency: null });
      session = sessionFixture({ currency: "JPY" });
      return json(200, { ...session.user, hasFinancialRecords: false });
    });
    renderAt("/");
    await userEvent.click(await screen.findByRole("link", { name: "Choose currency" }));
    await userEvent.click(await screen.findByRole("button", { name: /Japanese Yen/ }));
    expect(screen.getByText("¥43,200")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(
        queryClient.getQueryData<{ user: { currency: string } }>(["auth", "session"])?.user.currency,
      ).toBe("JPY"),
    );
  });
  it("submits the reviewed fractional limit with the first JPY selection", async () => {
    const rule = {
      id: crypto.randomUUID(),
      category: "Groceries",
      month: "0000-01",
      amount: "10.50",
      singleMonth: false,
    };
    server.on("GET /api/v1/me", () =>
      json(200, { ...session!.user, currency: null, hasFinancialRecords: true, fractionalBudgets: [rule] }),
    );
    server.on("PATCH /api/v1/me/currency", () =>
      json(200, { ...session!.user, currency: "JPY", hasFinancialRecords: true }),
    );
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    renderAt("/settings/currency");
    await userEvent.click(await screen.findByRole("button", { name: /Japanese Yen/ }));
    await userEvent.type(screen.getByLabelText(/Groceries .*Original recurring limit/), "10");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(server.calls("PATCH /api/v1/me/currency")).toHaveLength(1));
    expect(await server.calls("PATCH /api/v1/me/currency")[0]!.json()).toEqual({
      currency: "JPY",
      expectedCurrency: null,
      budgetCorrections: [{ id: rule.id, previousAmount: "10.50", amount: "10" }],
    });
    confirm.mockRestore();
  });

  it("locks a saved currency when the account has records", async () => {
    session = sessionFixture({ currency: "USD" });
    server.on("GET /api/v1/me", () => json(200, { ...session!.user, hasFinancialRecords: true }));
    renderAt("/settings/currency");
    const picker = await screen.findByRole("button", { name: /Japanese Yen/ });
    expect((picker as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });
});
