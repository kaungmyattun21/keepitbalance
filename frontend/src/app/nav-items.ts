import { ArrowLeftRight, CalendarClock, ChartPie, LayoutGrid } from "lucide-react";
import { lazyBillsPage, lazyFinanceOverviewPage } from "@/modules/finance";
import type { NavItem } from "@/modules/shell";

type LazyPage = () => Promise<{ loader: () => Promise<unknown> }>;

const preloadPage = (lazyPage: LazyPage) => () => lazyPage().then((page) => page.loader());

export const navItems: NavItem[] = [
  {
    label: "Overview",
    to: "/finance",
    end: true,
    icon: LayoutGrid,
    preload: preloadPage(lazyFinanceOverviewPage),
  },
  { label: "Transactions", to: "/finance/transactions", icon: ArrowLeftRight },
  { label: "Budgets", to: "/finance/budgets", icon: ChartPie },
  { label: "Bills", to: "/finance/bills", icon: CalendarClock, preload: preloadPage(lazyBillsPage) },
];
