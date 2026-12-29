"use client";
import { Input } from "@mui/joy";
import React from "react";
import type { Plan } from "@/app/actions/website";

const PLANS: Record<Plan, string> = { room: "Room only", breakfast: "With breakfast" };

type Props = {
  of: string; // what it is the price of
  plan: Plan;
  value: string;
  empty: string; // what an empty field means
  onChange: (value: string) => void;
  className?: string;
};

// The names of the two prices stand above the columns, and on the phone above each field.
export default function Price({ of, plan, value, empty, onChange, className = "" }: Props) {
  return (
    <div className={className}>
      <span aria-hidden className="md:hidden block mb-1 text-sm text-gray-600">
        {PLANS[plan]}
      </span>
      <Input
        value={value}
        placeholder={empty}
        startDecorator="₹"
        onChange={({ target }) => onChange(target.value.replace(/[^\d.]/g, "").slice(0, 8))}
        slotProps={{ input: { inputMode: "numeric", autoComplete: "off", "aria-label": `${of}, ${PLANS[plan].toLowerCase()}` } }}
        className="max-md:min-h-[44px]"
        sx={{ "--Input-paddingInline": "10px" }}
      />
    </div>
  );
}
