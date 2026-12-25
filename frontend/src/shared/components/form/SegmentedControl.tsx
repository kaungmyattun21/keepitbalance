import { ToggleGroup, ToggleGroupItem } from "@/shared/components/ui/toggle-group";

export type SegmentedOption<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  value: T;
  options: SegmentedOption<T>[];
  onValueChange: (value: T) => void;
  disabled?: boolean;
};

export function SegmentedControl<T extends string>({
  value,
  options,
  onValueChange,
  disabled,
}: SegmentedControlProps<T>) {
  function selectOption(selectedValue: string) {
    const selectedOption = options.find((option) => option.value === selectedValue);
    if (selectedOption) onValueChange(selectedOption.value);
  }

  const selectedIndex = options.findIndex((option) => option.value === value);

  return (
    <ToggleGroup
      type="single"
      value={value}
      disabled={disabled}
      onValueChange={selectOption}
      className="relative isolate grid w-full auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1.5"
    >
      {selectedIndex >= 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-1.5 left-1.5 -z-10 rounded-md bg-card shadow-sm motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out"
          style={{
            width: `calc((100% - 0.75rem - ${options.length - 1} * 0.25rem) / ${options.length})`,
            transform: `translateX(calc(${selectedIndex} * (100% + 0.25rem)))`,
          }}
        />
      )}
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="h-10 rounded-md text-muted-foreground hover:bg-transparent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-transparent data-[state=on]:font-semibold data-[state=on]:text-foreground data-[state=on]:hover:text-foreground"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
