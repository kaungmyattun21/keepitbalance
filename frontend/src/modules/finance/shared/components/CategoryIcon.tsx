import type { CategoryIconName } from "@keepitbalance/shared/finance";
import { cn } from "@/shared/lib/utils";
import { categoryIconOptions } from "../category-icons";
import { categorySwatch, neutralSwatch } from "../category-swatch";

export function CategoryIcon({
  icon,
  categoryId,
  className,
  variant = "badge",
}: {
  icon?: string | null;
  categoryId?: string;
  className?: string;
  variant?: "badge" | "plain";
}) {
  if (!icon || !Object.hasOwn(categoryIconOptions, icon)) return null;
  const { icon: Icon } = categoryIconOptions[icon as CategoryIconName];
  const swatch = categoryId ? categorySwatch(categoryId) : neutralSwatch;
  if (variant === "plain")
    return <Icon className={cn("size-4 shrink-0", swatch.badge, "bg-transparent", className)} aria-hidden />;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full",
        swatch.badge,
        className,
      )}
    >
      <Icon className="size-4" strokeWidth={1.8} />
    </span>
  );
}
