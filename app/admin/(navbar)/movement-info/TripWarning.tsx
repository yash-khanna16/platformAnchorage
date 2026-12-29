import React from "react";
import { formatDate } from "@/app/actions/utils";
import type { OpenTrips } from "@/app/actions/movement";

const TripWarning: React.FC<{ what: "driver" | "car"; open: OpenTrips }> = ({ what, open }) => {
  if (!open.trips || !open.next_trip) return null;
  const [date, time] = formatDate(open.next_trip).split(" ");
  const one = open.trips === 1;
  return (
    <div className="text-red-600 font-semibold max-w-[420px]">
      This {what} still has {one ? "a trip on" : `${open.trips} trips, the first on`}{" "}
      <span className="whitespace-nowrap">{date}</span> at {time}. Please choose another {what} for{" "}
      {one ? "it" : "them"} in Manage Movement.
    </div>
  );
};

export default TripWarning;
