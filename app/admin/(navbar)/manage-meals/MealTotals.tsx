import React from "react";
import { Alert, Checkbox, Chip } from "@mui/joy";
import { Close, Warning } from "@mui/icons-material";
import MealLabel from "@/app/components/meals/MealLabel";
import { countOf, Meal, MealDay, mealName, MEALS, Plates, rowsOf } from "@/app/lib/meals";

// Only the new guests of one meal. Who they are is kept, so nobody vanishes at the first press.
export type Only = { meal: Meal; ids: string[] };

type Props = {
  list: MealDay;
  phone: boolean;
  only: Only | null;
  onOnly: (only: Only | null) => void;
  onInformed: (meal: Meal, informed: boolean) => void;
};

// The plates of every meal, and if the kitchen knows them.
export default function MealTotals({ list, phone, only, onOnly, onInformed }: Props) {
  const totals = MEALS.map((meal) => {
    const cells = rowsOf(list).map((row) => row.meals[meal]);
    const sum = (count: (plates: Plates) => number, of = cells) => of.reduce((all, cell) => all + count(cell), 0);
    const { told, changed, canTell, canCome } = list.meals[meal];
    const knows = told !== null && changed.length === 0;
    return (
      <div key={meal}>
        <div className={`flex items-center ${phone ? "min-h-[38px] gap-2" : "gap-3"}`}>
          {phone && <div className="w-[70px] text-sm font-semibold">{mealName[meal]}</div>}
          <MealLabel kind="veg">
            {phone ? "" : `${mealName[meal]} `}Veg: {sum((plates) => plates.veg)}
          </MealLabel>
          <MealLabel kind="nonveg">
            {phone ? "" : `${mealName[meal]} `}N.Veg: {sum((plates) => plates.nonveg)}
          </MealLabel>
          {phone && canCome && <Came all={sum(countOf)} came={sum(countOf, cells.filter((cell) => cell.came !== null))} />}
        </div>
        {(!phone || canTell) && (
          <div className={`flex items-center gap-3 ${phone ? "pl-[78px]" : "mt-2.5 min-h-6"}`}>
            {canTell && (
              <Checkbox
                size="sm"
                color={told !== null && !knows ? "warning" : knows ? "primary" : "neutral"}
                checked={knows}
                onChange={() => onInformed(meal, !knows)}
                label={knows && told ? `Kitchen informed ${told}` : "Kitchen informed"}
                sx={phone ? { minHeight: 44, alignItems: "center" } : undefined}
              />
            )}
            {canTell && <NewGuests list={list} meal={meal} phone={phone} only={only} onOnly={onOnly} />}
            {!phone && canCome && <Came all={sum(countOf)} came={sum(countOf, cells.filter((cell) => cell.came !== null))} />}
          </div>
        )}
      </div>
    );
  });

  return (
    <>
      <div className={phone ? "mt-5 mb-4 flex flex-col gap-0.5" : "my-5 flex flex-wrap gap-x-8 gap-y-4"}>{totals}</div>
      {MEALS.filter((meal) => list.meals[meal].changed.length > 0).map((meal) => (
        <Changed key={meal} meal={meal} {...list.meals[meal]} phone={phone} />
      ))}
    </>
  );
}

const Came = ({ came, all }: { came: number; all: number }) => (
  <div className="whitespace-nowrap text-sm text-gray-600">
    {came} of {all} came
  </div>
);

function NewGuests({ list, meal, phone, only, onOnly }: Pick<Props, "list" | "phone" | "only" | "onOnly"> & { meal: Meal }) {
  const isOn = only?.meal === meal;
  const ids = isOn ? only.ids : list.guests.filter((guest) => guest.meals[meal].state === "new").map((guest) => guest.booking_id);
  if (ids.length === 0) return null;
  return (
    <button type="button" aria-pressed={isOn} onClick={() => onOnly(isOn ? null : { meal, ids })} className={`flex items-center ${phone ? "min-h-11" : ""}`}>
      <Chip component="span" color="warning" variant={isOn ? "solid" : "soft"} endDecorator={isOn && <Close sx={{ fontSize: 16 }} />}>
        {ids.length} new guest{ids.length === 1 ? "" : "s"}
      </Chip>
    </button>
  );
}

const signed = (count: number) => `${count > 0 ? "+" : "\u2212"}${Math.abs(count)}`;

// What is different since the kitchen was told.
function Changed({ meal, told, changed, phone }: MealDay["meals"][Meal] & { meal: Meal; phone: boolean }) {
  return (
    <Alert color="warning" variant="soft" startDecorator={<Warning />} sx={{ alignItems: "flex-start", marginBottom: "20px" }}>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="leading-6">
          {mealName[meal]} changed since {told}
        </div>
        {changed.map(({ who, veg, nonveg }) => (
          <div key={who} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className={`font-normal ${phone ? "min-w-0 flex-1" : "min-w-[330px]"}`}>{who}</div>
            <div className="flex gap-2">
              {veg !== 0 && <MealLabel kind="veg">{signed(veg)} Veg</MealLabel>}
              {nonveg !== 0 && <MealLabel kind="nonveg">{signed(nonveg)} N.Veg</MealLabel>}
            </div>
          </div>
        ))}
      </div>
    </Alert>
  );
}
