import { NavLink } from "react-router";
import { cn } from "@/shared/lib/utils";
import type { NavItem } from "../nav-item.ts";

type NavItemVariant = "sidebar" | "compact" | "bottom";

type NavItemLinkProps = {
  item: NavItem;
  variant: NavItemVariant;
};

const layoutClasses: Record<NavItemVariant, string> = {
  sidebar: "h-11 gap-3 rounded-full px-4 text-sm",
  compact: "size-11 justify-center rounded-full",
  bottom:
    "min-h-16 min-w-0 flex-1 flex-col justify-center gap-1 rounded-xl px-1 py-1 text-caption",
};

const activeClasses: Record<NavItemVariant, string> = {
  sidebar: "bg-sidebar-primary font-semibold text-sidebar-primary-foreground",
  compact: "bg-sidebar-primary text-sidebar-primary-foreground",
  bottom: "font-semibold text-foreground",
};

const idleClasses: Record<NavItemVariant, string> = {
  sidebar: "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
  compact: "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
  bottom: "text-muted-foreground hover:text-foreground",
};

export function NavItemLink({ item, variant }: NavItemLinkProps) {
  const { label, to, end, icon: Icon, preload, comingSoon } = item;
  const layout = cn(
    "flex items-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
    layoutClasses[variant],
  );
  const hideLabel = variant === "compact";

  const renderContent = (isActive: boolean) => (
    <>
      <span
        className={cn(
          "flex items-center justify-center",
          variant === "bottom" && "h-8 w-12 rounded-full transition-colors",
          variant === "bottom" && isActive && "bg-sidebar-primary text-sidebar-primary-foreground",
        )}
      >
        <Icon
          className={cn("shrink-0", variant === "bottom" ? "size-5" : "size-4")}
          strokeWidth={isActive ? 2.25 : 1.75}
          aria-hidden
        />
      </span>
      <span className={cn(variant === "bottom" && "max-w-full truncate", hideLabel && "sr-only")}>
        {label}
      </span>
      {comingSoon && (
        <>
          <span className="sr-only">(coming soon)</span>
          {variant === "sidebar" && (
            <span
              aria-hidden
              className="ml-auto rounded-full border px-1.5 py-px text-[0.625rem] font-medium tracking-wide uppercase"
            >
              Soon
            </span>
          )}
        </>
      )}
    </>
  );

  if (comingSoon) {
    return (
      <span
        aria-disabled="true"
        title={`${label}: coming soon`}
        className={cn(layout, "cursor-not-allowed text-muted-foreground/70")}
      >
        {renderContent(false)}
      </span>
    );
  }

  const handleIntent = preload ? () => void preload().catch(() => {}) : undefined;

  return (
    <NavLink
      to={to}
      end={end ?? to === "/"}
      title={hideLabel ? label : undefined}
      onPointerEnter={handleIntent}
      onFocus={handleIntent}
      className={({ isActive }) => cn(layout, isActive ? activeClasses[variant] : idleClasses[variant])}
    >
      {({ isActive }) => renderContent(isActive)}
    </NavLink>
  );
}
