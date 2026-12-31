"use client";
import { Button, FormControl, FormLabel, Option, Select } from "@mui/joy";
import React, { useCallback, useState } from "react";
import { chooseDriver, Choices, clock, date, dayOf, fetchChoices } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { useAnswer } from "../useAnswer";
import AfterTrip from "./AfterTrip";
import DriverNumber from "./DriverNumber";
import { useOwnWindow } from "./MessagesProvider";
import { NotLoaded } from "./MessageWindow";
import Window, { BUTTON, Buttons, Loading, NO_INTERNET, Problem, Title } from "./Window";

// "Airport T1, today at 4:15 pm"
const whereAndWhen = ({ place, at }: Choices) => `${place}, ${dayOf(at) === dayOf(Date.now()) ? "today" : date(at)} at ${clock(at)}`;

// Chooses who drives, right where somebody sees that nobody does yet.
export default function DriverWindow({ trip }: { trip: string }) {
  const { close, turnInto } = useOwnWindow();
  const choices = useAnswer(useCallback(() => fetchChoices(trip), [trip]));
  const [driver, setDriver] = useState<string | null>(null);
  const [car, setCar] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const all = choices.data;
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sayViewOnly() || !all) return;
    if (!driver) return setProblem("Please choose the driver.");
    setBusy(true);
    setProblem("");
    const missing = all.drivers.some(({ name, number }) => name === driver && !number);
    const answer = await chooseDriver(trip, { driver, car: car ?? all.car, phone: missing && phone.trim() ? phone.trim() : null });
    if (answer.ok && answer.data.ok) {
      const bookings = all.guests.map(({ booking_id }) => booking_id);
      return bookings.length > 0 ? turnInto(<AfterTrip bookings={bookings} isNew />) : close();
    }
    if (answer.ok) choices.load(); // somebody else was faster
    setBusy(false);
    setProblem(answer.ok ? `${"busy" in answer.data && answer.data.busy === "car" ? "This car" : driver} is on another trip at that time.` : answer.message ?? NO_INTERNET);
  };

  if (!all) {
    return (
      <Window name="Choose driver" width={480}>
        {choices.failed ? <NotLoaded message={choices.message} again={choices.load} /> : <Loading />}
      </Window>
    );
  }
  const chosen = all.drivers.find(({ name }) => name === driver);
  return (
    <Window name="Choose driver" width={480}>
      <form onSubmit={save}>
        <Title line={whereAndWhen(all)}>Driver{all.guests.length > 0 && ` for ${all.guests.map(({ name }) => name).join(" and ")}`}</Title>
        <div className="space-y-4">
          <div>
            <FormControl>
              <FormLabel>Driver Name</FormLabel>
              <Select
                size="lg"
                placeholder="Select Driver"
                value={driver}
                onChange={(_, name) => {
                  setDriver(name);
                  setPhone("");
                  setProblem("");
                }}
              >
                {all.drivers.map(({ name }) => (
                  <Option key={name} value={name}>
                    {name}
                  </Option>
                ))}
              </Select>
            </FormControl>
            {chosen && !chosen.number && <DriverNumber driver={chosen.name} value={phone} onChange={setPhone} />}
          </div>
          <FormControl>
            <FormLabel>Car Number</FormLabel>
            <Select size="lg" placeholder="Select Car" value={car ?? all.car} onChange={(_, number) => setCar(number)}>
              {all.cars.map(({ name, number }) => (
                <Option key={number} value={number} label={number}>
                  {number}
                  <span className="text-gray-600">{name}</span>
                </Option>
              ))}
            </Select>
          </FormControl>
        </div>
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
