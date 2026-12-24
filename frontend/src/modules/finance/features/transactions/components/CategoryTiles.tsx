import { useState } from "react";
import { ChevronUp, LayoutGrid } from "lucide-react";
import { ToggleGroup } from "radix-ui";
import type { Category } from "@keepitbalance/shared/finance";
import { FieldError } from "@/shared/components/ui/field";
import { cn } from "@/shared/lib/utils";
import { CategoryIcon } from "../../../shared/components/CategoryIcon";

const COLLAPSED_SLOTS = 6;

const tile =
  "flex h-12 min-w-0 dark:[@media(min-height:740px)]:h-[3.375rem] dark:[--tile-radius:1.125rem] items-center gap-1 rounded-(--tile-radius) [--tile-radius:var(--radius-2xl)] border px-1.5 min-[25rem]:gap-2 min-[25rem]:px-2.5 text-left text-body font-medium dark:font-semibold dark:min-[25rem]:text-sm outline-none transition-[scale,background-color,border-color] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-95 disabled:opacity-50";

type CategoryTilesProps = {
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  error?: { message?: string };
  disabled?: boolean;
};

export function CategoryTiles({ categories, value, onChange, error, disabled }: CategoryTilesProps) {
  const [expanded, setExpanded] = useState(false);
  const overflowing = categories.length > COLLAPSED_SLOTS;
  let visible = categories;
  if (overflowing && !expanded) {
    visible = categories.slice(0, COLLAPSED_SLOTS - 1);
    const selected = categories.find((category) => category.id === value);
    // A hidden choice, such as a suggested one, takes the last slot so it stays visible.
    if (selected && !visible.includes(selected)) visible = [...visible.slice(0, -1), selected];
  }

  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-3 gap-2">
        <ToggleGroup.Root
          type="single"
          aria-label="Category"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "quick-transaction-category-error" : undefined}
          value={value}
          // Pressing the chosen tile again must not clear it.
          onValueChange={(next) => next && onChange(next)}
          disabled={disabled}
          className="contents"
        >
          {visible.map((category) => (
            <ToggleGroup.Item
              key={category.id}
              value={category.id}
              className={cn(
                tile,
                "border-border bg-card text-card-foreground data-[state=on]:border-brand data-[state=on]:bg-brand-subtle dark:data-[state=on]:border-income",
              )}
            >
              <CategoryIcon
                className="size-6 min-[25rem]:size-8 dark:size-7 dark:min-[25rem]:size-8"
                icon={category.icon}
                name={category.name}
                categoryId={category.id}
              />
              <span className="line-clamp-2 min-w-0 break-words">{category.name}</span>
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
        {overflowing && (
          <button
            type="button"
            disabled={disabled}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className={cn(
              tile,
              "relative justify-center border-transparent bg-muted/60 text-muted-foreground",
            )}
          >
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full overflow-visible fill-none stroke-muted-foreground/50"
            >
              <rect
                width="100%"
                height="100%"
                className="[rx:calc(var(--tile-radius)-1px)]"
                pathLength="100"
                strokeDasharray="1 1"
              />
            </svg>
            <span className="relative grid shrink-0 place-items-center dark:size-7 dark:before:absolute dark:before:inset-[7%] dark:before:rotate-45 dark:before:rounded-[25%] dark:before:bg-background/30 dark:min-[25rem]:size-8">
              {expanded ? (
                <ChevronUp className="relative size-4" aria-hidden />
              ) : (
                <LayoutGrid className="relative size-4" aria-hidden />
              )}
            </span>
            {expanded ? "Less" : `More +${categories.length - visible.length}`}
          </button>
        )}
      </div>
      <FieldError id="quick-transaction-category-error" errors={[error]} />
    </div>
  );
}
