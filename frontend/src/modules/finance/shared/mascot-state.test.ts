import { describe, expect, it } from "vitest";
import { mascotMood } from "./mascot-state.ts";

const spent = (spentShare: number) => ({ remainingRatio: 1 - spentShare, spentShare });

describe("mascotMood", () => {
  it("stays idle without budgets", () => {
    expect(mascotMood(null, 0.5)).toEqual({ state: "idle", reason: "no-budget" });
  });

  it("is happy while spending keeps pace with the month", () => {
    expect(mascotMood(spent(0.3), 0.5)).toEqual({ state: "under-budget", reason: "on-pace" });
    expect(mascotMood(spent(0.54), 0.5).reason).toBe("on-pace");
  });

  it("gets watchful a little ahead of pace and worried far ahead", () => {
    expect(mascotMood(spent(0.6), 0.5)).toEqual({ state: "steady", reason: "slightly-ahead" });
    expect(mascotMood(spent(0.7), 0.5).state).toBe("steady");
    expect(mascotMood(spent(0.5), 0.2)).toEqual({ state: "near-limit", reason: "ahead-of-pace" });
  });

  it("worries when nearly out or over, whatever the pace", () => {
    expect(mascotMood(spent(0.9), 0.95)).toEqual({ state: "near-limit", reason: "nearly-out" });
    expect(mascotMood({ remainingRatio: -0.2, spentShare: 1 }, 1)).toEqual({
      state: "near-limit",
      reason: "over-budget",
    });
  });

  it("judges a finished month by what was left at the end", () => {
    expect(mascotMood(spent(0.8), 1).state).toBe("under-budget");
  });
});
