// Literal class names so Tailwind can see them.
const swatches = [
  { badge: "bg-sapphire-tint text-sapphire", chart: "bg-sapphire stroke-sapphire" },
  { badge: "bg-emerald-tint text-emerald", chart: "bg-emerald stroke-emerald" },
  { badge: "bg-champagne-tint text-champagne", chart: "bg-champagne stroke-champagne" },
  { badge: "bg-teal-tint text-teal", chart: "bg-teal stroke-teal" },
  { badge: "bg-rosewood-tint text-rosewood", chart: "bg-rosewood stroke-rosewood" },
  { badge: "bg-stone-tint text-stone", chart: "bg-stone stroke-stone" },
] as const;

export type CategorySwatch = (typeof swatches)[number];

export const neutralSwatch: CategorySwatch = swatches[5];

// Hashing the id keeps a category the same colour on every device without storing it.
export function categorySwatch(categoryId: string): CategorySwatch {
  let hash = 0;
  for (const character of categoryId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return swatches[hash % swatches.length]!;
}
