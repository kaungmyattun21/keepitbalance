import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CurrencyDisplay = {
  position?: "before" | "after";
  hideZeros?: boolean;
  showCode?: boolean;
};

export const useCurrencyDisplay = create<CurrencyDisplay>()(
  persist(() => ({}), { name: "keepitbalance-currency-display" }),
);
