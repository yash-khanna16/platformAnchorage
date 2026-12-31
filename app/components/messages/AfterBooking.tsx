"use client";
import { Check } from "@mui/icons-material";
import { Button } from "@mui/joy";
import React, { useCallback, useEffect, useState } from "react";
import { clock, fetchMessage, isReady, sayChanged } from "@/app/lib/messages";
import { useAccess } from "@/app/lib/staff/useAccess";
import { useOpening } from "../Opening";
import { useAnswer } from "../useAnswer";
import MessageBox from "./MessageBox";
import { useOwnWindow } from "./MessagesProvider";
import { needsTap, NotLoaded } from "./MessageWindow";
import NumberNote from "./NumberNote";
import Window, { BUTTON, Buttons, Done, Loading, Title } from "./Window";

const HOUR = 60 * 60 * 1000;
const SAID = "Room Booked Successfully!";

export const addPickUp = (booking_id: string) => `/admin/add-movement?booking=${encodeURIComponent(booking_id)}`;

type Props = { booking_id: string; name: string; arrives: number; onClose: () => void };

// A room was booked: first the message to the guest, then the question whether a car is needed.
export default function AfterBooking({ booking_id, name, arrives, onClose }: Props) {
  const { close } = useOwnWindow();
  const { open } = useOpening();
  const [became, setBecame] = useState<string | null>(null);
  useEffect(sayChanged, []);
  const answer = useAnswer(useCallback(() => fetchMessage(booking_id), [booking_id]));
  const asks = useAccess()("transport") && arrives > Date.now() + HOUR; // else the guest is here or on the way
  const leave = () => {
    close();
    onClose();
  };

  const message = answer.data;
  if (!message) {
    return (
      <Window name={SAID} width={520} onClose={leave}>
        <Done>{SAID}</Done>
        {answer.failed ? <NotLoaded message={answer.message} again={answer.load} /> : <Loading />}
      </Window>
    );
  }
  if (isReady(message) && needsTap(message) && "number" in message.to && became === null) {
    return (
      <Window name={SAID} width={620} onClose={leave}>
        <Done>{SAID}</Done>
        <MessageBox
          booking_id={booking_id}
          message={message}
          title={`WhatsApp message to ${name}`}
          onDone={(done) => (asks ? setBecame(done === "sent" ? `sent ${clock(Date.now())}` : "not sent. You can still send it on Arrivals.") : leave())}
        />
      </Window>
    );
  }
  return (
    <Window name={SAID} width={520} onClose={null}>
      <Done>{SAID}</Done>
      {became !== null ? (
        <p className="flex items-center gap-1.5 text-[15px] leading-[22px]">
          {became.startsWith("sent") && <Check className="text-green-600" sx={{ fontSize: 20 }} />}
          WhatsApp message {became}
        </p>
      ) : (
        isReady(message) && (message.by_itself ? <p className="text-[15px] leading-[22px]">The WhatsApp message goes out by itself.</p> : <NumberNote to={message.to} booking_id={booking_id} name={name} />)
      )}
      {asks ? (
        <div className={became !== null || isReady(message) ? "mt-[22px]" : ""}>
          <Title>Does {name} need a pick-up?</Title>
          <p className="mt-1 text-sm text-gray-600">You can also add it later, on the page Arrivals.</p>
          <Buttons>
            <Button
              className={`${BUTTON} !px-[22px]`}
              onClick={() => {
                close();
                open(addPickUp(booking_id), "Add Movement");
              }}
            >
              Add pick-up
            </Button>
            <Button variant="plain" color="neutral" className={BUTTON} onClick={leave}>
              Not now
            </Button>
          </Buttons>
        </div>
      ) : (
        <Buttons>
          <Button className={`${BUTTON} !px-7`} onClick={leave}>
            OK
          </Button>
        </Buttons>
      )}
    </Window>
  );
}
