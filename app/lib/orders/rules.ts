// What an order means at a given moment. Every screen uses these, so the popup, the menu
// and the Orders page can never disagree about the same order.
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";

const MINUTE = 60 * 1000;

// How long a new order keeps asking to be accepted once its time has passed. After that
// it moves to the history, marked as never accepted.
const KEEP_ASKING = 12 * 60 * MINUTE;

export type Stage = "waiting" | "preparing" | "late" | "delivered" | "missed";

export const placedAt = (order: OrderType) => Number(order.created_at);

const minutesToPrepare = (order: OrderType) =>
  Math.max(0, ...order.items.map((item) => Number(item.time_to_prepare) || 0));

// When the order should be with the guest. A meal booked for later carries the wait in `delay`.
export const dueAt = (order: OrderType) =>
  placedAt(order) + (minutesToPrepare(order) + (Number(order.delay) || 0)) * MINUTE;

export function stageOf(order: OrderType, now: number): Stage {
  if (order.status === "Delivered") return "delivered";
  if (order.status === "Accepted") return now < dueAt(order) ? "preparing" : "late";
  return now < dueAt(order) + KEEP_ASKING ? "waiting" : "missed";
}

export const isOpen = (order: OrderType, now: number) => {
  const stage = stageOf(order, now);
  return stage !== "delivered" && stage !== "missed";
};

export const oldestFirst = (a: OrderType, b: OrderType) => placedAt(a) - placedAt(b);

// The delay to save so that the order is due this many minutes later than planned, or
// this many minutes from now if its time has already passed.
export const delayAfter = (order: OrderType, extraMinutes: number, now: number) =>
  Math.ceil((Math.max(now, dueAt(order)) - placedAt(order)) / MINUTE) - minutesToPrepare(order) + extraMinutes;

// ---- Included meals ----------------------------------------------------------

export type MealIds = {
  breakfast: { veg: string; nonVeg: string };
  lunch: { veg: string; nonVeg: string };
  dinner: { veg: string; nonVeg: string };
  tea: string;
};

export const NO_MEAL_IDS: MealIds = {
  breakfast: { veg: "", nonVeg: "" },
  lunch: { veg: "", nonVeg: "" },
  dinner: { veg: "", nonVeg: "" },
  tea: "",
};

export function isMealOrder(order: { items: { item_id: string }[] }, ids: MealIds) {
  const known = [ids.breakfast, ids.lunch, ids.dinner].flatMap((meal) => [meal.veg, meal.nonVeg]).concat(ids.tea);
  return order.items.some((item) => Boolean(item.item_id) && known.includes(item.item_id));
}

// Plates still to be served today.
export function platesToday(orders: OrderType[], ids: MealIds, now: number) {
  const midnight = new Date(now).setHours(24, 0, 0, 0);
  const items = orders.filter((order) => dueAt(order) < midnight).flatMap((order) => order.items);
  const count = (id: string) => items.filter((item) => id && item.item_id === id).reduce((sum, item) => sum + item.qty, 0);
  const plates = (meal: { veg: string; nonVeg: string }) => ({ veg: count(meal.veg), nonVeg: count(meal.nonVeg) });
  return { breakfast: plates(ids.breakfast), lunch: plates(ids.lunch), dinner: plates(ids.dinner) };
}

// "28 Dec, 9:24 pm"
export const dayAndTime = (time: number) =>
  new Date(time).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
