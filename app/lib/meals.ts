// Meal counts of one guest on one day, and the changes staff make to them in Manage Meals

export const mealFields = [
  "breakfast_veg",
  "breakfast_nonveg",
  "lunch_veg",
  "lunch_nonveg",
  "dinner_veg",
  "dinner_nonveg",
] as const;

export type MealField = (typeof mealFields)[number];
export type MealRow = { booking_id: string } & Record<MealField, number>;

// One press on + or - (add), or one typed count (set)
export type MealChange = { booking_id: string; day: string; field: MealField } & ({ add: number } | { set: number });

export function withChanges<T extends MealRow>(row: T, changes: MealChange[]): T {
  return changes
    .filter((change) => change.booking_id === row.booking_id)
    .reduce(
      (result, change) => ({
        ...result,
        [change.field]: "set" in change ? change.set : Math.max(result[change.field] + change.add, 0),
      }),
      row
    );
}
