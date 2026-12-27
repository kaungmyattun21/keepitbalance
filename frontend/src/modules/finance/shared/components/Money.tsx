import { useMoneyFormatter } from "../hooks/use-money";

export function Money({ amount }: { amount: string }) {
  const formatMoney = useMoneyFormatter();
  return <span className="font-heading tabular-nums">{formatMoney(amount)}</span>;
}
