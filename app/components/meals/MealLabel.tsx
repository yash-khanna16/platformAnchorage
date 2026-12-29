import React from "react";

const looks = {
  veg: "border-green-300 bg-green-50 text-green-800",
  nonveg: "border-red-300 bg-red-50 text-red-800",
};

// "Dinner Veg: 10", green or red.
export default function MealLabel({ kind, children }: { kind: "veg" | "nonveg"; children: React.ReactNode }) {
  return <div className={`text-sm border px-2 font-medium py-1 rounded-2xl w-fit whitespace-nowrap ${looks[kind]}`}>{children}</div>;
}
