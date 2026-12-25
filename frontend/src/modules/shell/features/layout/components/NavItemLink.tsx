import { NavLink } from "react-router";
import { cn } from "@/shared/lib/utils";
import type { NavItem } from "../nav-item.ts";

type NavItemVariant = "sidebar" | "compact" | "bottom";

type NavItemLinkProps = {
  item: NavItem;
  variant: NavItemVariant;
};

const layoutClasses: Record<NavItemVariant, string> = {
  sidebar: "h-11 gap-3 rounded-lg px-4 text-sm",
  compact: "size-11 justify-center rounded-lg",
  bottom:
    "min-w-0 flex-1 flex-col justify-center gap-1 rounded-lg px-0.5 text-[0.625rem] leading-3.5 font-medium",
};

const activeClasses: Record<NavItemVariant, string> = {
  sidebar: "bg-brand-subtle font-semibold text-brand",
  compact: "bg-brand-subtle text-brand",
  bottom: "font-semibold text-foreground",
};

const idleClasses: Record<NavItemVariant, string> = {
  sidebar: "text-muted-foreground hover:bg-brand-subtle/60 hover:text-foreground",
  compact: "text-muted-foreground hover:bg-brand-subtle/60 hover:text-foreground",
  bottom: "text-muted-foreground hover:text-foreground",
};

export function NavItemLink({ item, variant }: NavItemLinkProps) {
  const { label, to, end, icon: Icon, preload, comingSoon } = item;
  const layout = cn(
    "flex items-center transition-[background-color,color,scale] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring active:duration-75 motion-safe:active:scale-[0.97]",
    layoutClasses[variant],
  );
  const hideLabel = variant === "compact";

  const renderContent = (isActive: boolean) => (
    <>
      <span
        className={cn(
          "flex items-center justify-center",
          variant === "bottom" && "h-8 w-14 rounded-lg transition-colors",
          variant === "bottom" && isActive && "bg-brand-subtle text-brand",
        )}
      >
        <Icon
          className={cn(
            "shrink-0",
            variant === "bottom" ? "size-6" : "size-5",
            !isActive && "text-(--mascot-outline)",
          )}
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
