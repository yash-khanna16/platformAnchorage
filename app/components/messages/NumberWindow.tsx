"use client";
import { Button, FormControl, FormLabel, Input } from "@mui/joy";
import React, { useState } from "react";
import { saveDriverPhone, saveNumber } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { useOwnWindow } from "./MessagesProvider";
import Window, { BUTTON, Buttons, NO_INTERNET, Problem, Title } from "./Window";

type Props = { title: string; hint?: string; number?: string } & ({ booking_id: string } | { driver: string });

// The phone number of a guest or of a driver.
export function NumberWindow({ title, hint, number = "", ...whose }: Props) {
  const { close } = useOwnWindow();
  const [typed, setTyped] = useState(number);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sayViewOnly()) return;
    const phone = typed.trim();
    if (!phone && "booking_id" in whose) return setProblem("Please type the number.");
    setBusy(true);
    const answer = "driver" in whose ? await saveDriverPhone(whose.driver, phone) : await saveNumber(whose.booking_id, phone);
    if (answer.ok) return close();
    setBusy(false);
    setProblem(answer.message ?? NO_INTERNET);
  };

  return (
    <Window name={title} width={440}>
      <form onSubmit={save}>
        <Title>{title}</Title>
        <FormControl className="mt-3.5">
          <FormLabel>Phone Number</FormLabel>
          <Input
            autoFocus
            type="tel"
            size="lg"
            sx={{ fontSize: 16 }}
            value={typed}
            error={!!problem}
            onChange={(event) => {
              setTyped(event.target.value);
              setProblem("");
            }}
          />
        </FormControl>
        {hint && <p className="mt-2 text-sm text-gray-600">{hint}</p>}
        <Problem>{problem}</Problem>
        <Buttons>
          <Button type="submit" className={`${BUTTON} !px-[26px]`} loading={busy}>
            Save
          </Button>
          <Button variant="plain" color="neutral" className={BUTTON} disabled={busy} onClick={close}>
            Cancel
          </Button>
        </Buttons>
      </form>
    </Window>
  );
}
