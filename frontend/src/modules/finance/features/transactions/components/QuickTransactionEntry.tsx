import { lazy, Suspense, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { DiamondMascot } from "../../../shared/components/DiamondMascot.tsx";
import { mascotStateFor } from "../../../shared/mascot-state.ts";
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
      <div className="flex flex-col items-center gap-0.5">
        <SheetTrigger asChild>
          <Button size="icon" className="size-12 rounded-full" aria-label="Log transaction">
            <Plus className="size-6" aria-hidden />
          </Button>
        </SheetTrigger>
        <span className="text-caption text-foreground" aria-hidden>
          Log
        </span>
      </div>
      <SheetContent className="sm:max-w-md">
        <SheetHeader className="flex-row items-center justify-between gap-3 p-5 pr-18 sm:pr-14">
          <div className="flex min-w-0 flex-col gap-2">
            <SheetTitle>Log transaction</SheetTitle>
            <SheetDescription>A quick entry, right where you are.</SheetDescription>
          </div>
          <DiamondMascot state={mascotStateFor(null, true)} className="size-14" />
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
