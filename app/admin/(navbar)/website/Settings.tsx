"use client";
import { Add } from "@mui/icons-material";
import { Alert, Button, IconButton, Switch } from "@mui/joy";
import React, { useMemo, useState } from "react";
import { saveWebsiteSettings, switchWebsite, WebsiteSettings } from "@/app/actions/website";
import answerOf from "../manage-staff/answerOf";
import { Form, formOf, savedForm, Typed } from "./form";
import OtherDays from "./OtherDays";
import Price from "./Price";
import RoomPicker from "./RoomPicker";

type Props = { settings: WebsiteSettings; onChange: (settings: WebsiteSettings) => void; say: (message: string) => void };

export default function Settings({ settings, onChange, say }: Props) {
  const { open, roomTypes, allRooms, saved } = settings;
  const [form, setForm] = useState(() => formOf(settings));
  const [picking, setPicking] = useState(""); // the type whose rooms are being chosen
  const [busy, setBusy] = useState<"" | "switch" | "save">("");
  const [problem, setProblem] = useState("");

  const before = useMemo(() => JSON.stringify(savedForm(formOf(settings))), [settings]);
  const changed = JSON.stringify(savedForm(form)) !== before;
  const sells = Object.values(settings.types).some(({ rooms, prices }) => rooms.length > 0 && (prices.room || prices.breakfast));

  // Works at once and leaves alone what may be half typed.
  const flip = async (on: boolean) => {
    setBusy("switch");
    setProblem("");
    const answer = await answerOf(switchWebsite(on));
    setBusy("");
    if (!answer.ok) return setProblem(answer.message ?? "Not changed. Check the internet and try again.");
    onChange({ ...settings, open: answer.data.open });
    say(on ? "Website bookings are on" : "Website bookings are off");
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!changed || busy) return;
    setBusy("save");
    setProblem("");
    const answer = await answerOf(saveWebsiteSettings({ ...savedForm(form), saved }));
    setBusy("");
    if (!answer.ok) return setProblem(answer.message ?? "Not saved. Check the internet and try again.");
    setForm(formOf(answer.data));
    onChange(answer.data);
    say("Saved");
  };

  const setType = (id: string, change: Partial<Form["types"][string]>) => setForm({ ...form, types: { ...form.types, [id]: { ...form.types[id], ...change } } });
  const setPrice = (id: string, change: Partial<Typed>) => setType(id, { prices: { ...form.types[id].prices, ...change } });

  return (
    <form onSubmit={save} noValidate className="mt-5 max-w-[860px] space-y-5">
      <Box title="Take bookings now">
        <div className="flex items-center gap-3">
          <Switch checked={open} disabled={busy !== ""} onChange={({ target }) => flip(target.checked)} slotProps={{ input: { "aria-label": "Take bookings now" } }} />
          <span>
            {!open
              ? "The website asks guests to call. Switch on to take bookings again."
              : sells
              ? "Guests can book on the website. Switch off to stop new bookings at once."
              : "Guests can book as soon as there are rooms and prices below."}
          </span>
        </div>
      </Box>

      <Box title="Rooms and prices">
        <div aria-hidden className={`${COLUMNS} max-md:hidden text-sm font-semibold text-gray-600`}>
          <span>Type</span>
          <span>Rooms on the website</span>
          <span>Room only</span>
          <span>With breakfast</span>
        </div>
        {roomTypes.map(({ id, name }) => (
          <div key={id} role="group" aria-label={name} className={`${COLUMNS} max-md:border-t max-md:border-gray-200 max-md:pt-4`}>
            <span className="font-semibold max-md:col-span-2">{name}</span>
            <div className="flex flex-wrap gap-2 max-md:col-span-2">
              {form.types[id].rooms.map((room) => (
                <Button key={room} variant="soft" size="sm" className="max-md:min-h-[44px]" aria-label={`${name} room ${room}, change`} onClick={() => setPicking(id)}>
                  {room}
                </Button>
              ))}
              <IconButton variant="outlined" size="sm" className="max-md:min-h-[44px] max-md:min-w-[44px]" aria-label={`Choose ${name} rooms`} onClick={() => setPicking(id)}>
                <Add />
              </IconButton>
            </div>
            <Price of={name} plan="room" value={form.types[id].prices.room} empty="Not sold" onChange={(room) => setPrice(id, { room })} />
            <Price of={name} plan="breakfast" value={form.types[id].prices.breakfast} empty="Not sold" onChange={(breakfast) => setPrice(id, { breakfast })} />
          </div>
        ))}
        <p className="text-sm text-gray-600">Per night, without GST. You can still give these rooms to anyone while they are free.</p>
      </Box>

      <Box title="Other prices on some days">
        <OtherDays form={form} roomTypes={roomTypes} onChange={(change) => setForm({ ...form, ...change })} />
      </Box>

      {problem && (
        <Alert color="danger" role="alert">
          {problem}
        </Alert>
      )}
      <div className="flex justify-end items-center gap-4">
        {changed && busy === "" && <span className="text-sm text-gray-600">Not saved yet.</span>}
        <Button type="submit" size="lg" loading={busy === "save"} disabled={!changed || busy !== ""}>
          Save
        </Button>
      </div>

      {picking && (
        <RoomPicker
          name={roomTypes.find(({ id }) => id === picking)!.name}
          allRooms={allRooms}
          picked={form.types[picking].rooms}
          usedBy={(room) => roomTypes.find(({ id }) => id !== picking && form.types[id].rooms.includes(room))?.name}
          onChange={(rooms) => setType(picking, { rooms })}
          onClose={() => setPicking("")}
        />
      )}
    </form>
  );
}

const COLUMNS = "grid items-center gap-x-5 gap-y-3 max-md:gap-x-3 grid-cols-2 md:grid-cols-[100px_1fr_134px_134px]";

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="bg-white border border-gray-200 rounded-2xl p-5 max-md:p-4 space-y-4">
    <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
    {children}
  </section>
);
