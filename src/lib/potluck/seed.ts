import type { Category, Item, Potluck } from "./types";

const starters: Array<[string, Category, string, number]> = [
  ["Baked mac and cheese", "main", "A pan is plenty", 1],
  ["Sourdough stuffing", "side", "Herbs and celery welcome", 1],
  ["Mashed potatoes", "side", "", 1],
  ["Green beans", "side", "", 1],
  ["Cranberry-orange relish", "side", "", 1],
  ["Pumpkin pie", "dessert", "", 1],
  ["Apple cider", "drink", "A jug or a couple of bottles", 2],
  ["Plates, cups, and napkins", "supplies", "", 1],
];

/** The list a brand-new potluck starts with, same as the original app. */
export function starterPotluck(): Potluck {
  const items: Item[] = starters.map(([name, category, details, needed], index) => ({
    id: `starter-${index + 1}`,
    name,
    category,
    details,
    needed,
    source: "host",
    claims: [],
  }));
  return {
    event: {
      title: "Payal & Adi's Friendsgiving",
      startsAt: null,
      endsAt: null,
      timeZone: "America/Los_Angeles",
      placeName: "",
      placeAddress: "",
      notes: "Come hungry. If a dish has nuts or gluten, a little note on the signup helps.",
    },
    items,
  };
}
