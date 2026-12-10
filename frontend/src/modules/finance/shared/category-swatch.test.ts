import { describe, expect, it } from "vitest";
import { categorySwatch } from "./category-swatch.ts";

describe("categorySwatch", () => {
  it("returns the same swatch for the same id", () => {
    const id = "6f1c2a3e-4b5d-4e6f-8a9b-0c1d2e3f4a5b";
    expect(categorySwatch(id)).toBe(categorySwatch(id));
  });

  it("spreads different ids across several swatches", () => {
    const ids = Array.from({ length: 60 }, (_, index) => `category-${index}`);
    expect(new Set(ids.map((id) => categorySwatch(id))).size).toBeGreaterThanOrEqual(4);
  });
});
