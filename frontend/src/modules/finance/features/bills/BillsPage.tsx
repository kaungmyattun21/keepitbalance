import { useState } from "react";
import { Link, useLocation } from "react-router";
import type { Bill } from "@keepitbalance/shared/finance";
import { todayIn } from "@keepitbalance/shared/dates";
import { CalendarClock, CheckCircle2, Plus } from "lucide-react";
import { useCurrentUser } from "@/modules/auth";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/shared/components/ui/sheet";
import { useCategoryGroups } from "../../shared/hooks/use-category-groups.ts";
import { useBills } from "../../shared/hooks/use-bills.ts";
import { BillForm } from "./components/BillForm.tsx";
import { BillList } from "./components/BillList.tsx";
import { PayBillDialog } from "./components/PayBillDialog.tsx";
import { DeleteBillDialog } from "./components/DeleteBillDialog.tsx";

export function BillsPage() {
  const bills = useBills();
  const groups = useCategoryGroups();
  const user = useCurrentUser();
  const today = todayIn(user.timezone ?? "UTC");
  const location = useLocation();
  const [editor, setEditor] = useState<Bill | "new" | null>(null);
  const [paying, setPaying] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState<Bill | null>(null);
  const closeEditor = () => setEditor(null);
  const paid = bills.filter((bill) => bill.lastPaidDate !== null && bill.nextDueDate > today);
  const outstanding = bills.filter((bill) => bill.lastPaidDate === null || bill.nextDueDate <= today);

  return (
    <Sheet open={editor !== null} onOpenChange={(open) => !open && closeEditor()}>
      <div className="flex w-full min-w-0 flex-col gap-6">
        <DocumentTitle title="Bills" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-title">Recurring bills</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Track what's due and record payments when you make them.
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <Link
              className="text-sm underline underline-offset-4"
              to="/finance/categories"
              state={{ returnTo: location.pathname + location.search }}
            >
              Manage categories
            </Link>
            <SheetTrigger asChild>
              <Button onClick={() => setEditor("new")}>
                <Plus aria-hidden />
                Add bill
              </Button>
            </SheetTrigger>
          </div>
        </div>
        {bills.length === 0 && (
          <section
            aria-label="No bills yet"
            className="flex flex-col items-center gap-3 rounded-[1.25rem] border border-border bg-card px-6 py-14 text-center"
          >
            <CalendarClock className="size-8 text-emerald" aria-hidden />
            <h3 className="text-lg font-semibold">No bills yet</h3>
            <p className="text-sm text-muted-foreground">
              Add your rent, utilities or subscriptions to see upcoming payments here.
            </p>
          </section>
        )}
        {paid.length > 0 && outstanding.length === 0 && (
          <div role="status" className="flex items-start gap-3 rounded-[1.25rem] bg-emerald-tint p-4">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald" aria-hidden />
            <div>
              <p className="text-sm font-medium">All bills paid for now</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Your next recurring payments are listed below.
              </p>
            </div>
          </div>
        )}
        <BillList
          title="Overdue"
          today={today}
          bills={outstanding.filter((bill) => bill.nextDueDate < today)}
          onEdit={setEditor}
          onPay={setPaying}
          onDelete={setDeleting}
        />
        <BillList
          title="Due today"
          today={today}
          bills={outstanding.filter((bill) => bill.nextDueDate === today)}
          onEdit={setEditor}
          onPay={setPaying}
          onDelete={setDeleting}
        />
        <BillList
          title="Upcoming"
          today={today}
          bills={outstanding.filter((bill) => bill.nextDueDate > today)}
          onEdit={setEditor}
          onPay={setPaying}
          onDelete={setDeleting}
        />
        <BillList
          title="Paid"
          paid
          today={today}
          bills={paid}
          onEdit={setEditor}
          onPay={setPaying}
          onDelete={setDeleting}
        />
      </div>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{editor === "new" ? "Add bill" : "Edit bill"}</SheetTitle>
          <SheetDescription>
            Set an expected amount, expense category and repeat schedule. Payments are recorded only when you
            mark a bill paid.
          </SheetDescription>
        </SheetHeader>
        {editor !== null && (
          <BillForm
            key={editor === "new" ? "new" : editor.id}
            bill={editor === "new" ? undefined : editor}
            groups={groups}
            today={today}
            onSaved={closeEditor}
            onCancel={closeEditor}
          />
        )}
      </SheetContent>
      <PayBillDialog bill={paying} today={today} onClose={() => setPaying(null)} />
      <DeleteBillDialog bill={deleting} onClose={() => setDeleting(null)} />
    </Sheet>
  );
}
