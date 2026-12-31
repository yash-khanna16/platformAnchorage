"use client";
import { Visibility } from "@mui/icons-material";
import { Snackbar } from "@mui/joy";
import React, { useEffect, useState } from "react";
import { VIEW_ONLY } from "@/app/lib/staff/useAccess";

// What somebody with "View only" reads in place of a change, on every page. See sayViewOnly.
export default function ViewOnlyNote() {
  const [note, setNote] = useState({ text: "", time: 0 }); // the time, so that every press shows it anew
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const say = (event: Event) => {
      setNote({ text: (event as CustomEvent<string>).detail, time: event.timeStamp });
      setOpen(true);
    };
    window.addEventListener(VIEW_ONLY, say);
    return () => window.removeEventListener(VIEW_ONLY, say);
  }, []);
  return (
    <Snackbar
      key={note.time}
      open={open}
      variant="solid"
      startDecorator={<Visibility />}
      autoHideDuration={4000}
      onClose={(_, reason) => reason !== "clickaway" && setOpen(false)}
    >
      {note.text}
    </Snackbar>
  );
}
