import type { CurrencyCode } from "@keepitbalance/shared/currency";
import { currencies } from "@/shared/lib/currencies";
import { cn } from "@/shared/lib/utils";

const white = "#fffdf8";
const red = "#d94650";
const navy = "#253b70";
const ink = "#24332c";

const icons: Record<CurrencyCode, { fill: string; stroke: string; symbol: string }> = {
  USD: { fill: white, stroke: navy, symbol: "M24 15v18m5-14c-2-3-10-2-10 1 0 5 10 3 10 7s-8 5-10 2" },
  EUR: { fill: "#234aa1", stroke: "#ffda44", symbol: "M31 16a9 10 0 1 0 0 16M14 21h13m-13 6h12" },
  JPY: { fill: "#c82c4a", stroke: white, symbol: "M16 14l8 10 8-10M24 24v10M17 23h14M17 28h14" },
  MMK: { fill: "#238458", stroke: white, symbol: "M14 18v12m8-12-8 6 8 6m12-10c-7-3-10 3-4 4s4 8-4 5" },
  THB: {
    fill: navy,
    stroke: white,
    symbol: "M18 17h8a3.5 3.5 0 0 1 0 7h-8m8 0a3.5 3.5 0 0 1 0 7h-8V17m5-2v18",
  },
};

export function CurrencyBadge({ code, large = false }: { code: CurrencyCode | null; large?: boolean }) {
  const icon = code ? icons[code] : null;
  const banknote = !code || code === "USD" || code === "MMK";

  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        large ? "size-16" : "size-13",
      )}
    >
      <span
        className={cn(
          "absolute inset-[8%] rotate-45 rounded-[25%] transition-colors group-aria-pressed/currency:bg-current/25 group-aria-pressed/currency:ring-1 group-aria-pressed/currency:ring-current/40",
          code ? currencies[code].color : "bg-teal-tint",
        )}
      />
      <svg viewBox="-2 -2 52 52" className="relative size-1/2">
        <g stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {banknote ? (
            <>
              <rect x="2" y="9" width="44" height="30" rx="5" fill={icon?.fill ?? "#e4f1f3"} />
              {icon && (
                <g stroke="none">
                  <path d="M3 14q0-4 4-4h34q4 0 4 4z" fill={code === "MMK" ? "#f6ce46" : red} />
                  <path d="M3 34q0 4 4 4h34q4 0 4-4z" fill={red} />
                </g>
              )}
              <path d="M7 24h1m32 0h1" stroke={icon?.stroke} strokeWidth="3" />
            </>
          ) : (
            <>
              <circle cx="24" cy="24" r="20" fill={icon?.fill} />
              {code === "THB" && (
                <g stroke="none">
                  <path d="M8 14a19 19 0 0 1 32 0zM8 34a19 19 0 0 0 32 0z" fill={white} />
                  <path d="M12 9.5a19 19 0 0 1 24 0zM12 38.5a19 19 0 0 0 24 0z" fill={red} />
                </g>
              )}
            </>
          )}
          {icon ? (
            <path d={icon.symbol} stroke={icon.stroke} fill="none" strokeWidth="3" />
          ) : (
            <circle cx="24" cy="24" r="7" fill="#4fb0be" />
          )}
        </g>
      </svg>
    </span>
  );
}
