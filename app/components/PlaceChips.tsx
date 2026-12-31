import { Button } from "@mui/joy";
import React from "react";

// The places typed most, to tap instead of typing.
export default function PlaceChips({ places, onPick }: { places: string[]; onPick: (place: string) => void }) {
  if (places.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {places.map((place) => (
        <Button
          key={place}
          size="sm"
          variant="outlined"
          color="neutral"
          className="!rounded-full !px-3.5 !text-sm !font-medium max-md:!min-h-[44px]"
          onClick={() => onPick(place)}
        >
          {place}
        </Button>
      ))}
    </div>
  );
}
