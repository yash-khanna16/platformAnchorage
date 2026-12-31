// The daily meal list, as the server sends it to Manage Meals, and how this app talks about it.
// The server decides who is suggested, what changed and when a meal is on.

import { insist } from "./insist";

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
  rows: Row[]; // the extra plates, then every guest
};
export type MealNews = {
  // Guests at the buffet who ask to be put on the list
  requests: { id: string; meal: Meal; kind: keyof Plates; room: string; name: string; company: string; line: string }[];
  reminder: { day: string; meal: Meal; changed: boolean } | null;
};

const EXTRA = "extra"; // plates without a name, in place of a booking
export const countOf = ({ veg, nonveg }: Plates) => veg + nonveg;

// Today in India, "2026-12-29".
export const today = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];

// ---- Talking to the server, through app/admin/live-meals/route.ts

const TOO_LATE = 409; // see stamp()
const TAB = "meals-tab";

// The window hears this when the server says that something about the meals changed, and
export const MEALS_CHANGED = "meals-changed";
// this when something was saved from here.
export const MEALS_SAVED = "meals-saved";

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

// `body` is asked again for every try.
async function talk<T>(url: string, body?: () => object): Promise<T> {
  let status = 0;
  try {
    const answer = await insist(async (signal) => {
      const text = body && JSON.stringify(body());
      const number = turn;
      const response = await fetch(url, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json" },
        body: text,
        cache: "no-store",
        signal,
      });
      if (response.status === TOO_LATE) {
        // Refused, and nothing newer went out from here: the clock was set back, or the tab was doubled.
        // Under a new name it goes through.
        if (number === turn) sessionStorage.removeItem(TAB);
        throw new Error("Overtaken by a later try");
      }
      return { status: response.status, data: response.ok ? ((await response.json()) as T) : null };
    });
    status = answer.status;
    if (answer.data) return answer.data;
  } catch {
    throw new MealTrouble(0);
  }
  throw new MealTrouble(status);
}

type DayAnswer = Omit<MealDay, "rows"> & { extras: Row["meals"]; guests: Row[] };
const inRows = ({ extras, guests, ...list }: DayAnswer): MealDay => ({
  ...list,
  rows: [{ booking_id: EXTRA, room: "", name: "Extra plates", company: "Visitors", status: "", line: "", meals: extras }, ...guests],
});
async function save<T>(body: () => object) {
  const answer = await talk<T>("/admin/live-meals", body);
  window.dispatchEvent(new Event(MEALS_SAVED));
  return answer;
}

export const readMealDay = async (day: string) => inRows(await talk<DayAnswer>(`/admin/live-meals?day=${day}`));
// What got stuck on a bad line can arrive half a minute later, and would undo what was saved in the
// meantime. So every try has a rising number, and the server leaves out what is older than the last one
// from the same tab. A tab keeps its name when somebody loads the page again because it hangs.
let turn = 0;
function stamp() {
  const page = sessionStorage.getItem(TAB) ?? Math.random().toString(36).slice(2);
  sessionStorage.setItem(TAB, page);
  turn = Math.max(turn + 1, Date.now());
  return { page, turn };
}
export const saveMealDay = async (step: "plates" | "informed" | "came", body: object) =>
  inRows(await save<DayAnswer>(() => ({ step, ...body, ...stamp() })));

export const readMealNews = () => talk<MealNews>("/admin/live-meals");
// Needs no number: the first answer counts, whoever it comes from.
export const answerGuest = (id: string, add: boolean) => save<MealNews>(() => ({ step: "answer", id, add }));
