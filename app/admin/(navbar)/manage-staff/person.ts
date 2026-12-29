import dayjs from "dayjs";
import type { Caretaker, Person } from "@/app/actions/staff";

// One line of the list.
export type Anyone = Person | Caretaker;
export const isCaretaker = (one: Anyone): one is Caretaker => "id" in one;
export const keyOf = (one: Anyone) => (isCaretaker(one) ? one.id : one.email);
// Nobody has used their link yet, so a new one signs nobody out.
export const isWaiting = (one: Anyone) => (isCaretaker(one) ? !one.last_seen : !!one.invited_at);

// Logins from before Manage Staff have no name until somebody types one.
export const labelOf = ({ name, email = "" }: { name: string; email?: string }) => name || email;

// "today", or "on 12 Dec". With the year when it is another one.
function dayOf(date: string) {
  const day = dayjs(date), now = dayjs();
  return day.isSame(now, "day") ? "Today" : day.isSame(now.subtract(1, "day"), "day") ? "Yesterday" : day.format(day.isSame(now, "year") ? "D MMM" : "D MMM YYYY");
}

function timeOf(date: string) {
  const day = dayOf(date);
  return day === "Today" ? `Today, ${dayjs(date).format("h:mm\u00a0a")}` : day;
}

export function lastSeen(one: Anyone): { text: string; waiting?: boolean } {
  const { last_seen } = one;
  if (isCaretaker(one)) return last_seen ? { text: timeOf(last_seen) } : { text: "Link not opened yet", waiting: true };
  const { you, invited_at } = one;
  if (you) return { text: "Now" };
  if (invited_at) return { text: last_seen ? "New link sent" : `Invited ${dayOf(invited_at).replace(/^[TY]/, (letter) => letter.toLowerCase())}`, waiting: true };
  if (!last_seen) return { text: "Not seen yet", waiting: true };
  return { text: timeOf(last_seen) };
}
