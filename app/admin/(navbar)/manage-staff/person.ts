import dayjs from "dayjs";
import type { Person } from "@/app/actions/staff";

// Logins from before Manage Staff have no name until somebody types one.
export const labelOf = ({ name, email }: Pick<Person, "name" | "email">) => name || email;
export const firstNameOf = ({ name, email }: Pick<Person, "name" | "email">) => name.split(" ")[0] || email;

// "today", or "on 12 Dec". With the year when it is another one.
function dayOf(date: string) {
  const day = dayjs(date), now = dayjs();
  return day.isSame(now, "day") ? "Today" : day.isSame(now.subtract(1, "day"), "day") ? "Yesterday" : day.format(day.isSame(now, "year") ? "D MMM" : "D MMM YYYY");
}

export function lastSeen({ you, last_seen, invited_at }: Person): { text: string; waiting?: boolean } {
  if (you) return { text: "Now" };
  if (invited_at) return { text: last_seen ? "New link sent" : `Invited ${dayOf(invited_at).replace(/^[TY]/, (letter) => letter.toLowerCase())}`, waiting: true };
  if (!last_seen) return { text: "Not seen yet", waiting: true };
  const day = dayOf(last_seen);
  return { text: day === "Today" ? `Today, ${dayjs(last_seen).format("h:mm a")}` : day };
}
