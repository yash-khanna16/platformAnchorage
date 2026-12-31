"use client";
// What stands in the columns of the page Arrivals. On a phone the same stands on a card.
import { DoneAll, Visibility } from "@mui/icons-material";
import { Button, ButtonProps, IconButton } from "@mui/joy";
import React, { createContext, useContext, useState } from "react";
import { addPickUp } from "@/app/components/messages/AfterBooking";
import DriverWindow from "@/app/components/messages/DriverWindow";
import GuestWindow from "@/app/components/messages/GuestWindow";
import IdWindow from "@/app/components/messages/IdWindow";
import { useMessages } from "@/app/components/messages/MessagesProvider";
import MessageWindow from "@/app/components/messages/MessageWindow";
import { NumberWindow } from "@/app/components/messages/NumberWindow";
import { NO_INTERNET } from "@/app/components/messages/Window";
import { useOpening } from "@/app/components/Opening";
import { clock, dayOf, Guest, keepQuiet, noteArrived, time, Trip } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";

type Page = {
  day: string;
  connected: boolean; // the front desk's number
  by_itself: boolean; // what is due goes out without a tap
  say: (problem: string) => void; // what did not work
};
export const PageContext = createContext<Page>({ day: "", connected: false, by_itself: false, say: () => {} });

export const Small = ({ className = "", ...props }: ButtonProps & { "data-needs"?: string }) => (
  <Button size="sm" variant="outlined" color="neutral" className={`shrink-0 !px-2.5 max-md:!min-h-[44px] max-md:!px-3.5 max-md:!text-[15px] ${className}`} {...props} />
);

// Two lines: what it is, and what about it.
export const Two = ({ children, line, className = "" }: { children: React.ReactNode; line?: React.ReactNode; className?: string }) => (
  <>
    <span className={`block text-sm font-medium [overflow-wrap:anywhere] ${className}`}>{children}</span>
    {line && <span className="block text-[13px] leading-[18px] text-gray-600">{line}</span>}
  </>
);

// ---- The hotel car

export const nobodyDrives = (trip: Trip | null): trip is Trip => trip !== null && !trip.driver;
// "Airport T3, 3:30 pm"
export const pickUpAt = ({ place, at }: Trip, arrives: number) => `${place}, ${dayOf(at) === dayOf(arrives) ? clock(at) : time(at)}`;

export function AddPickUp({ booking_id }: Pick<Guest, "booking_id">) {
  const { open } = useOpening();
  return (
    <Small data-needs="transport" onClick={() => open(addPickUp(booking_id), "Add Movement")}>
      Add pick-up
    </Small>
  );
}

export function ChooseDriver({ trip }: { trip: Trip }) {
  const { show } = useMessages();
  return (
    <Small data-needs="transport" onClick={() => show(<DriverWindow trip={trip.id} />)}>
      Choose driver
    </Small>
  );
}

// ---- WhatsApp

const PROBLEM = { company: "Company's number", none: "No phone number", unclear: "Unclear number" };

// The one thing about a guest's messages that matters now.
type Now = "number" | "stopped" | "off" | "quiet" | "send" | "driver" | "planned" | "last" | "nothing";
export function whatMatters({ to, stopped, off, quiet_until, next, last }: Guest, { day, connected }: Page): Now {
  if ("problem" in to) return "number";
  if (stopped) return "stopped";
  if (off) return "off";
  if (connected && quiet_until && new Date(quiet_until).getTime() > Date.now()) return "quiet";
  if (next?.tap) return "send";
  if (next?.waits) return "driver";
  if (next && (!last || dayOf(next.from) <= day)) return "planned";
  return last ? "last" : "nothing";
}

function wordsAbout(last: NonNullable<Guest["last"]>, needsEmail: boolean): [string, React.ReactNode] {
  const { name, state } = last;
  const at = time(last.at);
  const more = needsEmail ? ". No email ID yet" : "";
  if (state === "no_whatsapp") return ["Not on WhatsApp", `Not sent${more}`];
  if (state === "by_email") return ["Not on WhatsApp", `Sent by email ${at}`];
  if (state === "failed") return [name, "It did not go out"];
  if (state === "skipped") return [name, `Skipped${more}`];
  if (state !== "read") return [name, `Sent ${at}${more}`];
  return [
    name,
    <>
      <DoneAll className="mr-1 align-[-3px] text-blue-700" sx={{ fontSize: 16 }} />
      Read {at}
      {more}
    </>,
  ];
}

export function WhatsAppCell({ guest }: { guest: Guest }) {
  const page = useContext(PageContext);
  const { connected, by_itself, say } = page;
  const { show } = useMessages();
  const [busy, setBusy] = useState(false);
  const { booking_id, name, to, quiet_until, next, last, trip, has_email, arrived_at } = guest;

  const quiet = async (isQuiet: boolean) => {
    if (sayViewOnly()) return;
    setBusy(true);
    const answer = await keepQuiet(booking_id, isQuiet);
    setBusy(false);
    if (!answer.ok) say(answer.message ?? NO_INTERNET);
  };
  const open = (kind: string) => show(<MessageWindow booking_id={booking_id} kind={kind} />);

  const cells: Record<Now, () => [React.ReactNode, React.ReactNode?, React.ReactNode?]> = {
    number: () => [
      "problem" in to && PROBLEM[to.problem],
      "Nothing is sent",
      <Small key="1" onClick={() => show(<NumberWindow title={`Phone number of ${name}`} booking_id={booking_id} />)}>
        Add guest&apos;s number
      </Small>,
    ],
    stopped: () => ["Guest wrote STOP", "Nothing is sent"],
    off: () => [
      connected ? "You do this chat" : "Reminders are off",
      connected ? "Software is off" : "For this guest",
      <Small key="1" disabled={busy} onClick={() => quiet(false)}>
        Switch on
      </Small>,
    ],
    quiet: () => [
      "You're writing",
      `Software quiet until ${clock(quiet_until!)}`,
      <span key="1" className="flex gap-1">
        <Small disabled={busy} onClick={() => quiet(false)}>
          Start now
        </Small>
        <Small variant="plain" disabled={busy} onClick={() => quiet(true)}>
          Keep quiet
        </Small>
      </span>,
    ],
    send: () => [
      next!.name,
      next!.failed ? "It did not go out" : "Can go out now",
      <Small key="1" variant="solid" color="primary" onClick={() => open(next!.kind)}>
        Send
      </Small>,
    ],
    driver: () => [next!.name, "Waits for the driver", trip && <ChooseDriver key="1" trip={trip} />],
    planned: () => [
      next!.name,
      next!.from > Date.now() ? `${next!.by_itself && connected && by_itself ? "Planned for" : "From"} ${time(next!.from, true)}` : "Goes out in a moment",
      <Small key="1" onClick={() => open(next!.kind)}>
        Check
      </Small>,
    ],
    last: () => [
      ...wordsAbout(last!, !has_email && !arrived_at),
      last!.state === "skipped" && (
        <Small key="1" onClick={() => open(last!.kind)}>
          Send
        </Small>
      ),
    ],
    nothing: () => [<span key="1" className="font-normal text-gray-600">Nothing planned</span>],
  };
  const [title, line, act] = cells[whatMatters(guest, page)]();
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button type="button" className="min-w-[96px] flex-1 text-left max-md:min-h-[44px]" onClick={() => show(<GuestWindow booking_id={booking_id} />)}>
        <Two line={line}>{title}</Two>
      </button>
      {act}
    </div>
  );
}

// Orange is what the number in the menu counts, and a phone number that no message can go to.
export function useIsOrange() {
  const { waiting } = useMessages();
  return ({ booking_id, trip, to, arrived_at }: Guest) =>
    "problem" in to ? !arrived_at : waiting.some((one) => one.booking_id === booking_id || (one.trip !== null && one.trip === trip?.id));
}

// ---- Check-in

export function IdCell({ guest }: { guest: Guest }) {
  const { show } = useMessages();
  if (!guest.front && !guest.back) return <span className="text-sm text-gray-600">Not yet</span>;
  return (
    <span className="flex items-center gap-0.5">
      <span className="whitespace-nowrap text-sm font-medium text-green-700">ID is here</span>
      <IconButton size="sm" color="primary" variant="plain" aria-label={`ID of ${guest.name}`} className="max-md:!h-11 max-md:!w-11" onClick={() => show(<IdWindow {...guest} />)}>
        <Visibility sx={{ fontSize: 20 }} />
      </IconButton>
    </span>
  );
}

const NOT_ARRIVED = {
  gone: "This booking is over.",
  no_id: "There is no ID yet. Please check this guest in at the front desk.",
  another_day: "This booking begins on another day. Please change the booking first.",
};

export function ArrivedCell({ guest }: { guest: Guest }) {
  const { say } = useContext(PageContext);
  const { show } = useMessages();
  const [busy, setBusy] = useState(false);
  const { booking_id, front, arrived_at } = guest;
  if (arrived_at) {
    return (
      <Two line={time(arrived_at)} className="text-green-700">
        Arrived
      </Two>
    );
  }
  if (!front) return null;

  // Then the message for guests who are here is ready.
  const arrive = async () => {
    if (sayViewOnly()) return;
    setBusy(true);
    const answer = await noteArrived(booking_id);
    setBusy(false);
    if (answer.ok && answer.data.ok) return show(<MessageWindow booking_id={booking_id} />);
    say(answer.ok ? ("reason" in answer.data ? NOT_ARRIVED[answer.data.reason] : "") : answer.message ?? NO_INTERNET);
  };
  return (
    <Small variant="solid" color="primary" loading={busy} onClick={arrive}>
      Arrived
    </Small>
  );
}
