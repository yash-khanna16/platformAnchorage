"use server";

import { fetchMealsByDate, updateMeals } from "@/app/actions/api";
import { mealFields, withChanges, type MealChange, type MealRow } from "@/app/lib/meals";

function countsOf(row: MealRow): MealRow {
  const counts = { booking_id: row.booking_id } as MealRow;
  mealFields.forEach((field) => (counts[field] = row[field]));
  return counts;
}

// Saves only the guests that were changed. The changes are put on top of the counts in the
// database at this moment, because other computers and the guests change them too.
// This runs here and not in the browser, so a slow connection can't bring old counts back
// and a save that has started is finished even when the page is left.
export async function saveMeals(
  token: string,
  day: string,
  changes: MealChange[]
): Promise<{ rows: MealRow[]; message: string | null }> {
  const current = await fetchMealsByDate(token, day);
  if (!Array.isArray(current)) throw new Error("Meals could not be loaded");

  const rows = (current as MealRow[]).map((row) => withChanges(countsOf(row), changes));
  const changed = rows.filter((row) => changes.some((change) => change.booking_id === row.booking_id));
  const result = changed.length > 0 ? await updateMeals(token, changed.map((row) => ({ ...row, date: day }))) : null;

  // Without a message, a booking was deleted meanwhile and its meals could not be saved
  const allSaved = changes.every((change) => changed.some((row) => row.booking_id === change.booking_id));
  return { rows, message: allSaved && result ? result.message : null };
}
