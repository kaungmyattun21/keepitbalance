import { UserMenu, VerifyEmailBanner } from "@/modules/auth";
import { QuickTransactionEntry } from "@/modules/finance";
import { AppLayout, ThemeToggle } from "@/modules/shell";
import { navItems } from "./nav-items.ts";

export function AppShell() {
  return (
    <AppLayout
      navItems={navItems}
      headerActions={<UserMenu />}
      banner={<VerifyEmailBanner />}
      bottomAction={<QuickTransactionEntry headerAction={<ThemeToggle />} />}
    />
  );
}
