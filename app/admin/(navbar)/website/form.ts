import type { Days, Plan, Prices, WebsiteSettings } from "@/app/actions/website";

// What is typed: prices as text, so that a field can be empty or half typed.
export type Typed = Record<Plan, string>;
export type Form = {
  types: Record<string, { rooms: string[]; prices: Typed }>;
  other: (Days & { key: number; type: string; prices: Typed })[];
  closed: (Days & { key: number })[];
};

let last = 0;
export const newKey = () => ++last; // for React: which line is which

const typed = ({ room, breakfast }: Prices): Typed => ({ room: String(room ?? ""), breakfast: String(breakfast ?? "") });
// Whole rupees. What is no number becomes 0, which the server refuses.
const amount = (text: string) => (text ? parseInt(text, 10) || 0 : null);
const amounts = ({ room, breakfast }: Typed): Prices => ({ room: amount(room), breakfast: amount(breakfast) });

export const formOf = ({ roomTypes, types, other, closed }: WebsiteSettings): Form => ({
  types: Object.fromEntries(roomTypes.map(({ id }) => [id, { rooms: types[id].rooms, prices: typed(types[id].prices) }])),
  other: other.map(({ from, to, type, prices }) => ({ key: newKey(), from, to, type, prices: typed(prices) })),
  closed: closed.map(({ from, to }) => ({ key: newKey(), from, to })),
});

// As the server keeps it.
export const savedForm = ({ types, other, closed }: Form): Pick<WebsiteSettings, "types" | "other" | "closed"> => ({
  types: Object.fromEntries(Object.entries(types).map(([id, { rooms, prices }]) => [id, { rooms, prices: amounts(prices) }])),
  other: other.map(({ key, prices, ...days }) => ({ ...days, prices: amounts(prices) })),
  closed: closed.map(({ from, to }) => ({ from, to })),
});
