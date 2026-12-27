import { currencySchema } from "@keepitbalance/shared/currency";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Monitor, Moon, Sun, Tags } from "lucide-react";
import { Link } from "react-router";
import { useCurrentUser } from "@/modules/auth";
import { categoryGroupsQuery } from "@/modules/finance";
import { useThemeStore } from "@/modules/shell";
import { CurrencyBadge } from "@/shared/components/CurrencyBadge";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import { currencies } from "@/shared/lib/currencies";
import { useCurrencyDisplay } from "@/shared/lib/currency-display";
import { formatMoney } from "@/shared/lib/format";

const row = "flex min-h-22 items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6";
const linkRow =
  row +
  " transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring outline-none";

export function SettingsPage() {
  const user = useCurrentUser();
  const currency = currencySchema.safeParse(user.currency).data;
  const display = useCurrencyDisplay();
  const { data: groups } = useQuery(categoryGroupsQuery);
  const count = groups?.reduce((sum, group) => sum + group.categories.length, 0);
  const { theme, setTheme } = useThemeStore();
  const Icon = { light: Sun, dark: Moon, system: Monitor }[theme];
  const dark =
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <div className="space-y-6">
      <DocumentTitle title="Settings" />
      <header>
        <h1 className="font-heading text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-muted-foreground">
          Workspace preferences · Display settings saved on this device
        </p>
      </header>
      <div className="divide-y overflow-hidden rounded-2xl border bg-card">
        <Link to="/settings/currency" className={linkRow}>
          <CurrencyBadge code={currency ?? null} />
          <div className="flex-1">
            <h2 className="font-semibold">Currency</h2>
            <p className="text-sm text-muted-foreground">
              {currency ? (
                <>
                  {currencies[currency].name} · {currency} ·{" "}
                  <span className="font-heading">{formatMoney("43200", { currency, display })}</span>
                </>
              ) : (
                "Choose a currency"
              )}
            </p>
          </div>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
        <Link to="/categories" state={{ returnTo: "/settings" }} className={linkRow}>
          <span className="m-1 grid size-11 shrink-0 rotate-45 place-items-center rounded-xl bg-emerald-tint text-emerald">
            <Tags className="size-5 -rotate-45" aria-hidden />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">Categories</h2>
            <p className="text-sm text-muted-foreground">
              {count !== undefined && `${count} total ${count === 1 ? "category" : "categories"} · `}Icons,
              colors &amp; groups
            </p>
          </div>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
        <div className={row}>
          <span className="m-1 grid size-11 shrink-0 rotate-45 place-items-center rounded-xl bg-sapphire-tint text-sapphire">
            <Icon className="size-5 -rotate-45" aria-hidden />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">Appearance</h2>
            <p className="text-sm text-muted-foreground">
              {theme === "system"
                ? "Follow system theme"
                : dark
                  ? "Dark mineral theme"
                  : "Light mineral alabaster theme"}
            </p>
          </div>
          <Button
            variant="secondary"
            size="lg"
            className="rounded-xl px-3 sm:px-4"
            onClick={() => setTheme(dark ? "light" : "dark")}
          >
            Switch {dark ? "Light" : "Dark"}
          </Button>
        </div>
      </div>
    </div>
  );
}
