import { Link, Outlet, useLocation, useSearchParams } from "react-router";
import { ArrowLeft } from "lucide-react";

export function FinanceLayout() {
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const month = params.get("month");
  const overview = month ? `/?${new URLSearchParams({ month })}` : "/";
  const path = pathname.replace(/\/$/, "") || "/";
  const showBack = path !== "/" && path !== "/categories";
  const showManageCategories = path === "/bills";
  return (
    <div className="@container/finance flex w-full min-w-0 flex-col gap-4 sm:gap-8">
      {(showBack || showManageCategories) && (
        <div
          className={showManageCategories ? "flex min-w-0 items-center justify-between gap-3" : "md:hidden"}
        >
          {showBack && (
            <Link
              to={overview}
              className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Finance overview
            </Link>
          )}
          {showManageCategories && (
            <Link
              className="ml-auto text-sm underline underline-offset-4"
              to="/categories"
              state={{ returnTo: pathname + search }}
            >
              Manage categories
            </Link>
          )}
        </div>
      )}
      <Outlet />
    </div>
  );
}
