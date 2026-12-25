import type { ReactNode } from "react";
import { Outlet, ScrollRestoration, useLocation, useMatches } from "react-router";
import { MAIN_CONTENT_ID, SkipLink } from "@/shared/components/SkipLink";
import { ThemeToggle } from "../theme/ThemeToggle.tsx";
import { BottomNav } from "./components/BottomNav.tsx";
import { Header } from "./components/Header.tsx";
import { NavigationProgress } from "./components/NavigationProgress.tsx";
import { Sidebar } from "./components/Sidebar.tsx";
import type { NavItem } from "./nav-item.ts";

type AppLayoutProps = {
  navItems: NavItem[];
  headerActions?: ReactNode;
  banner?: ReactNode;
  bottomAction?: ReactNode;
};

export function AppLayout({ navItems, headerActions, banner, bottomAction }: AppLayoutProps) {
  const { pathname } = useLocation();
  const inlineHeader = useMatches().some((match) => match.handle === "inlineHeader");
  const actions = (
    <>
      <ThemeToggle />
      {headerActions}
    </>
  );
  return (
    <div className="flex min-h-svh bg-background">
      <SkipLink />
      <NavigationProgress />
      <Sidebar navItems={navItems} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header actions={actions} mobileOnly={inlineHeader} />
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="min-w-0 flex-1 pt-5 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[calc(var(--app-bottom-nav-height)+1.5rem)] pl-[max(1.25rem,env(safe-area-inset-left))] outline-none sm:px-6 md:px-10 md:pt-10 md:pb-16"
        >
          <div className={inlineHeader ? "mx-auto w-full max-w-[70rem]" : "mx-auto w-full max-w-5xl"}>
            {banner}
            <div key={pathname} className="motion-safe:animate-rise">
              <Outlet context={inlineHeader ? actions : null} />
            </div>
          </div>
        </main>
      </div>
      <BottomNav navItems={navItems} action={bottomAction} />
      <ScrollRestoration />
    </div>
  );
}
