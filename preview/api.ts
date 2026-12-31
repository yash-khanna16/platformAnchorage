// Instead of src/api.ts: a guesthouse with made-up bookings, inside the browser. It answers like the
// real server (service/website in the server's repository), but nothing is booked and nothing is sent.
import { api as real, newId, Trouble } from "../src/api.ts";
import { addDays, nightsBetween } from "../src/say.ts";
import type { Booking, Company, Found, Offer, Plan, Quote, RoomType, Search, Start } from "../src/types.ts";
import facts from "./facts.json";

declare const COMPANIES: Company[]; // build.mjs puts them in

export { newId, Trouble };
export type { NewBooking, NewRequest } from "../src/api.ts";

// A night before GST, for one guest, two and so on.
const PRICES: Record<string, Record<Plan, number[]>> = {
  basic: { room: [2400, 2800], breakfast: [2500, 3000] },
  standard: { room: [2900, 3500, 4100, 4700], breakfast: [3000, 3700, 4400, 5100] },
  deluxe: { room: [3900, 4800, 5700, 6600], breakfast: [4000, 5000, 6000, 7000] },
};
const ROOMS: Record<string, number> = { basic: 4, standard: 8, deluxe: 15 };
const TYPES = facts.types as RoomType[];
const { limits } = facts;

// What goes wrong with the next booking. Chosen in the strip at the top, happens once.
export type Problem = "" | "taken" | "price" | "limit" | "net" | "down" | "old" | "wait";
export const next: { problem: Problem; happened: () => void; sent: (code: string) => void } = { problem: "", happened: () => {}, sent: () => {} };

const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
const last = addDays(today, limits.daysAhead);
const wait = (time = 350) => new Promise((done) => setTimeout(done, time));

// ---- Rooms

const bookings: Booking[] = [];
const gone: { type: string; from: string; to: string }[] = []; // "just taken"
const nights = (from: string, to: string) => Array.from({ length: nightsBetween(from, to) }, (_, nr) => addDays(from, nr));
// Every third night one room of each kind is sold, and two nights in the third week are full.
const isFull = (night: string) => [16, 17].includes(nightsBetween(today, night));
const soldOn = (type: string, night: string) => (isFull(night) ? ROOMS[type] : nightsBetween(today, night) % 3 === 0 ? 1 : 0);
const bookedOn = (type: string, night: string) =>
  bookings.filter((one) => one.state === "confirmed" && one.type === type && one.from <= night && one.to > night).reduce((sum, { rooms }) => sum + rooms, 0);

const freeRooms = (type: string, from: string, to: string): number =>
  gone.some((stay) => stay.type === type && stay.from < to && stay.to > from)
    ? 0
    : Math.max(0, Math.min(...nights(from, to).map((night) => ROOMS[type] - soldOn(type, night) - bookedOn(type, night))));

// Five guests in two rooms are three and two.
function quote(type: string, plan: Plan, count: number, guests: number, rooms: number): Quote {
  const prices = Array.from({ length: rooms }, (_, nr) => PRICES[type][plan][Math.floor(guests / rooms) + (nr < guests % rooms ? 1 : 0) - 1]);
  const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0) * count;
  const [net, tax] = [sum(prices), sum(prices.map((price) => Math.round(price * 0.05)))];
  return { net, tax, total: net + tax, each: prices.every((price) => price === prices[0]) ? prices[0] : null, percent: 5 };
}

function offer(type: RoomType, { from, to, guests, rooms: asked }: Search): Offer {
  const rooms = Math.max(asked, Math.ceil(guests / type.takes));
  const free = freeRooms(type.id, from, to);
  const count = nightsBetween(from, to);
  return { ...type, rooms, free: Math.min(free, limits.rooms + 1), fits: rooms <= limits.rooms && rooms <= free, rates: { room: quote(type.id, "room", count, guests, rooms), breakfast: quote(type.id, "breakfast", count, guests, rooms) } };
}

function nearest(stay: Search): Found["near"] {
  const count = nightsBetween(stay.from, stay.to);
  const found: Found["near"] = [];
  for (let away = 1; away <= 60; away++) {
    for (const from of [addDays(stay.from, -away), addDays(stay.from, away)]) {
      const to = addDays(from, count);
      if (found.length === 2 || from < today || from > last || found.some((other) => Math.abs(nightsBetween(other.from, from)) < count)) continue;
      if (TYPES.some((type) => offer(type, { ...stay, from, to }).fits)) found.push({ from, to });
    }
  }
  return found.sort((a, b) => (a.from < b.from ? -1 : 1));
}

export const start: Start = {
  ...(facts as unknown as Start),
  code: "email",
  offers: "ticked",
  google: "to try out", // only the words, nothing is counted here
  companies: COMPANIES,
  today,
  first: today,
  last,
  full: nights(today, last).filter(isFull),
  types: TYPES.map((type) => {
    const night = (plan: Plan) => PRICES[type.id][plan].map((_, nr) => quote(type.id, plan, 1, nr + 1, 1).total);
    return { ...type, night: { room: night("room"), breakfast: night("breakfast") }, varies: false };
  }),
};

// ---- Bookings

const SIGNS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const signs = (count: number) => Array.from({ length: count }, () => SIGNS[Math.floor(Math.random() * SIGNS.length)]).join("");
const find = (code: string, right: (booking: Booking) => boolean) => {
  const booking = bookings.find((one) => one.code === code && right(one));
  return booking ? { ok: true as const, booking } : { ok: false as const, reason: "not_found" as const };
};

// The code for each email. No email is sent, the strip at the top shows what would be in it.
const codes = new Map<string, { code: string; tries: number }>();
const confirmed = new Set<string>();
const about = (code: "sent" | "wrong" | "old") => ({ ok: false as const, reason: "code" as const, code });
function sendCode(email: string) {
  if (/\.(con|comm|cm)$/.test(email)) return { ok: false as const, reason: "email" as const };
  const code = codes.get(email) ?? { code: String(100000 + Math.floor(Math.random() * 900000)), tries: 0 };
  codes.set(email, code);
  next.sent(code.code);
  return about("sent");
}
function wrongCode(email: string, typed: string, old: boolean) {
  const code = codes.get(email);
  if (!code || old || code.tries >= 5) return codes.delete(email), about("old");
  if (typed !== code.code) return (code.tries += 1), about("wrong");
  confirmed.add(email);
  next.sent("");
  return null;
}

export const api: typeof real = {
  start: async () => start,
  rooms: async (search) => {
    await wait();
    const offers = TYPES.map((type) => offer(type, search));
    return { open: true, offers, near: offers.some(({ fits }) => fits) ? [] : nearest(search) };
  },
  book: async ({ type, from, to, guests, rooms, name, phone, email, expect, code, pickUp, ...more }) => {
    await wait(900);
    const plan = more.plan as Plan;
    const { problem } = next;
    next.happened();
    if (problem === "net" || problem === "down") throw new Trouble(problem);
    if (problem === "wait") return { ok: false, reason: "wait", minutes: 40 };
    const bad = code && !confirmed.has(email) && wrongCode(email, code, problem === "old");
    if (bad) return bad;
    if (problem === "limit") return { ok: false, reason: "limit" };
    if (problem === "taken") gone.push({ type, from, to });
    if (problem === "price") PRICES[type][plan] = PRICES[type][plan].map((price) => price + 250);
    const price = quote(type, plan, nightsBetween(from, to), guests, rooms);
    if (freeRooms(type, from, to) < rooms) return { ok: false, reason: "taken" };
    if (price.total !== expect) return { ok: false, reason: "price", quote: price };
    if (!confirmed.has(email)) return sendCode(email);
    const typeName = TYPES.find(({ id }) => id === type)?.name ?? type;
    const booking: Booking = { code: signs(5), key: signs(24), state: "confirmed", type, typeName, plan, guests, rooms, from, to, name, phone, email, total: price.total, pickUp: start.cars?.map(({ pickUp = "", price }) => ({ name: pickUp, price })).find(({ name }) => name && name === pickUp) };
    bookings.push(booking);
    return { ok: true, booking };
  },
  open: async (code, key) => (await wait(), find(code, (one) => one.key === key)),
  find: async (code, phone) => (await wait(), find(code, (one) => one.phone.endsWith(phone.replace(/\D/g, "").slice(-8)))),
  cancel: async (code, key) => {
    await wait(700);
    const found = find(code, (one) => one.key === key);
    if (!found.ok) return found;
    const booking: Booking = { ...found.booking, state: "cancelled" };
    bookings.splice(bookings.indexOf(found.booking), 1, booking);
    return { ok: true, booking };
  },
  request: async () => (await wait(700), { ok: true }),
};
