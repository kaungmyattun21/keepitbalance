export type MascotState = "idle" | "under-budget" | "near-limit" | "logging";

const PLENTY_LEFT = 0.4;
const NEARLY_OUT = 0.15;

// remainingRatio is the share of the monthly budget still unspent; null when no budgets are set.
export function mascotStateFor(remainingRatio: number | null, logging = false): MascotState {
  if (logging) return "logging";
  if (remainingRatio === null) return "idle";
  if (remainingRatio > PLENTY_LEFT) return "under-budget";
  if (remainingRatio < NEARLY_OUT) return "near-limit";
  return "idle";
}
