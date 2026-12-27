import { replace, type LoaderFunctionArgs, type RouteObject } from "react-router";
import {
  AuthLayout,
  guestOnly,
  lazyForgotPasswordPage,
  lazyLoginPage,
  lazyCurrencySettingsPage,
  lazyResetPasswordPage,
  lazySignupPage,
  lazyVerifiedPage,
  requireSession,
} from "@/modules/auth";
import { financeRoute } from "@/modules/finance";
import { NotFoundPage, PageLoader, RouteErrorBoundary } from "@/modules/shell";
import { AppShell } from "./AppShell.tsx";

export const routes: RouteObject[] = [
  {
    path: "/",
    middleware: [requireSession],
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: PageLoader,
    children: [
      {
        Component: AppShell,
        children: [
          {
            ErrorBoundary: RouteErrorBoundary,
            children: [
              financeRoute,
              {
                path: "settings",
                lazy: async () => ({ Component: (await import("./SettingsPage")).SettingsPage }),
              },
              { path: "settings/currency", lazy: lazyCurrencySettingsPage },
              ...["", "transactions", "categories", "budgets", "bills"].map((page) => ({
                path: page ? `finance/${page}` : "finance",
                Component: PageLoader,
                loader: ({ request }: LoaderFunctionArgs) =>
                  replace(`/${page}${new URL(request.url).search}`),
              })),
            ],
          },
        ],
      },
      { path: "*", Component: NotFoundPage },
    ],
  },
  {
    Component: AuthLayout,
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: PageLoader,
    children: [
      {
        middleware: [guestOnly],
        children: [
          { path: "login", lazy: lazyLoginPage },
          { path: "signup", lazy: lazySignupPage },
          ...(import.meta.env.DEV ? [{ path: "forgot-password", lazy: lazyForgotPasswordPage }] : []),
        ],
      },
      ...(import.meta.env.DEV
        ? [
            { path: "reset-password", lazy: lazyResetPasswordPage },
            { path: "verified", lazy: lazyVerifiedPage },
          ]
        : []),
    ],
  },
];
