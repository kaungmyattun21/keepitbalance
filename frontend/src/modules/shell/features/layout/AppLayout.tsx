import { ViewTransition, type ReactNode } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigation } from "react-router";
import { MAIN_CONTENT_ID, SkipLink } from "@/shared/components/SkipLink";
import { useBelowBreakpoint } from "@/shared/lib/use-below-breakpoint";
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
  const { location: destination } = useNavigation();
  const isMobile = useBelowBreakpoint("48rem");
  const pageTransition = isMobile ? "none" : "page";
  const leaving = destination && destination.pathname !== pathname;
  const actions = (
    <>
      <ThemeToggle />
      {headerActions}
    </>
  );
  return (
    <div className="flex min-h-dvh flex-col bg-background md:min-h-svh md:flex-row">
      <SkipLink />
      <NavigationProgress />
      <Sidebar navItems={navItems} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header actions={actions} />
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="min-w-0 flex-1 pt-5 pr-[max(1.25rem,env(safe-area-inset-right))] pb-3 pl-[max(1.25rem,env(safe-area-inset-left))] outline-none sm:px-6 md:px-10 md:pt-10 md:pb-16"
        >
          <div className="mx-auto w-full max-w-5xl">
            {banner}
            <ViewTransition key={pathname} enter={pageTransition} exit={pageTransition} update="none">
              <div
                className={isMobile ? "mobile-page" : "motion-safe:animate-page-fade"}
                data-leaving={leaving || undefined}
              >
                <Outlet />
              </div>
            </ViewTransition>
          </div>
        </main>
      </div>
      <BottomNav navItems={navItems} action={bottomAction} />
      <ScrollRestoration />
    </div>
  );
}
