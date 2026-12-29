import type { Days, Plan, Prices, WebsiteSettings } from "@/app/actions/website";

// What is typed: amounts as text, so that a field can be empty or half typed.
export type Typed = Record<Plan, string[]>; // a field for one guest, for two, and so on
export type Form = {
  types: Record<string, { rooms: string[]; prices: Typed }>;
  other: (Days & { key: number; type: string; amount: string; less: boolean })[];
  closed: (Days & { key: number })[];
};

let last = 0;
export const newKey = () => ++last; // for React: which line is which

// Whole rupees. What is no number becomes 0, which the server refuses.
const amount = (text: string) => (text ? parseInt(text, 10) || 0 : null);
const change = (text: string, less: boolean) => (text && less ? -amount(text)! : amount(text));

const typed = ({ room, breakfast }: Prices, takes: number): Typed => {
  const fields = (prices: Prices[Plan]) => Array.from({ length: takes }, (_, index) => String(prices[index] ?? ""));
  return { room: fields(room), breakfast: fields(breakfast) };
};

export const formOf = ({ roomTypes, types, other, closed }: WebsiteSettings): Form => ({
  types: Object.fromEntries(roomTypes.map(({ id, takes }) => [id, { rooms: types[id].rooms, prices: typed(types[id].prices, takes) }])),
  other: other.map(({ from, to, type, change }) => ({ key: newKey(), from, to, type, amount: String(Math.abs(change ?? 0)), less: Number(change) < 0 })),
  closed: closed.map(({ from, to }) => ({ key: newKey(), from, to })),
});

// As the server keeps it.
export const savedForm = ({ types, other, closed }: Form): Pick<WebsiteSettings, "types" | "other" | "closed"> => ({
  types: Object.fromEntries(
    Object.entries(types).map(([id, { rooms, prices }]) => [id, { rooms, prices: { room: prices.room.map(amount), breakfast: prices.breakfast.map(amount) } }])
  ),
  other: other.map(({ from, to, type, amount, less }) => ({ from, to, type, change: change(amount, less) })),
  closed: closed.map(({ from, to }) => ({ from, to })),
});
