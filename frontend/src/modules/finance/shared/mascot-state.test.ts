import { describe, expect, it } from "vitest";
import { mascotStateFor } from "./mascot-state.ts";

describe("mascotStateFor", () => {
  it("stays idle without budgets", () => {
    expect(mascotStateFor(null)).toBe("idle");
  });

  it("is happy with more than 40% left and worried below 15%", () => {
    expect(mascotStateFor(0.41)).toBe("under-budget");
    expect(mascotStateFor(1)).toBe("under-budget");
    expect(mascotStateFor(0.14)).toBe("near-limit");
    expect(mascotStateFor(0)).toBe("near-limit");
  });

  it("treats going over budget as near the limit", () => {
    expect(mascotStateFor(-0.2)).toBe("near-limit");
  });

  it("is idle between 15% and 40%, boundaries included", () => {
    expect(mascotStateFor(0.4)).toBe("idle");
    expect(mascotStateFor(0.15)).toBe("idle");
  });

  it("shows the logging pose while an entry is being made", () => {
    expect(mascotStateFor(0.9, true)).toBe("logging");
    expect(mascotStateFor(null, true)).toBe("logging");
  });
});
