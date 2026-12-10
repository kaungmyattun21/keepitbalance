import { todayIn } from "@keepitbalance/shared/dates";
import { useCurrentUser } from "@/modules/auth";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { SectionCard } from "@/shared/components/SectionCard";
import { useCategories } from "../../shared/hooks/use-categories.ts";
import { TransactionForm } from "./components/TransactionForm.tsx";
import { TransactionList } from "./components/TransactionList.tsx";

export function TransactionsPage() {
  const user = useCurrentUser();
  const categories = useCategories();

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6 @4xl/finance:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <DocumentTitle title="Transactions" />
      <SectionCard
        title="Add transaction"
        description="Amounts are saved exactly as entered, to the cent."
        className="hidden md:flex"
      >
        <TransactionForm categories={categories} today={todayIn(user.timezone ?? "UTC")} />
      </SectionCard>
      <TransactionList categories={categories} />
    </div>
  );
}
