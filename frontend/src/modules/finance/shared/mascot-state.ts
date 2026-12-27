import type { MascotState as DiamondState } from "@/shared/components/DiamondMascot";

export type MascotState = Exclude<DiamondState, "lost" | "logging">;

export type MascotReason =
  "no-budget" | "over-budget" | "nearly-out" | "ahead-of-pace" | "slightly-ahead" | "on-pace";

export type MascotMood = { state: MascotState; reason: MascotReason };

type BudgetUse = { remainingRatio: number; spentShare: number };

const NEARLY_OUT = 0.15;
const PACE_TOLERANCE = 0.05;
const FAR_AHEAD = 0.2;

// elapsedShare is how much of the month has passed: 0 before it starts, 1 once it is over.
export function mascotMood(budget: BudgetUse | null, elapsedShare: number): MascotMood {
  if (!budget) return { state: "idle", reason: "no-budget" };
  if (budget.remainingRatio < 0) return { state: "near-limit", reason: "over-budget" };
  if (budget.remainingRatio < NEARLY_OUT) return { state: "near-limit", reason: "nearly-out" };
  const aheadBy = budget.spentShare - elapsedShare;
  if (aheadBy > FAR_AHEAD) return { state: "near-limit", reason: "ahead-of-pace" };
  if (aheadBy > PACE_TOLERANCE) return { state: "steady", reason: "slightly-ahead" };
  return { state: "under-budget", reason: "on-pace" };
}
