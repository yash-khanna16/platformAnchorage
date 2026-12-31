"use client";
import { Schedule, WhatsApp } from "@mui/icons-material";
import { Button } from "@mui/joy";
import React, { useState } from "react";
import { clock, fetchMessage, isReady, noteByHand, plannedFor, Ready, sendMessage, time, WHATSAPP_TAB, whatsAppLink } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import Bubble from "./Bubble";
import NumberNote from "./NumberNote";
import { BUTTON, Buttons, NO_INTERNET, Problem, Title } from "./Window";

const NOT_SENT = {
  stopped: "This guest wrote STOP, so nothing is sent.",
  waiting: "WhatsApp has not approved this text yet. You can send it with “Change in WhatsApp”.",
  later: "WhatsApp does not answer right now. Please try again in a few minutes.",
  failed: "It did not go out. Please try again.",
  none: "There is no address to send it to.",
  unclear: "WhatsApp can't use this phone number.",
  company: "This is the company's number. Nothing is sent to it.",
};

function headOf({ at, name, guest, plan, shown, email, when, by_itself }: Ready): [string, string] {
  const told = plan ? time(plan.from) : "";
  if (at === "car_changed" && plan) return [`New driver details for ${guest}`, `The old ones went out ${told.includes(",") ? "on" : "at"} ${told}`];
  if (at === "car_removed" && plan) return [`Pick-up of ${guest} is cancelled`, `The driver details went out ${told.includes(",") ? "on" : "at"} ${told}`];
  const line = plan?.failed ? "It did not go out. Please send it once more." : plannedFor({ plan, when, by_itself }) ?? email ?? shown ?? "";
  return [`${name} for ${guest}`, line];
}

type Props = {
  booking_id: string;
  message: Ready;
  title?: string; // instead of its own
  canWait?: boolean; // offers to do it at its time, after a trip was saved
  onDone: (became: "sent" | "skipped" | "waits") => void;
};

// A ready message, to look at before it goes out: through the connected number, or with a tap in the
// front desk's own WhatsApp.
export default function MessageBox({ booking_id, message: given, title, canWait = false, onDone }: Props) {
  const [message, setMessage] = useState(given);
  const [busy, setBusy] = useState<"send" | "note" | null>(null);
  const [problem, setProblem] = useState("");
  const [opened, setOpened] = useState(false); // in WhatsApp, but that could not be noted here
  const { kind, plan, seen, to, connected, email, text, button, by_hand } = message;
  const one = { booking_id, kind, seen };
  const [ownTitle, line] = headOf(message);
  const waits = canWait && plan !== null && plan.from > Date.now();
  const number = "number" in to ? to.number : null;

  const fail = async (why: string) => {
    // What was noted meanwhile, for example that it failed, belongs to the next try.
    const now = await fetchMessage(booking_id, { kind });
    if (now.ok && isReady(now.data)) setMessage(now.data);
    setBusy(null);
    setProblem(why);
  };

  const send = async () => {
    if (sayViewOnly()) return;
    setBusy("send");
    setProblem("");
    const answer = await sendMessage(one);
    if (answer.ok && answer.data.ok) return onDone("sent");
    await fail(answer.ok ? ("reason" in answer.data ? NOT_SENT[answer.data.reason] : "") : answer.message ?? NO_INTERNET);
  };

  const note = async (skipped: boolean) => {
    if (sayViewOnly()) return;
    setBusy("note");
    setProblem("");
    const answer = await noteByHand({ ...one, skipped });
    if (answer.ok) return onDone(skipped ? "skipped" : "sent");
    setOpened(!skipped && !answer.message);
    await fail(answer.message ?? (skipped ? NO_INTERNET : "WhatsApp is open, but the internet is gone, so it is not noted here yet."));
  };

  // The note is on its way before WhatsApp opens in front of this page.
  const inWhatsApp = (words: string, variant: "solid" | "outlined") =>
    number && (
      <Button
        component="a"
        href={whatsAppLink(number, by_hand)}
        target={WHATSAPP_TAB}
        variant={variant}
        color={variant === "solid" ? "primary" : "neutral"}
        className={BUTTON}
        startDecorator={<WhatsApp />}
        disabled={busy !== null}
        onClick={(event: React.MouseEvent) => {
          if (sayViewOnly()) return event.preventDefault();
          note(false);
        }}
      >
        {words}
      </Button>
    );
  const plain = (words: string, onClick: () => void) => (
    <Button variant="plain" color="neutral" className={BUTTON} disabled={busy !== null} onClick={onClick}>
      {words}
    </Button>
  );
  const itself = (words: string, variant: "solid" | "outlined") => (
    <Button variant={variant} color={variant === "solid" ? "primary" : "neutral"} className={`${BUTTON} !px-[22px]`} loading={busy === "send"} disabled={busy === "note"} onClick={send}>
      {words}
    </Button>
  );

  return (
    <>
      <Title line={line}>{title ?? ownTitle}</Title>
      <Bubble text={connected || email ? text : by_hand} button={connected && !email ? button?.words : null} className="max-h-[400px] max-md:max-h-[330px]" />
      <NumberNote to={email ? { number: "" } : to} booking_id={booking_id} name={message.guest} className="mt-4" />
      <Problem>{problem}</Problem>
      <Buttons>
        {opened ? (
          <Button className={BUTTON} loading={busy === "note"} onClick={() => note(false)}>
            It is sent
          </Button>
        ) : (
          <>
            {waits && (
              <Button className={BUTTON} startDecorator={message.by_itself ? null : <Schedule />} disabled={busy !== null} onClick={() => onDone("waits")}>
                {message.by_itself ? "OK" : `Remind me at ${clock(plan!.from, true)}`}
              </Button>
            )}
            {email
              ? itself(plan && plan.from <= Date.now() ? "Send" : "Send now", "solid")
              : number && connected
                ? itself(waits || line.startsWith("Planned") ? "Send now" : "Send", waits ? "outlined" : "solid")
                : inWhatsApp(waits ? "Send now" : "Send in WhatsApp", waits ? "outlined" : "solid")}
            {!email && connected && inWhatsApp("Change in WhatsApp", "outlined")}
          </>
        )}
        {plan ? plain("Skip", () => note(true)) : plain("Cancel", () => onDone("waits"))}
      </Buttons>
    </>
  );
}
