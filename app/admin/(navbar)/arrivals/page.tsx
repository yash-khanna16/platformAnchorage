"use client";
import { Close, Warning } from "@mui/icons-material";
import { IconButton, Input, Snackbar, Switch } from "@mui/joy";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useMemo, useState } from "react";
import TroubleNote from "@/app/components/messages/TroubleNote";
import { useMessagesChanged } from "@/app/components/messages/useMessagesChanged";
import { NO_INTERNET } from "@/app/components/messages/Window";
import { useAnswer, Waiting } from "@/app/components/useAnswer";
import { changeSetting, date, dayOf, fetchArrivals } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import SnowText from "@/app/snow/SnowText";
import { Coming, Here } from "./Guests";
import { PageContext } from "./parts";

const FRAME = "mx-[34px] mb-28 mt-10 max-md:mx-3.5 max-md:mt-[22px]";
const Heading = () => (
  <h1 className="text-3xl font-semibold text-slate-800">
    <SnowText>Arrivals</SnowText>
  </h1>
);

// Who comes on a day, how far each of them is, and what the front desk has to do for it.
function Arrivals() {
  const asked = useSearchParams().get("day");
  const today = dayOf(Date.now());
  const day = asked && /^\d{4}-\d\d-\d\d$/.test(asked) ? asked : today;
  // Stays in the address, so that the way back from Add Movement leads to the same day.
  const setDay = (day: string) => window.history.replaceState(null, "", day === today ? "/admin/arrivals" : `?day=${day}`);
  // Who types 2027 gives the years 2, 20 and 202 first. The field keeps what is typed, the page follows real days only.
  const [typed, setTyped] = useState<string | null>(null);
  const type = (value: string) => {
    setTyped(value);
    if (value >= "2000") setDay(value);
  };

  const list = useAnswer(
    useCallback(async () => {
      const answer = await fetchArrivals(day);
      return answer.ok ? { ok: true as const, data: { ...answer.data, day } } : answer;
    }, [day])
  );
  useMessagesChanged(list.load);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const shown = list.data?.day === day ? list.data : null;
  const { connected = false, by_itself = false } = shown ?? {};
  const page = useMemo(() => ({ day, connected, by_itself, say: setProblem }), [day, connected, by_itself]);

  const flip = async () => {
    if (sayViewOnly()) return;
    setBusy(true);
    const answer = await changeSetting("by_itself", !by_itself);
    if (answer.ok) await list.load();
    else setProblem(answer.message ?? NO_INTERNET);
    setBusy(false);
  };

  return (
    <div className={FRAME}>
      <div className="flex items-center justify-between gap-3">
        <Heading />
        <Input type="date" size="lg" className="w-[170px] max-md:w-[158px]" value={typed ?? day} slotProps={{ input: { "aria-label": "Day" } }} onChange={(event) => type(event.target.value)} onBlur={() => setTyped(null)} />
      </div>
      <PageContext.Provider value={page}>
        {shown ? (
          <>
            {connected && (
              <Switch
                component="label"
                data-needs="menu"
                checked={by_itself}
                disabled={busy}
                onChange={flip}
                size="lg"
                className="!mt-4 min-h-[44px] !justify-start"
                slotProps={{ input: { "aria-label": "Messages go out by themselves" } }}
                endDecorator={<span className="text-[15px] leading-[22px]">{by_itself ? "Messages go out by themselves" : "Everything waits for your tap on Send"}</span>}
              />
            )}
            <TroubleNote trouble={shown.trouble} />
            {shown.guests.length > 0 ? (
              <Coming guests={shown.guests} />
            ) : (
              <div className="mt-5 rounded-lg border px-6 py-12 text-center text-gray-600">Nobody arrives {day === today ? "today" : `on ${date(`${day}T12:00+05:30`)}`}.</div>
            )}
            {shown.later.length > 0 && (
              <>
                <h2 className="mt-9 text-xl font-semibold leading-7 text-slate-800">Arriving later</h2>
                <Coming guests={shown.later} />
              </>
            )}
            {shown.here.length > 0 && (
              <>
                <h2 className="mt-9 text-xl font-semibold leading-7 text-slate-800">Guests who are here</h2>
                <Here guests={shown.here} />
              </>
            )}
          </>
        ) : (
          <Waiting failed={list.failed} text="The arrivals can't load. Check the internet and try again." again={list.load} />
        )}
      </PageContext.Provider>
      <Snackbar
        open={problem !== ""}
        color="danger"
        autoHideDuration={8000}
        onClose={(_, reason) => reason !== "clickaway" && setProblem("")}
        startDecorator={<Warning />}
        endDecorator={
          <IconButton size="sm" color="danger" variant="plain" aria-label="Close" onClick={() => setProblem("")}>
            <Close />
          </IconButton>
        }
      >
        {problem}
      </Snackbar>
    </div>
  );
}

// Only the browser knows the address with its day. Until then there is the title.
export default function Page() {
  return (
    <Suspense fallback={<div className={FRAME}><Heading /></div>}>
      <Arrivals />
    </Suspense>
  );
}
