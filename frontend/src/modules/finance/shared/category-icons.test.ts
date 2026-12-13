import { describe, expect, it } from "vitest";
import { resolveCategoryIcon } from "./category-icons";

describe("resolveCategoryIcon", () => {
  it("keeps the chosen icon whatever the name says", () => {
    expect(resolveCategoryIcon("gift", "Groceries")).toBe("gift");
  });

  it.each([
    ["Housing", "home"],
    ["Bills", "utilities"],
    ["Groceries", "grocery"],
    ["Transport", "transport"],
    ["Eating out", "dining"],
    ["Salary", "salary"],
    ["Coffee shops", "coffee"],
    ["Phone bill", "phone"],
    ["Water bill", "water"],
    ["Car insurance", "insurance"],
    ["Pet food", "pets"],
    ["Gas station", "fuel"],
  ])("picks a logo for %s", (name, logo) => {
    expect(resolveCategoryIcon(null, name)).toBe(logo);
  });

  it("falls back to the general logo, matching whole words only", () => {
    expect(resolveCategoryIcon(null, "Other")).toBe("general");
    expect(resolveCategoryIcon(null, "Carpets")).toBe("general");
    expect(resolveCategoryIcon("unknown", "")).toBe("general");
  });
});
