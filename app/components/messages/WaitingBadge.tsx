"use client";
import React from "react";
import { useMessages } from "./MessagesProvider";

const LOOK = "bg-[#9A5B13] text-white";

// How many things wait for the front desk, beside Arrivals in the menu.
export default function WaitingBadge() {
  const { length } = useMessages().waiting;
  return length > 0 ? <div className={`${LOOK} rounded-full px-2`}>{length}</div> : null;
}

// On a phone the menu is closed, so its button says it too.
export function WaitingDot() {
  const { length } = useMessages().waiting;
  if (length === 0) return null;
  return (
    <span data-needs="bookings" className="absolute -right-1.5 -top-[7px] rounded-full bg-white p-0.5">
      <span className={`${LOOK} block min-w-[18px] rounded-full px-1 text-center text-[13px] font-semibold leading-[18px]`}>{length}</span>
    </span>
  );
}
