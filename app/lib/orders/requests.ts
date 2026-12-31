// How a guest's request reads on the staff screens. Times are always India's, whatever the computer is set to.
import { getOrderTotal, ItemType, OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { dueAt, isOpenEnded, wantedAt } from "./rules";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const india = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", ...options });
const clock = india({ hour: "numeric", minute: "2-digit", hour12: true });
const day = india({ weekday: "short", day: "numeric", month: "short" });

export const clockTime = (at: number) => clock.format(at).replace(/\s/g, " "); // "4:30 AM"
// "Fri 1 Jan", so that nobody takes a night for the wrong day.
export function dayName(at: number) {
  const part = Object.fromEntries(day.formatToParts(at).map(({ type, value }) => [type, value]));
  return `${part.weekday} ${part.day} ${part.month}`;
}

export const counted = ({ name, qty, many }: ItemType) => (many || qty > 1 ? `${name} × ${qty}` : name);
export const priceOf = (order: OrderType) => {
  const total = getOrderTotal(order);
  return total > 0 ? `₹${total.toLocaleString("en-IN")}` : "";
};

// "in 12 hours", "now", "5 min ago"
export function fromNow(at: number, now: number) {
  const minutes = Math.round((at - now) / MINUTE);
  if (minutes === 0) return "now";
  const away = Math.abs(minutes);
  const hours = Math.round(away / 60);
  let long = `${Math.round(hours / 24)} days`;
  if (hours < 48) long = `${hours} ${hours === 1 ? "hour" : "hours"}`;
  if (away < 60) long = `${away} min`;
  return minutes > 0 ? `in ${long}` : `${long} ago`;
}

// The line that says when: "Fri 1 Jan, 4:30 AM" and "in 12 hours", or "By 4:28 PM" and "6 min left".
export function whenOf(order: OrderType, now: number): [string, string] | null {
  const wanted = wantedAt(order);
  if (wanted !== null) return [`${dayName(wanted)}, ${clockTime(wanted)}`, fromNow(wanted, now)];
  if (order.status !== "Accepted" || isOpenEnded(order)) return null;
  const due = dueAt(order);
  const left = fromNow(due, now);
  // Only something forgotten is from another day.
  const date = Math.abs(due - now) > DAY / 2 ? `${dayName(due)}, ` : "";
  return [`By ${date}${clockTime(due)}`, left.startsWith("in ") ? `${left.slice(3)} left` : left];
}

// Some guests have two numbers in the field, this takes the first. "919876543210" and "98765 43210" are the same
// number, a foreign one stays as it was typed.
export function phoneOf(order: OrderType) {
  const number = order.guest_phone?.match(/\+?\d[\d\s-]{6,}\d/)?.[0];
  if (!number) return null;
  const digits = number.replace(/\D/g, "");
  const local = !number.startsWith("+") && digits.length === 10 ? digits : digits.match(/^(?:91|0)(\d{10})$/)?.[1];
  return local ? { text: `+91 ${local.slice(0, 5)} ${local.slice(5)}`, link: `+91${local}` } : { text: number, link: number.replace(/[\s-]/g, "") };
}
