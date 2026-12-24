import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { Brand } from "./Brand.tsx";

export function Header({ actions, mobileOnly }: { actions?: ReactNode; mobileOnly?: boolean }) {
  return (
    <header
      className={cn(
        mobileOnly && "md:hidden",
        "sticky top-0 z-30 flex h-(--app-mobile-header-height) shrink-0 items-center gap-2 border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] backdrop-blur-xl sm:px-6 md:h-16 md:px-10 md:pt-0",
      )}
    >
      <div className="flex min-h-11 min-w-0 flex-1 items-center md:hidden [&_a]:min-h-11">
        <Brand />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1 md:gap-1.5 [&_[data-slot=button]]:size-11 md:[&_[data-slot=button]]:size-9">
        {actions}
      </div>
    </header>
  );
}
