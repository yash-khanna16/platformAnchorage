"use client";
import { FormControl, FormLabel, Input } from "@mui/joy";
import React from "react";

// Asks for the phone number of a driver who has none yet. A trip can be saved without it.
export default function DriverNumber({ driver, value, onChange }: { driver: string; value: string; onChange: (phone: string) => void }) {
  return (
    <div className="mt-3 rounded-lg bg-tint-new px-4 pb-4 pt-3.5 text-when-now">
      <FormControl>
        <FormLabel sx={{ fontSize: 16, lineHeight: "24px", color: "inherit", mb: 1 }}>{driver}&apos;s phone number</FormLabel>
        <Input type="tel" size="lg" placeholder="Phone Number" value={value} onChange={(event) => onChange(event.target.value)} />
      </FormControl>
      <p className="mt-2 text-sm">The guest gets it with the driver details. You enter it only once.</p>
    </div>
  );
}
