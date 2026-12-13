import { cn } from "@/shared/lib/utils";
import { resolveCategoryIcon } from "../category-icons";
import { categorySwatch, neutralSwatch } from "../category-swatch";
import { CategoryLogo } from "./CategoryLogo";

export function CategoryIcon({
  icon,
  name,
  categoryId,
  className,
}: {
  icon?: string | null;
  name?: string;
  categoryId?: string;
  className?: string;
}) {
  const swatch = categoryId ? categorySwatch(categoryId) : neutralSwatch;
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex size-8 shrink-0 items-center justify-center", className)}
    >
      <span className={cn("absolute inset-[8%] rotate-45 rounded-[25%]", swatch.badge)} />
      <CategoryLogo name={resolveCategoryIcon(icon, name)} className="relative size-3/5" />
    </span>
  );
}
