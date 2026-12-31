"use client";
import { Add } from "@mui/icons-material";
import { Alert, Button, IconButton, Switch } from "@mui/joy";
import React, { Fragment, useMemo, useState } from "react";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { Plan, saveWebsiteSettings, Switches, switchWebsite, WebsiteSettings } from "@/app/lib/website";
import { Form, formOf, savedForm } from "./form";
import OtherDays from "./OtherDays";
import Price from "./Price";
import RoomPicker from "./RoomPicker";

type Props = { settings: WebsiteSettings; onChange: (settings: WebsiteSettings) => void; say: (message: string) => void };

export default function Settings({ settings, onChange, say }: Props) {
  const { open, code, offers, roomTypes, allRooms, saved } = settings;
  const [form, setForm] = useState(() => formOf(settings));
  const [picking, setPicking] = useState(""); // the type whose rooms are being chosen
  const [busy, setBusy] = useState<"" | "switch" | "save">("");
  const [problem, setProblem] = useState("");

  const before = useMemo(() => JSON.stringify(savedForm(formOf(settings))), [settings]);
  const changed = JSON.stringify(savedForm(form)) !== before;
  const sells = Object.values(settings.types).some(({ rooms, prices }) => rooms.length > 0 && prices.room.length + prices.breakfast.length > 0);

  // These work at once and leave alone what may be half typed.
  const flip = async (switches: Switches, done: string) => {
    if (sayViewOnly()) return;
    setBusy("switch");
    setProblem("");
    const answer = await switchWebsite(switches);
    setBusy("");
    if (!answer.ok) return setProblem(answer.message ?? "Not changed. Check the internet and try again.");
    onChange({ ...settings, open: answer.data.open, code: answer.data.code, offers: answer.data.offers });
    say(done);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!changed || busy || sayViewOnly()) return;
    setBusy("save");
    setProblem("");
    const answer = await saveWebsiteSettings({ ...savedForm(form), saved });
    setBusy("");
    if (!answer.ok) return setProblem(answer.message ?? "Not saved. Check the internet and try again.");
    setForm(formOf(answer.data));
    onChange(answer.data);
    say("Saved");
  };

  const setType = (id: string, change: Partial<Form["types"][string]>) => setForm({ ...form, types: { ...form.types, [id]: { ...form.types[id], ...change } } });
  const setPrice = (id: string, plan: Plan, row: number, price: string) => {
    const { prices } = form.types[id];
    setType(id, { prices: { ...prices, [plan]: prices[plan].map((one, index) => (index === row ? price : one)) } });
  };

  return (
    <form onSubmit={save} noValidate className="mt-5 max-w-[860px] space-y-5">
      <Box title="Take bookings now">
        <Flip label="Take bookings now" on={open} busy={busy !== ""} onFlip={(on) => flip({ open: on }, on ? "Website bookings are on" : "Website bookings are off")}>
          {!open
            ? "The website asks guests to call. Switch on to take bookings again."
            : sells
            ? "Guests can book on the website. Switch off to stop new bookings at once."
            : "Guests can book as soon as there are rooms and prices below."}
        </Flip>
      </Box>

      <Box title="Check the email with a code">
        <Flip label="Check the email with a code" on={!!code} busy={busy !== ""} onFlip={(on) => flip({ code: on ? "email" : null }, on ? "Guests need a code now" : "Guests book without a code now")}>
          {code ? "Guests type in a code from their email before they can book." : "Guests can book with any email address."}
        </Flip>
      </Box>

      {offers && (
        <Box title="“Send me offers” is ticked from the start">
          <Flip label="“Send me offers” is ticked from the start" on={offers === "ticked"} busy={busy !== ""} onFlip={(on) => flip({ offers: on ? "ticked" : "unticked" }, on ? "The box is ticked from the start now" : "Guests tick the box themselves now")}>
            {offers === "ticked" ? "Guests who don’t want offers take the tick away. From May 2027 the law wants guests to tick it themselves." : "Only guests who tick the box themselves get offers."}
          </Flip>
        </Box>
      )}

      <Box title="Rooms and prices">
        {roomTypes.map(({ id, name, takes }) => (
          <div key={id} role="group" aria-label={name} className="grid md:grid-cols-[1fr_360px] gap-x-8 gap-y-4 border-t border-gray-200 pt-4">
            <div>
              <h3 className="font-semibold">{name}</h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {form.types[id].rooms.map((room) => (
                  <Button key={room} variant="soft" size="sm" className="max-md:min-h-[44px]" aria-label={`${name} room ${room}, change`} onClick={() => setPicking(id)}>
                    {room}
                  </Button>
                ))}
                <IconButton variant="outlined" size="sm" className="max-md:min-h-[44px] max-md:min-w-[44px]" aria-label={`Choose ${name} rooms`} onClick={() => setPicking(id)}>
                  <Add />
                </IconButton>
              </div>
            </div>
            <div className="grid grid-cols-[62px_1fr_1fr] items-center gap-x-3 max-[359px]:gap-x-2 gap-y-2">
              {["", ...PLANS.map((plan) => PLAN[plan])].map((title) => (
                <span key={title} aria-hidden className="self-end text-sm font-semibold text-gray-600">
                  {title}
                </span>
              ))}
              {Array.from({ length: takes }, (_, row) => {
                const guests = row === 0 ? "1 guest" : `${row + 1} guests`;
                return (
                  <Fragment key={row}>
                    <span aria-hidden className="text-sm">
                      {guests}
                    </span>
                    {PLANS.map((plan) => (
                      <Price
                        key={plan}
                        label={`${name}, ${guests}, ${PLAN[plan].toLowerCase()}`}
                        value={form.types[id].prices[plan][row]}
                        empty="Not sold"
                        onChange={(price) => setPrice(id, plan, row, price)}
                      />
                    ))}
                  </Fragment>
                );
              })}
            </div>
          </div>
        ))}
        <p className="text-sm text-gray-600">Per night, without GST. You can still give these rooms to anyone while they are free.</p>
      </Box>

      <Box title="Other prices on some days">
        <OtherDays other={form.other} closed={form.closed} roomTypes={roomTypes} onChange={(change) => setForm({ ...form, ...change })} />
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

const PLANS = ["room", "breakfast"] as const;
const PLAN: Record<Plan, string> = { room: "Room only", breakfast: "With breakfast" };

type FlipProps = { label: string; on: boolean; busy: boolean; onFlip: (on: boolean) => void; children: React.ReactNode };
const Flip = ({ label, on, busy, onFlip, children }: FlipProps) => (
  <div className="flex items-center gap-3">
    <Switch checked={on} disabled={busy} onChange={({ target }) => onFlip(target.checked)} slotProps={{ input: { "aria-label": label } }} />
    <span>{children}</span>
  </div>
);

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="bg-white border border-gray-200 rounded-2xl p-5 max-md:p-4 space-y-4">
    <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
    {children}
  </section>
);
