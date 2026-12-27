import type { Category, TransactionType } from "@keepitbalance/shared/finance";
import { LayoutGrid, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { CategoryIcon } from "../../../shared/components/CategoryIcon";
import { useBelowBreakpoint } from "@/shared/lib/use-below-breakpoint";
import type { TransactionFilters as Filters } from "../types";

type Props = {
  categories: Category[];
  filters: Filters;
  onChange: (filters: Filters) => void;
};

const types = [
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
] as const;

export function TransactionFilters({ categories, filters, onChange }: Props) {
  const { type, categoryId } = filters;
  const useChips = useBelowBreakpoint("40rem");
  const selected = categories.find((category) => category.id === categoryId);
  const categoryRow = useRef<HTMLDivElement>(null);
  const groups = types
    .filter(({ value }) => !type || type === value)
    .map(({ value, label }) => ({
      value,
      label,
      options: categories.filter((category) => category.type === value),
    }))
    .filter(({ options }) => options.length > 0);

  // Keep a selection from a budget link or browser history visible without moving the page.
  useEffect(() => {
    const row = categoryRow.current;
    const active = row?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!row || !active) return;
    row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [categoryId, type, categories, useChips]);

  function changeType(nextType?: TransactionType) {
    onChange({
      type: nextType,
      categoryId: !nextType || selected?.type === nextType ? categoryId : undefined,
    });
  }

  return (
    <div role="group" aria-label="Transaction filters" className="flex flex-wrap items-center gap-2">
      <div className="flex min-w-0 flex-1 rounded-xl border bg-muted/50 p-1 sm:flex-none">
        {[{ value: undefined, label: "All" }, ...types].map(({ value, label }) => (
          <Button
            key={label}
            type="button"
            size="sm"
            variant={type === value ? "secondary" : "ghost"}
            aria-pressed={type === value}
            className="flex-1 aria-pressed:bg-card aria-pressed:shadow-sm"
            onClick={() => changeType(value)}
          >
            {label}
          </Button>
        ))}
      </div>
      {useChips ? (
        <div
          ref={categoryRow}
          role="group"
          aria-label="Filter by category"
          className="relative order-last flex w-full min-w-0 [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain py-1"
        >
          <Button
            type="button"
            variant={categoryId ? "outline" : "default"}
            aria-pressed={!categoryId}
            className="h-11 rounded-full focus-visible:ring-inset"
            onClick={() => onChange({ type })}
          >
            <LayoutGrid aria-hidden />
            All categories
          </Button>
          {groups.map(({ value, options }) =>
            options.map((category) => (
              <Button
                key={category.id}
                type="button"
                variant={categoryId === category.id ? "default" : "outline"}
                aria-pressed={categoryId === category.id}
                aria-label={`${category.name} (${value})`}
                className="h-11 rounded-full pl-2 focus-visible:ring-inset"
                onClick={() => onChange({ type, categoryId: category.id })}
              >
                <CategoryIcon
                  className="size-6"
                  icon={category.icon}
                  name={category.name}
                  categoryId={category.id}
                />
                {category.name}
              </Button>
            )),
          )}
        </div>
      ) : (
        <Select
          value={categoryId ?? "all"}
          onValueChange={(value) => onChange({ type, categoryId: value === "all" ? undefined : value })}
        >
          <SelectTrigger aria-label="Filter by category" className="h-10 w-40 flex-1 bg-card">
            <SelectValue placeholder="Selected category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {groups.map(({ value, label, options }) => (
              <SelectGroup key={value}>
                <SelectLabel>{label}</SelectLabel>
                {options.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      )}
      {(type || categoryId) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="max-sm:size-11"
          onClick={() => onChange({})}
        >
          <X aria-hidden />
          <span className="max-sm:sr-only">Clear filters</span>
        </Button>
      )}
    </div>
  );
}
