import { cn } from "@/shared/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return <img src="/favicon.svg" alt="" className={cn("size-8 shrink-0", className)} />;
}
