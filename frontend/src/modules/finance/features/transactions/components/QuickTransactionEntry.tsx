import { lazy, Suspense, useState, type ReactNode } from "react";
import { ChevronLeft, Plus } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/shared/components/ui/sheet";

const QuickTransactionForm = lazy(() => import("./QuickTransactionForm.tsx"));

export function QuickTransactionEntry({ headerAction }: { headerAction?: ReactNode }) {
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
      <SheetContent showClose={false} className="bg-background sm:max-w-md">
        <SheetHeader className="flex-row items-center justify-between gap-3 px-3 py-2">
          <SheetClose asChild>
            <Button type="button" variant="ghost" className="h-11 gap-1 text-muted-foreground">
              <ChevronLeft aria-hidden />
              Cancel
            </Button>
          </SheetClose>
          <div className="flex items-center gap-2">
            <SheetTitle className="font-sans text-[0.9375rem] font-semibold text-muted-foreground">
              Quick Entry
            </SheetTitle>
            {headerAction}
          </div>
          <SheetDescription className="sr-only">A quick entry, right where you are.</SheetDescription>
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
