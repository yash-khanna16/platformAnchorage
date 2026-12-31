"use client";
import { Close, Warning } from "@mui/icons-material";
import { Button, IconButton, Snackbar } from "@mui/joy";
import { usePathname } from "next/navigation";
import React, { useState } from "react";
import { clock, Waiting } from "@/app/lib/messages";
import DriverWindow from "./DriverWindow";
import { useMessages } from "./MessagesProvider";
import MessageWindow from "./MessageWindow";

const idOf = ({ what, booking_id, kind, trip, failed }: Waiting) => `${what} ${kind ? booking_id + kind + failed : trip}`;

function wordsFor({ what, names, message, at, failed, pick_up }: Waiting): string {
  const guest = names.join(" and ");
  if (what === "driver") return `No driver yet for ${guest}${pick_up ? `, pick-up at ${clock(pick_up)}` : ""}.`;
  if (at === "car_removed") return `${guest} does not know yet that the pick-up is cancelled.`;
  return `${at === "car_changed" ? "New driver details" : message} for ${guest} ${failed ? "did not go out" : "can go out now"}.`;
}

// At the bottom of every page: the next thing the front desk has to do. On Arrivals itself the orange
// lines say it.
export default function MessageReminder() {
  const { waiting, show } = useMessages();
  const page = usePathname();
  const [closed, setClosed] = useState<string[]>([]);

  const next = waiting.find((one) => !closed.includes(idOf(one)));
  if (!next || page === "/admin/arrivals") return null;
  const { what, booking_id, kind, trip } = next;
  return (
    <Snackbar
      open
      color="warning"
      variant="soft"
      startDecorator={<Warning />}
      endDecorator={
        <>
          <Button
            size="sm"
            color="warning"
            className="max-md:!min-h-[44px]"
            onClick={() => show(what === "driver" ? <DriverWindow trip={trip!} /> : <MessageWindow booking_id={booking_id} kind={kind!} />)}
          >
            {what === "driver" ? "Choose driver" : "Send"}
          </Button>
          <IconButton size="sm" color="warning" variant="plain" aria-label="Close" className="max-md:!h-11 max-md:!w-11" onClick={() => setClosed((all) => [...all, idOf(next)])}>
            <Close />
          </IconButton>
        </>
      }
    >
      {wordsFor(next)}
    </Snackbar>
  );
}
