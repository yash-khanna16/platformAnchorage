"use client";
import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { Close, Warning } from "@mui/icons-material";
import { Button, IconButton, Snackbar } from "@mui/joy";
import { useOpening } from "../Opening";
import { useMealNews } from "./MealNewsProvider";

const PAGE = "/admin/manage-meals";

// At the bottom of every other page, as long as the kitchen doesn't know the list. An open window
// lies above it, so that it never covers a button there.
export default function MealReminder() {
  const { reminder } = useMealNews();
  const { open } = useOpening();
  const page = usePathname();
  const [closed, setClosed] = useState<string[]>([]);

  if (!reminder || page === PAGE) return null;
  const { day, meal, changed } = reminder;
  const id = `${day} ${meal} ${changed}`; // a change after a "not yet" is something new
  const text = changed ? `${meal[0].toUpperCase()}${meal.slice(1)} changed. Kitchen not informed yet.` : `Kitchen not informed about ${meal} yet.`;
  return (
    <Snackbar
      open={!closed.includes(id)}
      color="warning"
      variant="soft"
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      sx={{ zIndex: "popup" }}
      startDecorator={<Warning />}
      endDecorator={
        <>
          <Button size="sm" color="warning" onClick={() => open(`${PAGE}?day=${day}`, "Manage Meals")}>
            Open list
          </Button>
          <IconButton size="sm" color="warning" variant="plain" aria-label="Close" onClick={() => setClosed((all) => [...all, id])}>
            <Close />
          </IconButton>
        </>
      }
    >
      {text}
    </Snackbar>
  );
}
