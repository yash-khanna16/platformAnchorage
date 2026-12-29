// What every part of the website can use.
import { createContext } from "preact";
import { useContext, useEffect, useState } from "preact/hooks";
import { api, Trouble } from "./api.ts";
import type { Place } from "./router.ts";
import { Draft, toQuery } from "./search.ts";
import type { Booking, Found, Search, Start } from "./types.ts";

export type Site = {
  start: Start;
  place: Place;
  ready: boolean; // false until the browser has taken over the page the server sent
  draft: Draft; // the dates and people chosen so far
  setDraft: (draft: Draft) => void;
  // Opens the calendar. `then` is the part of the rooms page to go to afterwards, "" is its top.
  // Without it the guest comes back to where they were.
  pickDates: (which: "in" | "out", then?: string) => void;
  found: Map<string, { found: Found; at: number }>; // the free rooms already loaded, by address
  booking: Booking | null; // the one this tab has made or opened
  fresh: boolean; // it was made just now
  setBooking: (booking: Booking | null, fresh?: boolean) => void;
};

export const SiteContext = createContext<Site | null>(null);
export const useSite = (): Site => useContext(SiteContext) as Site;

type Rooms = { found: Found | null; trouble: Trouble | null; again: () => void };

// The free rooms for a search. What was loaded before is shown at once and then made new.
export function useRooms(search: Search | null): Rooms {
  const { found } = useSite();
  const key = search ? toQuery(search) : "";
  const [answer, setAnswer] = useState<{ key: string; trouble: Trouble | null }>({ key: "", trouble: null });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    const known = found.get(key);
    if (!search || (known && Date.now() - known.at < 20_000)) return;
    let current = true;
    api.rooms(search).then(
      (rooms) => {
        found.set(key, { found: rooms, at: Date.now() });
        if (current) setAnswer({ key, trouble: null });
      },
      (trouble) => current && setAnswer({ key, trouble })
    );
    return () => void (current = false);
  }, [key, tries]);
  return {
    found: found.get(key)?.found ?? null,
    trouble: answer.key === key && !found.has(key) ? answer.trouble : null,
    again: () => {
      found.delete(key);
      setAnswer({ key, trouble: null });
      setTries(tries + 1);
    },
  };
}
