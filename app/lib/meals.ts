// The daily meal list, as the server sends it to Manage Meals, and how this app talks about it.
// The server decides who is suggested, what changed and when a meal is on.

export const MEALS = ["breakfast", "lunch", "dinner"] as const;
export type Meal = (typeof MEALS)[number];
export const mealName: Record<Meal, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" };

export type Plates = { veg: number; nonveg: number };
export type Cell = Plates & {
  // suggested: from the day before, nobody confirmed it. new: somebody has to decide.
  state: "decided" | "suggested" | "new" | "none";
  came: string | null; // "7:48 am", empty if it was ticked long after the meal
};
export type Row = {
  booking_id: string;
  room: string;
  name: string;
  company: string;
  status: "Active" | "Upcoming" | "Expired" | "";
  line: string; // "Arrives 6:30 pm"
  meals: Record<Meal, Cell>;
};
export type MealDay = {
  day: string;
  meals: Record<Meal, { told: string | null; changed: (Plates & { who: string })[]; canTell: boolean; canCome: boolean }>;
  extras: Record<Meal, Cell>;
  guests: Row[];
};
export type MealNews = {
  // Guests at the buffet who ask to be put on the list
  requests: { id: string; meal: Meal; kind: keyof Plates; room: string; name: string; company: string; line: string }[];
  reminder: { day: string; meal: Meal; changed: boolean } | null;
};

export const EXTRA = "extra"; // plates without a name, in place of a booking
export const rowsOf = (list: MealDay): Row[] => [
  { booking_id: EXTRA, room: "", name: "Extra plates", company: "Visitors", status: "", line: "", meals: list.extras },
  ...list.guests,
];
export const countOf = ({ veg, nonveg }: Plates) => veg + nonveg;

// Today in India, "2026-12-29".
export const today = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];

// ---- Talking to the server, through app/admin/live-meals/route.ts

// The window hears this when the server says that something about the meals changed.
export const MEALS_CHANGED = "meals-changed";

export type Step = "plates" | "informed" | "came" | "answer";
export class MealTrouble extends Error {
  // status: the server's answer, or 0 without one.
  constructor(readonly status: number) {
    super("The meals could not be reached");
  }
  // The line dropped or the server was away, so the same request can go out again.
  get isPassing() {
    return this.status === 0 || this.status >= 500;
  }
  // Signed out, or the meals are not open any more for this person.
  get isRefused() {
    return this.status === 401 || this.status === 403;
  }
}

const GIVE_UP_AFTER = 15 * 1000;

async function talk<T>(url: string, body?: object): Promise<T> {
  const request = new AbortController();
  const giveUp = setTimeout(() => request.abort(), GIVE_UP_AFTER);
  let status = 0;
  try {
    const response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: request.signal,
    });
    status = response.status;
    if (response.ok) return await response.json();
  } catch {
    throw new MealTrouble(0);
  } finally {
    clearTimeout(giveUp);
  }
  throw new MealTrouble(status);
}

export const readMealDay = (day: string) => talk<MealDay>(`/admin/live-meals?day=${day}`);
export const readMealNews = () => talk<MealNews>("/admin/live-meals");
export const sendMeals = <T = MealDay>(step: Step, body: object) => talk<T>("/admin/live-meals", { step, ...body });
