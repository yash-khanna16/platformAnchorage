"use client";
import { Button } from "@mui/joy";
import React, { useCallback, useEffect, useState } from "react";
import { fetchMessage, isDue, isReady, isWaiting, Next, sayChanged, time } from "@/app/lib/messages";
import { useAnswer } from "../useAnswer";
import MessageBox from "./MessageBox";
import { useOwnWindow } from "./MessagesProvider";
import { NotLoaded } from "./MessageWindow";
import Window, { BUTTON, Buttons, Done, Loading, Title } from "./Window";

type Props = {
  said?: string; // "Movement Added Successfully!", else the window only comes with a message
  bookings: string[]; // everybody in the car
  isNew?: boolean; // then also what goes out later. After a change only what a guest has to hear now
  onClose?: () => void;
};

const isNow = (message: Next) => isReady(message) && (["car_changed", "car_removed"].includes(message.at) || !message.plan || isDue(message.plan));

// Once a trip is saved, the message that belongs to it is ready, for one guest after the other.
export default function AfterTrip({ said, bookings, isNew = false, onClose }: Props) {
  const { close } = useOwnWindow();
  const [turn, setTurn] = useState(0);
  useEffect(sayChanged, []);
  const leave = () => {
    close();
    onClose?.();
  };
  const messages = useAnswer(
    useCallback(async () => {
      const answers = await Promise.all(bookings.map((booking_id) => fetchMessage(booking_id, { car: true })));
      const failed = answers.find((answer) => !answer.ok);
      if (failed) return failed as { ok: false; message?: string };
      const all = answers.flatMap((answer, i) => (answer.ok ? { booking_id: bookings[i], message: answer.data } : []));
      return { ok: true as const, data: all.filter(({ message }) => message.kind && (isNew || isNow(message))) };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const isOver = !said && messages.data?.length === 0;
  useEffect(() => {
    if (isOver) close();
  }, [isOver, close]);

  const head = said && <Done>{said}</Done>;
  const ok = (
    <Buttons>
      <Button className={`${BUTTON} !px-7`} onClick={leave}>
        OK
      </Button>
    </Buttons>
  );
  if (!messages.data) {
    if (!said && !isNew) return null;
    return (
      <Window name={said ?? "Message"} width={520} onClose={leave}>
        {head}
        {messages.failed ? <NotLoaded message={messages.message} again={messages.load} /> : <Loading />}
      </Window>
    );
  }

  const ready = messages.data.flatMap(({ booking_id, message }) => (isReady(message) ? { booking_id, message } : []));
  const next = ready[turn];
  if (next) {
    return (
      <Window name={said ?? "Message"} width={620} onClose={isNew ? null : leave}>
        {head}
        <MessageBox
          key={next.booking_id}
          {...next}
          canWait
          onDone={(became) => (became === "waits" || turn === ready.length - 1 ? leave() : setTurn(turn + 1))}
        />
      </Window>
    );
  }

  const waiting = messages.data.flatMap(({ message }) => (isWaiting(message) ? message : []));
  if (waiting.length > 0) {
    const names = waiting.map(({ guest }) => guest).join(" and ");
    const { remind_at } = waiting[0];
    return (
      <Window name={said ?? "Message"} width={520} onClose={null}>
        {head}
        <Title>{waiting.length > 1 ? `The messages to ${names} wait for the driver` : `The message to ${names} waits for the driver`}</Title>
        <p className="mt-1.5 text-[15px] leading-[22px]">
          {remind_at > Date.now() ? `You get a reminder at ${time(remind_at, true)} if there is still no driver.` : "You get a reminder until there is a driver."}
        </p>
        {ok}
      </Window>
    );
  }
  if (isOver) return null;
  return (
    <Window name={said ?? "Message"} width={520} onClose={null}>
      {head}
      {ok}
    </Window>
  );
}
