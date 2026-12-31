"use client";
import { Box } from "@mui/joy";
import React from "react";
import MealReminder from "./meals/MealReminder";
import MessageReminder from "./messages/MessageReminder";

// They stand in one line below the other, instead of each in the same corner.
const bar = {
  position: "static",
  pointerEvents: "auto",
  "--Snackbar-translateX": "0px",
  "@media (max-width: 767px)": { width: "100%", minWidth: 0, padding: "10px 6px 10px 14px" },
};

// What has to be done, at the bottom of every page. An open window lies above it, so that it never
// covers a button there, and the page gets a little longer, more with two of them, so that its last
// buttons can be moved out from behind it.
export default function Reminders() {
  return (
    <>
      <Box className="peer pointer-events-none fixed inset-x-3 bottom-3 z-[1000] flex flex-col items-center gap-2" sx={{ "& > .MuiSnackbar-root": bar }}>
        <MessageReminder />
        <MealReminder />
      </Box>
      <div aria-hidden="true" className="h-20 peer-has-[>:nth-child(2)]:h-40 peer-empty:hidden print:hidden" />
    </>
  );
}
