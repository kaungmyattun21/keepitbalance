import { Scale } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground",
        className,
      )}
    >
      <Scale className="size-[55%]" strokeWidth={2.25} />
    </span>
  );
}
