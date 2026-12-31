"use client";
import { Button } from "@mui/joy";
import React from "react";
import { To, troubleWith } from "@/app/lib/messages";
import { useMessages } from "./MessagesProvider";
import { NumberWindow } from "./NumberWindow";

export const NOTE = "flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-md bg-tint-new px-3.5 py-3 text-sm font-medium text-when-now";

// Why nothing goes to a guest's number, and the way to a better one.
export default function NumberNote({ to, booking_id, name, className = "" }: { to: To; booking_id: string; name: string; className?: string }) {
  const { show } = useMessages();
  const trouble = troubleWith(to);
  if (!trouble) return null;
  return (
    <div className={`${NOTE} ${className}`}>
      <span className="min-w-[190px] flex-1">{trouble}</span>
      <Button
        data-needs="bookings"
        size="sm"
        variant="outlined"
        color="warning"
        className="max-md:!min-h-[44px]"
        onClick={() => show(<NumberWindow title={`Phone number of ${name}`} booking_id={booking_id} />)}
      >
        Add guest&apos;s number
      </Button>
    </div>
  );
}
