import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ToggleGroup } from "radix-ui";
import type { Category } from "@keepitbalance/shared/finance";
import { FieldError } from "@/shared/components/ui/field";
import { cn } from "@/shared/lib/utils";
import { CategoryIcon } from "../../../shared/components/CategoryIcon";

const COLLAPSED_SLOTS = 6;

const tile =
  "flex h-12 min-w-0 items-center gap-2 rounded-xl border px-2.5 text-left text-body font-semibold outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring active:scale-95 disabled:opacity-50";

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
                "border-transparent bg-muted data-[state=on]:border-foreground data-[state=on]:bg-card",
              )}
            >
              <CategoryIcon icon={category.icon} name={category.name} categoryId={category.id} />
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
            className={cn(tile, "justify-center border-dashed border-border text-muted-foreground")}
          >
            {expanded ? (
              <ChevronUp className="size-4" aria-hidden />
            ) : (
              <ChevronDown className="size-4" aria-hidden />
            )}
            {expanded ? "Less" : "More"}
          </button>
        )}
      </div>
      <FieldError id="quick-transaction-category-error" errors={[error]} />
    </div>
  );
}
