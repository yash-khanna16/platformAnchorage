"use client";
import SnowText from "@/app/snow/SnowText";
import { OrderingHours } from "@/app/actions/api";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { Alert, Button, Input, Link, Option, Select, Snackbar, Switch } from "@mui/joy";
import { weatherSwitched } from "@/app/weather/StaffWeather";
import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { clock, Fields, keeper, KITCHEN, View } from "./keepSettings";
import WeatherPick from "./WeatherPick";

const DAYS = [
  { value: "every day", name: "Every day" },
  { value: "weekdays", name: "Monday to Friday" },
  { value: "weekends", name: "Saturday and Sunday" },
  { value: "off", name: "Off" },
];

const empty: View = { settings: null, isMissing: false, notes: {}, undos: {} };

export default function Ordering() {
  const view = useSyncExternalStore(keeper.listen, keeper.read, () => empty);
  const { settings: form } = view;
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [message, setMessage] = useState("");

  // Somebody else may have changed something while this page was in the background.
  useEffect(() => {
    const look = () => document.visibilityState === "visible" && keeper.load();
    look();
    document.addEventListener("visibilitychange", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      keeper.leave();
    };
  }, []);

  const saveSwitch = async (change: Parameters<typeof keeper.flip>[0], done: string) => {
    if (sayViewOnly()) return;
    setIsBusy(true);
    setProblem("");
    try {
      setMessage((await keeper.flip(change)) ? done : "Somebody else just changed this.");
      if ("snow" in change || "weather" in change) weatherSwitched();
    } catch (error) {
      setProblem(`Not saved. ${(error as Error).message}`);
    }
    setIsBusy(false);
  };

  return (
    <div className="m-10 max-xl:mx-5 max-w-3xl">
      <h1 className="font-semibold text-slate-800 text-3xl"><SnowText>Ordering</SnowText></h1>
      {!form && !view.isMissing && <div className="my-5 text-gray-600">Loading...</div>}
      {form && (
        <div className="my-5 space-y-5">
          <Box
            title="Take food orders now"
            side={
              <Switch
                checked={form.open}
                disabled={isBusy}
                onChange={({ target }) =>
                  saveSwitch({ open: target.checked }, target.checked ? "Guests can order food again" : "Food orders are stopped")
                }
                slotProps={{ input: { "aria-label": "Take food orders now" } }}
              />
            }
          >
            {!form.open && <Hint>Food orders are stopped.</Hint>}
          </Box>
          <Box title="Full kitchen">
            <Row name="Open" what="Kitchen" part={KITCHEN} view={view} hours={form.kitchen} />
            <Hint>At other times: only dishes marked “Day and night”.</Hint>
          </Box>
          <Box title="Buffets">
            {form.buffets.map((buffet) => (
              <Row key={buffet.name} name={buffet.name} what={buffet.name} part={buffet.name} view={view} hours={buffet}>
                <Select
                  value={buffet.days}
                  onChange={(_, days) => {
                    if (!days) return;
                    keeper.type(buffet.name, { days });
                    keeper.save(buffet.name);
                  }}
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
            <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-4">
              <span className="font-medium">Take orders during buffets</span>
              <Switch
                checked={form.during_buffets}
                disabled={isBusy}
                onChange={({ target }) =>
                  saveSwitch(
                    { during_buffets: target.checked },
                    target.checked ? "Guests can order during buffets" : "No food orders during buffets"
                  )
                }
                slotProps={{ input: { "aria-label": "Take orders during buffets" } }}
              />
            </div>
          </Box>
          {form.snow !== undefined && (
            <Box
              title={form.weather ? "Weather" : "Falling snow"}
              side={
                <Switch
                  checked={form.snow}
                  disabled={isBusy}
                  onChange={({ target }) => saveSwitch({ snow: target.checked }, target.checked ? "The weather is on" : "The weather is off")}
                  slotProps={{ input: { "aria-label": "Weather" } }}
                />
              }
            >
              {form.snow && form.weather && (
                <WeatherPick
                  value={form.weather}
                  isBusy={isBusy}
                  onPick={(weather, name) => saveSwitch({ weather }, weather === "month" ? "The weather follows the month" : `${name} is on`)}
                />
              )}
            </Box>
          )}
        </div>
      )}
      {view.isMissing && (
        <Alert color="danger" role="alert" className="my-5" endDecorator={<Button size="sm" color="danger" onClick={() => keeper.load()}>Try again</Button>}>
          The settings could not be loaded.
        </Alert>
      )}
      {problem && (
        <Alert color="danger" role="alert" className="my-5">
          {problem}
        </Alert>
      )}
      <Snackbar open={message !== ""} autoHideDuration={4000} color="success" onClose={() => setMessage("")}>
        {message}
      </Snackbar>
    </div>
  );
}

function Box({ title, side, children }: { title: string; side?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        {side}
      </div>
      {children}
    </section>
  );
}

const Hint = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-gray-600">{children}</p>;

type RowProps = { name: string; what: string; part: string; view: View; hours: OrderingHours; children?: React.ReactNode };

function Row({ name, what, part, view, hours, children }: RowProps) {
  const row = useRef<HTMLDivElement>(null);
  const type = (change: Fields) => keeper.type(part, change);
  const time = (field: "from" | "to") => (
    <Input
      type="time"
      value={hours[field]}
      onChange={(event) => type({ [field]: event.target.value })}
      onKeyDown={(event) => event.key === "Enter" && keeper.save(part)}
      slotProps={{ input: { "aria-label": `${what}, ${field}` } }}
      sx={{ width: 136, "--Input-paddingInline": "8px" }}
    />
  );

  // Going from one time to the other is still the same change. The short wait lets a click that
  // ends the typing land before the line below can move anything.
  const left = () =>
    setTimeout(() => {
      if (!row.current?.contains(document.activeElement)) keeper.save(part);
    }, 200);

  return (
    <div ref={row} onBlur={left}>
      <div className="flex flex-wrap items-center gap-3 max-sm:gap-2">
        <span className="w-24 max-sm:w-full font-medium">{name}</span>
        {time("from")}
        <span className="text-gray-600">to</span>
        {time("to")}
        {children}
      </div>
      <State what={what} part={part} view={view} hours={hours} />
    </div>
  );
}

// One line under each row, always there, so that nothing jumps.
function State({ what, part, view, hours }: Omit<RowProps, "name" | "children">) {
  const { kind, text } = view.notes[part] ?? {};
  const press = (label: string, work: (part: string) => void) => (
    <Link component="button" type="button" fontSize="inherit" lineHeight="inherit" onClick={() => work(part)} aria-label={`${label}, ${what}`}>
      {label}
    </Link>
  );
  const isWrong = kind === "problem" || kind === "failed" || kind === "told";
  const isOvernight = part === KITCHEN && hours.to !== "" && hours.to < hours.from;
  const hasUndo = !!view.undos[part]?.length;
  return (
    <div role="status" className={`flex flex-wrap gap-x-3 min-h-6 pt-1 text-sm sm:pl-[108px] ${isWrong ? "text-red-700" : "text-gray-600"}`}>
      {isOvernight && <span>Until {clock(hours.to)} the next day.</span>}
      {kind === "saving" && <span>Saving...</span>}
      {kind === "slow" && <span>Not saved yet, the internet is slow. Trying again...</span>}
      {kind === "saved" && <span>Saved</span>}
      {kind === "back" && <span>Changed back</span>}
      {isWrong && <span>{text}</span>}
      {kind === "failed" && press("Try again", keeper.save)}
      {(kind === "problem" || kind === "failed") && press("Cancel", keeper.drop)}
      {(kind === "saved" || kind === "back" || kind === "told") && hasUndo && press("Undo", keeper.undo)}
    </div>
  );
}
