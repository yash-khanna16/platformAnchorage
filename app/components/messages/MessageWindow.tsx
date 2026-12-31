"use client";
import { Button } from "@mui/joy";
import React, { useCallback, useEffect } from "react";
import { fetchMessage, isReady, Next } from "@/app/lib/messages";
import { useAnswer } from "../useAnswer";
import MessageBox from "./MessageBox";
import { useOwnWindow } from "./MessagesProvider";
import Window, { BUTTON, Buttons, Loading, NO_INTERNET, Problem } from "./Window";

// Why there is nothing to see, and once more.
export const NotLoaded = ({ message, again }: { message?: string; again: () => void }) => (
  <>
    <Problem>{message ?? NO_INTERNET}</Problem>
    <Buttons>
      <Button className={BUTTON} onClick={again}>
        Try again
      </Button>
    </Buttons>
  </>
);

export const needsTap = (message: Next) => isReady(message) && !message.by_itself && message.plan !== null && message.plan.from <= Date.now();

// One message to one guest. Without a kind the one that belongs to the step that was just taken. When
// that goes out by itself, there is nothing to do here.
export default function MessageWindow({ booking_id, kind }: { booking_id: string; kind?: string }) {
  const { close } = useOwnWindow();
  const message = useAnswer(useCallback(() => fetchMessage(booking_id, { kind }), [booking_id, kind]));
  const nothing = message.data !== null && !(kind ? isReady(message.data) : needsTap(message.data));
  useEffect(() => {
    if (nothing) close();
  }, [nothing, close]);

  return (
    <Window name="Message" width={620}>
      {message.data && isReady(message.data) ? (
        <MessageBox booking_id={booking_id} message={message.data} onDone={close} />
      ) : message.failed ? (
        <NotLoaded message={message.message} again={message.load} />
      ) : (
        <Loading />
      )}
    </Window>
  );
}
