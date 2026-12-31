"use client";
import { WhatsApp } from "@mui/icons-material";
import { Button, Switch } from "@mui/joy";
import React, { useCallback, useState } from "react";
import { fetchGuest, GuestMessage, keepQuiet, OneGuest, time, WHATSAPP_TAB, whatsAppLink } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { useOpening } from "../Opening";
import { useAnswer } from "../useAnswer";
import { addPickUp } from "./AfterBooking";
import DriverWindow from "./DriverWindow";
import { useMessages, useOwnWindow } from "./MessagesProvider";
import MessageWindow, { NotLoaded } from "./MessageWindow";
import NumberNote, { NOTE } from "./NumberNote";
import Window, { BUTTON, Buttons, Loading, NO_INTERNET, Problem, Title } from "./Window";

type Act = "Send" | "Send now" | "Send again" | "Choose driver" | "Add pick-up";

// Where one message stands, and what somebody can do about it now.
function stateOf({ email, sent, plan, waiting, when, can }: GuestMessage, { to, connected, by_itself }: OneGuest): { line: string; act?: Act } {
  const blocked = !email && "problem" in to;
  const offer = (act: Act) => (can && !blocked ? act : undefined);
  if (plan?.failed) return { line: "It did not go out", act: offer("Send") };
  if (plan?.waits) return { line: "Waits for the driver", act: "Choose driver" };
  if (plan && blocked) return { line: "Waits for the guest's number" };
  if (plan && plan.from > Date.now()) return { line: `${plan.by_itself && (email || (connected && by_itself)) ? "Planned for" : "From"} ${time(plan.from, true)}`, act: offer("Send now") };
  if (plan) return plan.tap ? { line: "Can go out now", act: offer("Send") } : { line: "Goes out by itself in a moment" };
  if (sent) {
    const at = time(sent.at);
    if (sent.state === "skipped") return { line: "Skipped", act: offer("Send now") };
    if (sent.state === "by_email" || email) return { line: `Sent by email ${at}`, act: offer("Send again") };
    return { line: `${sent.state === "read" ? "Read" : "Sent"} ${at}`, act: offer("Send again") };
  }
  if (waiting?.needs === "car") return { line: "No car entered", act: "Add pick-up" };
  if (waiting?.needs === "email") return { line: "By email, once the email ID is known" };
  if (waiting?.needs === "arrival") return { line: waiting.from ? time(waiting.from, true) : when };
  return { line: "Not sent", act: offer("Send now") };
}

// Every message one guest got and still gets.
export default function GuestWindow({ booking_id }: { booking_id: string }) {
  const { close } = useOwnWindow();
  const { show } = useMessages();
  const { open } = useOpening();
  const answer = useAnswer(useCallback(() => fetchGuest(booking_id), [booking_id]));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const guest = answer.data;
  if (!guest) {
    return (
      <Window name="Messages" width={560}>
        {answer.failed ? <NotLoaded message={answer.message} again={answer.load} /> : <Loading />}
      </Window>
    );
  }
  const { name, room, shown, to, trip, off, stopped, connected, by_itself, messages } = guest;
  const flips = connected && by_itself ? "Messages to this guest" : "Reminders for this guest";

  const act = (what: Act, kind: string) => {
    if (what === "Choose driver" && trip) return show(<DriverWindow trip={trip.id} />);
    if (what !== "Add pick-up") return show(<MessageWindow booking_id={booking_id} kind={kind} />);
    close();
    open(addPickUp(booking_id), "Add Movement");
  };
  const flip = async () => {
    if (sayViewOnly()) return;
    setBusy(true);
    const done = await keepQuiet(booking_id, !off);
    if (done.ok) await answer.load();
    setProblem(done.ok ? "" : done.message ?? NO_INTERNET);
    setBusy(false);
  };

  return (
    <Window name={`Messages to ${name}`} width={560}>
      <Title line={[shown, `room ${room}`].filter(Boolean).join(", ")}>Messages to {name}</Title>
      <NumberNote to={to} booking_id={booking_id} name={name} className="mb-3" />
      {stopped && <div className={`${NOTE} mb-3`}>This guest wrote STOP. Nothing is sent.</div>}
      <ul className="border-b border-gray-200">
        {messages.map((message) => {
          const { line, act: what } = stateOf(message, guest);
          return (
            <li key={message.kind} className="flex min-h-[56px] items-center gap-3 border-t border-gray-200 py-2 max-md:min-h-[60px]">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium leading-[22px]">{message.name}</span>
                <span className="block text-sm text-gray-600">{line}</span>
              </span>
              {what && !(stopped && what.startsWith("Send")) && (
                <Button
                  data-needs={what.startsWith("Send") ? undefined : "transport"}
                  size="sm"
                  variant={what === "Send" ? "solid" : "outlined"}
                  color={what === "Send" ? "primary" : "neutral"}
                  className="shrink-0 max-md:!min-h-[44px] max-md:!text-[15px]"
                  onClick={() => act(what, message.kind)}
                >
                  {what}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <Problem>{problem}</Problem>
      {"number" in to && (
        <Buttons>
          <Button component="a" href={whatsAppLink(to.number)} target={WHATSAPP_TAB} variant="outlined" color="neutral" className={BUTTON} startDecorator={<WhatsApp />}>
            Open the chat
          </Button>
          <Switch
            component="label"
            checked={!off}
            disabled={busy}
            onChange={flip}
            className="ml-auto min-h-[44px]"
            slotProps={{ input: { "aria-label": flips } }}
            endDecorator={<span className="text-sm">{flips}</span>}
          />
        </Buttons>
      )}
    </Window>
  );
}
