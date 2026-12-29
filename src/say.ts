// Numbers, prices and days as people say them.
// Days are written as "2027-01-07" everywhere, and are always days at the guesthouse.

export const many = (count: number, word: string): string => `${count} ${word}${count === 1 ? "" : "s"}`;

// 128000 is ₹1,28,000 in India.
export const rupees = (amount: number): string => `₹${String(amount).replace(/(\d)(?=(\d\d)+\d$)/g, "$1,")}`;

// "+91 8287340468" is easier to read as "82873 40468" for people in India.
export const phoneText = (phone: string): string => phone.replace(/^\+91\s?(\d{5})(\d{5})$/, "$1 $2");
export const phoneLink = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, "")}`;

const DAY = 24 * 60 * 60 * 1000;
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const date = (day: string) => new Date(`${day}T00:00:00Z`);

export const isDay = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date(value).getTime()) && date(value).toISOString().startsWith(value);
export const addDays = (day: string, count: number): string => new Date(date(day).getTime() + count * DAY).toISOString().slice(0, 10);
export const nightsBetween = (from: string, to: string): number => Math.round((date(to).getTime() - date(from).getTime()) / DAY);

const monthOf = (day: string) => MONTHS[date(day).getUTCMonth()];
const short = (month: string) => month.slice(0, 3);

// "Thu 7 Jan"
export const sayDay = (day: string): string => `${WEEK[date(day).getUTCDay()]} ${date(day).getUTCDate()} ${short(monthOf(day))}`;
// "7 to 10 Jan", "30 Jan to 2 Feb"
export function sayRange(from: string, to: string): string {
  const first = from.slice(0, 7) === to.slice(0, 7) ? "" : ` ${short(monthOf(from))}`;
  return `${date(from).getUTCDate()}${first} to ${date(to).getUTCDate()} ${short(monthOf(to))}`;
}
// "Thu 7 Jan to Sun 10 Jan"
export const sayDays = (from: string, to: string): string => `${sayDay(from)} to ${sayDay(to)}`;
// "January 2027"
export const sayMonth = (day: string): string => `${monthOf(day)} ${day.slice(0, 4)}`;
// Monday is 0
export const weekday = (day: string): number => (date(day).getUTCDay() + 6) % 7;
export const nextMonth = (day: string, count = 1): string => {
  const first = date(`${day.slice(0, 7)}-01`);
  first.setUTCMonth(first.getUTCMonth() + count);
  return first.toISOString().slice(0, 10);
};

// "Asha" for Asha Rao. After a title or an initial the name stays whole: "Capt. Rao", "A. Rao".
const TITLE = /^(.{1,3}|.+\.|miss|prof|capt|captain|major|colonel|commander|wing|shri)$/i;
export const greeted = (name: string): string => {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return TITLE.test(first) ? name.trim() : first;
};
