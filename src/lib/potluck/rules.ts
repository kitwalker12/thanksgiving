/**
 * Potluck rules, ported from the original app's server code.
 * Every action takes the current potluck and returns either the next potluck or a friendly error.
 */
import { isTimeZone, parseWall } from "./time";
import { CATEGORIES, namesMatch, type Category, type Item, type Potluck } from "./types";

export const MAX_ITEMS = 150;
export const MAX_SPOTS = 12;
export const MAX_GUEST_NAME = 40;

export type Result = { ok: true; potluck: Potluck } | { ok: false; error: string };

type Clean = { value: string; tooLong: boolean };

function cleanLine(value: unknown, max: number): Clean {
  if (typeof value !== "string") return { value: "", tooLong: false };
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  const chars = Array.from(cleaned);
  return { value: chars.slice(0, max).join(""), tooLong: chars.length > max };
}

function cleanNote(value: unknown, max: number): Clean {
  if (typeof value !== "string") return { value: "", tooLong: false };
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  const chars = Array.from(cleaned);
  return { value: chars.slice(0, max).join(""), tooLong: chars.length > max };
}

function asInt(value: unknown, min: number, max: number): number | null {
  const n =
    typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

function asCategory(value: unknown): Category | null {
  if (typeof value !== "string") return null;
  return CATEGORIES.some((entry) => entry.id === value) ? (value as Category) : null;
}

const RANK: Record<Category, number> = { main: 0, side: 1, dessert: 2, drink: 3, supplies: 4, other: 5 };

function sorted(items: Item[]): Item[] {
  return [...items].sort((a, b) => RANK[a.category] - RANK[b.category] || a.name.localeCompare(b.name));
}

function newId(): string {
  return crypto.randomUUID();
}

export type ItemInput = { name: unknown; category: unknown; details?: unknown; needed?: unknown };

type Parsed = { ok: true; name: string; category: Category; details: string; needed: number } | { ok: false; error: string };

function parseItem(input: ItemInput, guest: boolean): Parsed {
  const name = cleanLine(input.name, 80);
  if (!name.value) return { ok: false, error: "Name the dish." };
  if (name.tooLong) return { ok: false, error: "Keep the dish name under 80 characters." };
  const category = asCategory(input.category);
  if (!category) return { ok: false, error: "Pick a category." };
  const details = cleanNote(input.details, 240);
  if (details.tooLong) return { ok: false, error: "Keep that note a little shorter." };
  const needed = guest ? 1 : asInt(input.needed, 1, MAX_SPOTS);
  if (needed == null) return { ok: false, error: `Spots should be a number from 1 to ${MAX_SPOTS}.` };
  return { ok: true, name: name.value, category, details: details.value, needed };
}

function parseGuest(guestName: unknown, note: unknown): { ok: true; guestName: string; note: string } | { ok: false; error: string } {
  const name = cleanLine(guestName, MAX_GUEST_NAME);
  if (!name.value) return { ok: false, error: "Add your name so people know who's bringing it." };
  if (name.tooLong) return { ok: false, error: `Keep your name under ${MAX_GUEST_NAME} characters.` };
  const cleanedNote = cleanNote(note, 160);
  if (cleanedNote.tooLong) return { ok: false, error: "Keep that note a little shorter." };
  return { ok: true, guestName: name.value, note: cleanedNote.value };
}

export type EventInput = {
  title: unknown;
  date?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  timeZone: unknown;
  placeName?: unknown;
  placeAddress?: unknown;
  notes?: unknown;
};

export function updateEvent(state: Potluck, input: EventInput): Result {
  const title = cleanLine(input.title, 80);
  if (!title.value) return { ok: false, error: "Add a hero title." };
  if (title.tooLong) return { ok: false, error: "Keep the hero title under 80 characters." };
  const placeName = cleanLine(input.placeName, 120);
  if (placeName.tooLong) return { ok: false, error: "Keep the place name shorter." };
  const placeAddress = cleanLine(input.placeAddress, 200);
  if (placeAddress.tooLong) return { ok: false, error: "Keep the address shorter." };
  const notes = cleanNote(input.notes, 800);
  if (notes.tooLong) return { ok: false, error: "Keep the note under 800 characters." };
  const zone = typeof input.timeZone === "string" ? input.timeZone : "";
  if (!isTimeZone(zone)) return { ok: false, error: "Pick a timezone." };
  const date = typeof input.date === "string" ? input.date.trim() : "";
  const startTime = typeof input.startTime === "string" ? input.startTime.trim() : "";
  const endTime = typeof input.endTime === "string" ? input.endTime.trim() : "";
  let startsAt: Date | null = null;
  let endsAt: Date | null = null;
  if (date || startTime || endTime) {
    if (!date) return { ok: false, error: "Add the date." };
    if (!startTime) return { ok: false, error: "Add a start time." };
    startsAt = parseWall(date, startTime, zone);
    if (!startsAt) return { ok: false, error: "That start time doesn't work in this timezone." };
    if (endTime) {
      endsAt = parseWall(date, endTime, zone);
      if (!endsAt) return { ok: false, error: "That end time doesn't work in this timezone." };
      if (endsAt.getTime() <= startsAt.getTime()) return { ok: false, error: "The end time should be after the start." };
    }
  }
  return {
    ok: true,
    potluck: {
      ...state,
      event: {
        title: title.value,
        startsAt: startsAt ? startsAt.toISOString() : null,
        endsAt: endsAt ? endsAt.toISOString() : null,
        timeZone: zone,
        placeName: placeName.value,
        placeAddress: placeAddress.value,
        notes: notes.value,
      },
    },
  };
}

export function addHostItem(state: Potluck, input: ItemInput): Result {
  const parsed = parseItem(input, false);
  if (!parsed.ok) return parsed;
  if (state.items.length >= MAX_ITEMS) return { ok: false, error: "The list is full." };
  const item: Item = {
    id: newId(),
    name: parsed.name,
    category: parsed.category,
    details: parsed.details,
    needed: parsed.needed,
    source: "host",
    claims: [],
  };
  return { ok: true, potluck: { ...state, items: sorted([...state.items, item]) } };
}

/** A guest adds their own dish; it is automatically claimed by them. */
export function addGuestItem(state: Potluck, input: ItemInput & { guestName: unknown }): Result {
  const parsed = parseItem(input, true);
  if (!parsed.ok) return parsed;
  const guest = parseGuest(input.guestName, "");
  if (!guest.ok) return guest;
  if (state.items.length >= MAX_ITEMS) return { ok: false, error: "The list is full." };
  const item: Item = {
    id: newId(),
    name: parsed.name,
    category: parsed.category,
    details: parsed.details,
    needed: 1,
    source: "guest",
    claims: [{ id: newId(), guestName: guest.guestName, quantity: 1, note: "" }],
  };
  return { ok: true, potluck: { ...state, items: sorted([...state.items, item]) } };
}

export function updateItem(state: Potluck, itemId: string, input: ItemInput): Result {
  const parsed = parseItem(input, false);
  if (!parsed.ok) return parsed;
  const current = state.items.find((item) => item.id === itemId);
  if (!current) return { ok: false, error: "That dish is no longer on the list." };
  const taken = current.claims.reduce((sum, claim) => sum + claim.quantity, 0);
  if (parsed.needed < taken) return { ok: false, error: "People have already claimed more spots than that." };
  const next: Item = { ...current, name: parsed.name, category: parsed.category, details: parsed.details, needed: parsed.needed };
  return { ok: true, potluck: { ...state, items: sorted(state.items.map((item) => (item.id === itemId ? next : item))) } };
}

export function deleteItem(state: Potluck, itemId: string): Result {
  if (!state.items.some((item) => item.id === itemId)) return { ok: false, error: "That dish is no longer on the list." };
  return { ok: true, potluck: { ...state, items: state.items.filter((item) => item.id !== itemId) } };
}

export function claimItem(
  state: Potluck,
  itemId: string,
  input: { guestName: unknown; quantity?: unknown; note?: unknown },
): Result {
  const guest = parseGuest(input.guestName, input.note);
  if (!guest.ok) return guest;
  const quantity = asInt(input.quantity ?? 1, 1, MAX_SPOTS);
  if (quantity == null) return { ok: false, error: "Pick how many you're bringing." };
  const current = state.items.find((item) => item.id === itemId);
  if (!current) return { ok: false, error: "That dish is no longer on the list." };
  const remaining = current.needed - current.claims.reduce((sum, claim) => sum + claim.quantity, 0);
  if (quantity > remaining) {
    return { ok: false, error: remaining <= 0 ? "Someone just claimed the last spot." : `Only ${remaining} left.` };
  }
  const next: Item = {
    ...current,
    claims: [...current.claims, { id: newId(), guestName: guest.guestName, quantity, note: guest.note }],
  };
  return { ok: true, potluck: { ...state, items: state.items.map((item) => (item.id === itemId ? next : item)) } };
}

/**
 * Removes a signup. Guests can only remove signups under their own name; the host can remove any.
 * A guest-added dish disappears once nobody is bringing it.
 */
export function releaseClaim(state: Potluck, claimId: string, by: { host: true } | { guestName: string }): Result {
  const owner = state.items.find((item) => item.claims.some((claim) => claim.id === claimId));
  const claim = owner?.claims.find((entry) => entry.id === claimId);
  if (!owner || !claim) return { ok: false, error: "That signup is already gone." };
  if (!("host" in by)) {
    if (!by.guestName.trim()) return { ok: false, error: "Add your name to change a signup." };
    if (!namesMatch(by.guestName, claim.guestName)) return { ok: false, error: "That signup is under a different name." };
  }
  const left = owner.claims.filter((entry) => entry.id !== claimId);
  const items =
    owner.source === "guest" && left.length === 0
      ? state.items.filter((item) => item.id !== owner.id)
      : state.items.map((item) => (item.id === owner.id ? { ...item, claims: left } : item));
  return { ok: true, potluck: { ...state, items } };
}
