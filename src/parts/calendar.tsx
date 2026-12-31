import { useState } from "preact/hooks";
import { closeLayer, go } from "../router.ts";
import { isWhole, lastCheckOut, roomsLink } from "../search.ts";
import { addDays, many, nextMonth, nightsBetween, sayDay, sayMonth, sayRange, weekday } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { Icon } from "./icon.tsx";
import { Layer } from "./layer.tsx";

const { calendar } = texts;

// `then`: see pickDates in site.ts.
export function Calendar({ which, then }: { which: "in" | "out"; then?: string }) {
  const { start, draft, setDraft } = useSite();
  const [picking, setPicking] = useState<"in" | "out" | "done">(which);
  const { from, to } = draft;
  const { full, first, last } = start;
  // A check-in that is already chosen is on the screen, however far ahead it is.
  const [shown, setShown] = useState(() => Math.max(2, from ? months(first, from) + 2 : 0));
  const all = months(first, last) + 1;
  const end = picking === "out" && from ? lastCheckOut(from, start) : null;

  const tap = (day: string) => {
    if (picking !== "out" || !from || day <= from) {
      setDraft({ ...draft, from: day, to: null });
      setPicking("out");
      setShown(Math.max(shown, months(first, day) + 2)); // the stay may end in the next month
    } else {
      setDraft({ ...draft, to: day });
      setPicking("done");
    }
  };
  const isFree = (day: string) => (end && from && day > from ? day <= end : day >= first && day <= last && !full.includes(day));

  const cell = (day: string) => {
    const free = isFree(day);
    const looks = [
      !free && "off",
      !free && full.includes(day) && day >= first && "full",
      from && to && day > from && day < to && "mid",
      day === from && (to ? "a run" : "a"),
      day === to && "z",
    ];
    const name = `${sayDay(day)}${!free && full.includes(day) ? `, ${calendar.full}` : ""}`;
    const chosen = day === from || day === to;
    return (
      <button key={day} class={`day ${looks.filter(Boolean).join(" ")}`} type="button" disabled={!free} aria-label={name} aria-pressed={chosen} onClick={() => tap(day)}>
        {Number(day.slice(8))}
      </button>
    );
  };

  const month = (nr: number) => {
    const begins = nextMonth(first, nr);
    // The weeks of this month that are over would only be in the way.
    const from = nr === 0 && addDays(first, -weekday(first)) > begins ? addDays(first, -weekday(first)) : begins;
    const days = Array.from({ length: nightsBetween(from, nextMonth(begins)) }, (_, index) => addDays(from, index));
    return (
      <div class="month" key={begins}>
        <h3>{sayMonth(begins)}</h3>
        <div class="days">
          {texts.calendar.week.map((name) => (
            <i key={name} aria-hidden="true">
              {name}
            </i>
          ))}
          {Array.from({ length: weekday(from) }, (_, index) => (
            <span key={index} />
          ))}
          {days.map(cell)}
        </div>
      </div>
    );
  };

  const night = first < start.today; // it is after midnight, and the evening before can still be booked
  const done = () => (then === undefined ? closeLayer() : go(`${roomsLink(draft)}${then}`, { replace: true }));
  return (
    <Layer label={calendar.title} kind="box tall">
      <div class="head">
        <h2>{picking === "done" ? calendar.both : picking === "out" && from ? calendar.checkOut : calendar.checkIn}</h2>
        <button class="icon" type="button" aria-label={calendar.close} onClick={closeLayer}>
          <Icon name="close" />
        </button>
      </div>
      <div class="body">
        <p class="hint">
          <Icon name="moon" size={20} />
          <span>{night ? calendar.night(sayDay(first)) : calendar.late}</span>
        </p>
        <div class="months">{Array.from({ length: Math.min(shown, all) }, (_, nr) => month(nr))}</div>
        {shown < all && (
          <button class="link" type="button" onClick={() => setShown(shown + 2)}>
            {calendar.later}
          </button>
        )}
      </div>
      <div class="end">
        <span aria-live="polite">
          <b>{from ? (to ? sayRange(from, to) : sayDay(from)) : calendar.choose}</b>
          <span class="soft small">{from && (to ? many(nightsBetween(from, to), "night") : calendar.now)}</span>
        </span>
        <button class="btn" type="button" disabled={!isWhole(draft)} onClick={done}>
          {then === undefined ? calendar.done : texts.search.go}
        </button>
      </div>
    </Layer>
  );
}

const months = (from: string, to: string) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));
