import { lazy, Suspense, ViewTransition, useState, type ReactNode } from "react";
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

const loadQuickForm = () => import("./QuickTransactionForm.tsx");
const QuickTransactionForm = lazy(loadQuickForm);

function preloadQuickForm() {
  // React.lazy handles import errors if the user opens the sheet.
  void loadQuickForm().catch(() => {});
}

export function QuickTransactionEntry({ headerAction }: { headerAction?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Log transaction"
          onPointerDown={preloadQuickForm}
          onFocus={preloadQuickForm}
          className="group flex h-full w-full flex-col items-center justify-center gap-1 rounded-lg text-[0.625rem] leading-3.5 font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="relative grid h-8 w-14 place-items-center transition-transform duration-100 motion-safe:group-active:scale-95">
            <span className="absolute size-6 rotate-45 rounded-md bg-brand" />
            <Plus className="relative size-4 text-brand-foreground" strokeWidth={2.5} aria-hidden />
          </span>
          <span aria-hidden>Log</span>
        </button>
      </SheetTrigger>
      <SheetContent
        showClose={false}
        className="bg-background sm:max-w-md data-open:duration-200 data-open:ease-navigation data-closed:duration-160 data-closed:ease-out"
      >
        <SheetHeader className="flex-row items-center justify-between gap-3 px-3 py-1">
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
        <Suspense
          fallback={
            <ViewTransition exit="view-swap">
              <p role="status" className="p-6 text-sm text-muted-foreground motion-safe:animate-content-fade">
                Loading transaction form…
              </p>
            </ViewTransition>
          }
        >
          <QuickTransactionForm onSaved={() => setOpen(false)} />
        </Suspense>
      </SheetContent>
    </Sheet>
  );
}
