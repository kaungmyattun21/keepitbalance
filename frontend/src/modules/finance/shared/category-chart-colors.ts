import { categorySwatch } from "./category-swatch";

export function categoryChartColor(categoryId: string): string {
  return categorySwatch(categoryId).chart;
}
