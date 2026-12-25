import { Link, useLocation } from "react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { DocumentTitle } from "@/shared/components/DocumentTitle";
import { Button } from "@/shared/components/ui/button";
import { useCategoryGroups } from "../../shared/hooks/use-category-groups.ts";
import { GroupEditor } from "./components/GroupEditor.tsx";
import { CategoryGroupCard } from "./components/CategoryGroupCard.tsx";

const returnLabels = new Map([
  ["/finance", "Back to overview"],
  ["/finance/transactions", "Back to transactions"],
  ["/finance/bills", "Back to bills"],
  ["/finance/budgets", "Back to budgets"],
]);

export function CategoriesPage() {
  const location = useLocation();
  const requestedReturnTo: unknown = location.state?.returnTo;
  const destination = typeof requestedReturnTo === "string" ? requestedReturnTo : "";
  const path = destination.split("?")[0]?.replace(/\/$/, "") ?? "";
  const returnLabel = returnLabels.get(path);
  const returnTo = returnLabel ? destination : "/finance/budgets";
  const groups = useCategoryGroups();
  const [adding, setAdding] = useState(false);
  return (
    <div className="flex w-full flex-col gap-5">
      <DocumentTitle title="Categories" />
      <Link
        to={returnTo}
        className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {returnLabel ?? "Back to budgets"}
      </Link>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Manage categories</h2>
        <Button onClick={() => setAdding(true)}>Add group</Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Organize your income and expenses into groups. Every category belongs to a group.
      </p>
      {adding && <GroupEditor onClose={() => setAdding(false)} />}
      {groups.length === 0 && <p>Create a group, then add categories for your transactions and budgets.</p>}
      {groups.map((group) => (
        <CategoryGroupCard key={group.id} group={group} groups={groups} />
      ))}
    </div>
  );
}
