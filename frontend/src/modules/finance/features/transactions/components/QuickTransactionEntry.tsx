import { lazy, Suspense, useState } from "react";
import { Plus } from "lucide-react";
import { DiamondMascot } from "../../../shared/components/DiamondMascot.tsx";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/shared/components/ui/sheet";

const QuickTransactionForm = lazy(() => import("./QuickTransactionForm.tsx"));

export function QuickTransactionEntry() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Log transaction"
          className="group flex flex-col items-center gap-1 rounded-xl px-1 text-caption font-semibold text-foreground outline-none"
        >
          <span className="-mt-4 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-4 ring-card transition-transform group-focus-visible:ring-ring group-active:scale-95">
            <Plus className="size-6" aria-hidden />
          </span>
          <span aria-hidden>Log</span>
        </button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <SheetHeader className="flex-row items-center justify-between gap-3 p-5 pr-18 sm:pr-14">
          <div className="flex min-w-0 flex-col gap-2">
            <SheetTitle>Log transaction</SheetTitle>
            <SheetDescription>A quick entry, right where you are.</SheetDescription>
          </div>
          <DiamondMascot state="logging" className="size-14" />
        </SheetHeader>
        {open && (
          <Suspense
            fallback={
              <p role="status" className="p-6 text-sm text-muted-foreground">
                Loading transaction form…
              </p>
            }
          >
            <QuickTransactionForm onSaved={() => setOpen(false)} />
          </Suspense>
        )}
      </SheetContent>
    </Sheet>
  );
}
