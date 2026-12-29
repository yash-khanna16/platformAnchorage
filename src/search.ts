// The dates and people a guest is looking for. They stand in the address of the rooms page, so the
// link can be sent to somebody.
import { addDays, isDay, nightsBetween } from "./say.ts";
import type { Plan, Search, Start } from "./types.ts";

// While the guest is still choosing.
export type Draft = Omit<Search, "from" | "to"> & { from: string | null; to: string | null };
export const NOTHING: Draft = { from: null, to: null, guests: 2, rooms: 1 };
export const isWhole = (draft: Draft): draft is Search => draft.from !== null && draft.to !== null;
export const isSame = (a: Draft, b: Draft) => a.from === b.from && a.to === b.to && a.guests === b.guests && a.rooms === b.rooms;

export const toQuery = ({ from, to, guests, rooms }: Search): string => `?in=${from}&out=${to}&guests=${guests}${rooms > 1 ? `&rooms=${rooms}` : ""}`;
export const roomsLink = (draft: Draft): string => `/rooms${isWhole(draft) ? toQuery(draft) : ""}`;
// Three guests need two Standard rooms and one Deluxe: how many it takes is worked out for each kind
// of room, the address keeps what the guest asked for.
export const bookLink = (search: Search, type: string, plan: Plan): string => `/book${toQuery(search)}&type=${encodeURIComponent(type)}&plan=${plan}`;

export const mostGuests = ({ types, limits }: Start): number => Math.max(1, ...types.map(({ takes }) => takes)) * limits.rooms;

// Every guest needs a bed and every room a guest.
export function withPeople(draft: Draft, change: { guests?: number; rooms?: number }, start: Start): Draft {
  const within = (value: number, most: number) => Math.min(most, Math.max(1, value));
  const guests = within(change.guests ?? draft.guests, mostGuests(start));
  const rooms = within(change.rooms ?? draft.rooms, start.limits.rooms);
  return change.rooms === undefined ? { ...draft, guests, rooms: Math.min(rooms, guests) } : { ...draft, rooms, guests: Math.max(guests, rooms) };
}

const canStay = (from: string, to: string, { first, last, limits }: Start) =>
  from >= first && from <= last && to > from && nightsBetween(from, to) <= limits.nights;

// What an address asks for. Nonsense in it is left out. `over` if its dates have passed.
export function fromQuery(query: string, start: Start): { search: Search | null; draft: Draft; over: boolean } {
  const values = new URLSearchParams(query);
  const [from, to] = [values.get("in"), values.get("out")];
  const number = (name: string, otherwise: number) => (/^\d{1,2}$/.test(values.get(name) ?? "") ? Number(values.get(name)) : otherwise);
  const people = withPeople(withPeople(NOTHING, { guests: number("guests", NOTHING.guests) }, start), { rooms: number("rooms", NOTHING.rooms) }, start);
  if (isDay(from) && isDay(to) && canStay(from, to, start)) return { search: { ...people, from, to }, draft: { ...people, from, to }, over: false };
  return { search: null, draft: people, over: isDay(from) && from < start.first };
}

// Dates that were chosen earlier may be over by now.
export function stillGood(draft: Draft | null, start: Start): Draft {
  if (!draft) return NOTHING;
  const people = withPeople({ ...NOTHING, ...draft }, {}, start);
  if (!isDay(draft.from) || draft.from < start.first || draft.from > start.last) return { ...people, from: null, to: null };
  if (!isDay(draft.to) || !canStay(draft.from, draft.to, start)) return { ...people, to: null };
  return people;
}

// The last check-out possible for this check-in: before the first full night, or after the most nights.
export function lastCheckOut(from: string, { full, limits }: Start): string {
  let to = addDays(from, 1);
  for (let nights = 1; nights < limits.nights && !full.includes(to); nights++) to = addDays(to, 1);
  return to;
}
