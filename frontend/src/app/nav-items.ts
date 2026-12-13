import { lazyBillsPage, lazyFinanceOverviewPage } from "@/modules/finance";
import type { NavItem } from "@/modules/shell";
import { BillsIcon, BudgetsIcon, OverviewIcon, TransactionsIcon } from "./nav-icons.tsx";

type LazyPage = () => Promise<{ loader: () => Promise<unknown> }>;

const preloadPage = (lazyPage: LazyPage) => () => lazyPage().then((page) => page.loader());

export const navItems: NavItem[] = [
  {
    label: "Overview",
    to: "/finance",
    end: true,
    icon: OverviewIcon,
    preload: preloadPage(lazyFinanceOverviewPage),
  },
  { label: "Transactions", to: "/finance/transactions", icon: TransactionsIcon },
  { label: "Budgets", to: "/finance/budgets", icon: BudgetsIcon },
  { label: "Bills", to: "/finance/bills", icon: BillsIcon, preload: preloadPage(lazyBillsPage) },
];
