"use client";
import SnowText from "@/app/snow/SnowText";
import { fetchOrderingSettings, OrderingHours, OrderingSettings, saveOrderingSettings } from "@/app/actions/api";
import { getAuthAdmin } from "@/app/actions/cookie";
import { Alert, Button, Input, Option, Select, Snackbar, Switch } from "@mui/joy";
import { snowSwitched } from "@/app/snow/StaffSnow";
import React, { useCallback, useEffect, useState } from "react";

const DAYS = [
  { value: "every day", name: "Every day" },
  { value: "weekdays", name: "Monday to Friday" },
  { value: "weekends", name: "Saturday and Sunday" },
  { value: "off", name: "Off" },
];

type Buffet = OrderingSettings["buffets"][number];

const offline = () => ({ ok: false as const, message: "Not saved. Please check the internet and try again." });

export default function Ordering() {
  const [token, setToken] = useState("");
  const [saved, setSaved] = useState<OrderingSettings | null>(null);
  const [form, setForm] = useState<OrderingSettings | null>(null);
  const [busy, setBusy] = useState<"" | "switch" | "hours">("");
  const [problem, setProblem] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    getAuthAdmin().then((auth) => auth && setToken(auth.value));
  }, []);

  const load = useCallback(async () => {
    setProblem("");
    const answer = await fetchOrderingSettings(token).catch(offline);
    if (!answer.ok) return setProblem("The settings could not be loaded.");
    setSaved(answer.data);
    setForm(answer.data);
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  // The switches are saved at once, without the times that may be half typed.
  const saveSwitch = async (change: Pick<OrderingSettings, "open"> | Pick<OrderingSettings, "during_buffets"> | Pick<OrderingSettings, "snow">, done: string) => {
    setBusy("switch");
    setProblem("");
    const answer = await saveOrderingSettings(token, change).catch(offline);
    setBusy("");
    if (!answer.ok) return setProblem(answer.message);
    setSaved((now) => now && { ...now, ...change });
    setForm((now) => now && { ...now, ...change });
    setMessage(done);
    if ("snow" in change) snowSwitched();
  };

  const saveHours = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setBusy("hours");
    setProblem("");
    const answer = await saveOrderingSettings(token, { kitchen: form.kitchen, buffets: form.buffets }).catch(offline);
    setBusy("");
    if (!answer.ok) return setProblem(answer.message);
    setSaved(answer.data);
    setForm(answer.data);
    setMessage("Times saved");
  };

  const setBuffet = (at: number, change: Partial<Buffet>) =>
    form && setForm({ ...form, buffets: form.buffets.map((buffet, index) => (index === at ? { ...buffet, ...change } : buffet)) });

  const changed = JSON.stringify(form) !== JSON.stringify(saved);

  return (
    <div className="m-10 max-xl:mx-5 max-w-3xl">
      <h1 className="font-semibold text-slate-800 text-3xl"><SnowText>Ordering</SnowText></h1>
      {!form && !problem && <div className="my-5 text-gray-600">Loading...</div>}
      {form && (
        <form onSubmit={saveHours} className="my-5 space-y-5">
          <Box title="Take orders now">
            <div className="flex items-center gap-3">
              <Switch
                checked={form.open}
                disabled={busy !== ""}
                onChange={({ target }) =>
                  saveSwitch({ open: target.checked }, target.checked ? "Guests can order food again" : "Food orders are stopped")
                }
                slotProps={{ input: { "aria-label": "Take orders now" } }}
              />
              <span>
                {form.open ? "Guests can order food. Switch off to stop food orders at once." : "Food orders are stopped. Switch on to take orders again."}
              </span>
            </div>
            <Hint>Essentials can always be ordered.</Hint>
          </Box>
          <Box title="Full kitchen">
            <Row name="Open" what="Kitchen" hours={form.kitchen} onChange={(change) => setForm({ ...form, kitchen: { ...form.kitchen, ...change } })} />
            <Hint>At other times guests can order only the dishes marked “Day and night” in Manage Items.</Hint>
          </Box>
          <Box title="Buffets">
            {form.buffets.map((buffet, index) => (
              <Row key={index} name={buffet.name} what={buffet.name} hours={buffet} onChange={(change) => setBuffet(index, change)}>
                <Select
                  value={buffet.days}
                  onChange={(_, days) => days && setBuffet(index, { days })}
                  slotProps={{ button: { "aria-label": `${buffet.name}, days` } }}
                  sx={{ width: 220 }}
                >
                  {DAYS.map((days) => (
                    <Option key={days.value} value={days.value}>
                      {days.name}
                    </Option>
                  ))}
                </Select>
              </Row>
            ))}
            <div className="flex items-center gap-3 border-t border-gray-200 pt-4">
              <Switch
                checked={form.during_buffets}
                disabled={busy !== ""}
                onChange={({ target }) =>
                  saveSwitch(
                    { during_buffets: target.checked },
                    target.checked ? "Guests can order during buffets" : "No food orders during buffets"
                  )
                }
                slotProps={{ input: { "aria-label": "Take orders during buffets" } }}
              />
              <span>
                <span className="block font-medium">Take orders during buffets</span>
                <span className="block text-sm text-gray-600">
                  {form.during_buffets ? "Guests can also order food while a buffet is on." : "No other food is sold while a buffet is on."}
                </span>
              </span>
            </div>
          </Box>
          {form.snow !== undefined && (
            <Box title="Falling snow">
              <div className="flex items-center gap-3">
                <Switch
                  checked={form.snow}
                  disabled={busy !== ""}
                  onChange={({ target }) => saveSwitch({ snow: target.checked }, target.checked ? "It's snowing" : "The snow is off")}
                  slotProps={{ input: { "aria-label": "Falling snow" } }}
                />
                <span>{form.snow ? "It snows in the guest app and here. Switch off when winter is over." : "No snow in the guest app and here."}</span>
              </div>
            </Box>
          )}
          <div className="flex justify-end items-center gap-4">
            {changed && busy === "" && <span className="text-sm text-gray-600">The new times are not saved yet.</span>}
            <Button type="submit" size="lg" loading={busy === "hours"} disabled={!changed || busy !== ""}>
              Save
            </Button>
          </div>
        </form>
      )}
      {problem && (
        <Alert color="danger" role="alert" className="my-5" endDecorator={!form && <Button size="sm" color="danger" onClick={load}>Try again</Button>}>
          {problem}
        </Alert>
      )}
      <Snackbar open={message !== ""} autoHideDuration={4000} color="success" onClose={() => setMessage("")}>
        {message}
      </Snackbar>
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
      <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      {children}
    </section>
  );
}

const Hint = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-gray-600">{children}</p>;

type RowProps = { name: string; what: string; hours: OrderingHours; onChange: (change: Partial<OrderingHours>) => void; children?: React.ReactNode };

function Row({ name, what, hours, onChange, children }: RowProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 max-sm:gap-2">
      <span className="w-24 max-sm:w-full font-medium">{name}</span>
      <Input
        type="time"
        value={hours.from}
        onChange={(event) => onChange({ from: event.target.value })}
        slotProps={{ input: { "aria-label": `${what}, from` } }}
        sx={{ width: 136, "--Input-paddingInline": "8px" }}
      />
      <span className="text-gray-600">to</span>
      <Input
        type="time"
        value={hours.to}
        onChange={(event) => onChange({ to: event.target.value })}
        slotProps={{ input: { "aria-label": `${what}, to` } }}
        sx={{ width: 136, "--Input-paddingInline": "8px" }}
      />
      {children}
    </div>
  );
}
