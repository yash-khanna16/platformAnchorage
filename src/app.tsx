import type { JSX } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { inside } from "./address.ts";
import { api } from "./api.ts";
import { headOf } from "./head.ts";
import { recall, remember } from "./memory.ts";
import { Calendar } from "./parts/calendar.tsx";
import { Foot, Menu, Top } from "./parts/frame.tsx";
import { focusOpener, open } from "./parts/layer.tsx";
import { Book } from "./pages/book.tsx";
import { Cancel, YourBooking } from "./pages/booking.tsx";
import { Companies } from "./pages/companies.tsx";
import { Home } from "./pages/home.tsx";
import { Rooms } from "./pages/rooms.tsx";
import { Software, SoftwareFoot, SoftwareTop } from "./pages/software.tsx";
import { Cancellation, Contact, HouseRules, Missing, Privacy, Terms } from "./pages/words.tsx";
import { go, goBack, Move, Place, restoreScroll, scrollToPart, startRouter } from "./router.ts";
import { Draft, fromQuery, stillGood } from "./search.ts";
import { Site, SiteContext } from "./site.ts";
import { seePage } from "./track.ts";
import type { Booking, Found, Start } from "./types.ts";

declare global {
  interface Window {
    tapped?: HTMLElement;
  }
}

const PAGES: Record<string, () => JSX.Element> = {
  "/": Home,
  "/rooms": Rooms,
  "/book": Book,
  "/booking": YourBooking,
  "/companies": Companies,
  "/contact": Contact,
  "/house-rules": HouseRules,
  "/cancellation": Cancellation,
  "/privacy": Privacy,
  "/terms": Terms,
};

// `found`: the free rooms for the address, if the server has already looked them up.
export type Given = { start: Start; place: Place; found?: { key: string; found: Found; at: number } };

export function App(given: Given) {
  const [start, setStart] = useState(given.start);
  const [{ place, move }, setWhere] = useState<{ place: Place; move: Move | null }>({ place: given.place, move: null });
  const [draft, setChosen] = useState<Draft>(() => fromQuery(given.place.query, given.start).draft);
  const [dates, setDates] = useState<{ which: "in" | "out"; then?: string }>({ which: "in" });
  const [{ booking, fresh }, setMade] = useState<{ booking: Booking | null; fresh: boolean }>({ booking: null, fresh: false });
  const [found] = useState(() => new Map(given.found ? [[given.found.key, given.found]] : []));
  const loaded = useRef(0);
  const newest = useRef(start);
  newest.current = start;
  const shown = useRef("");

  const setDraft = (next: Draft) => {
    setChosen(next);
    remember("dates", next);
  };
  const setBooking = (next: Booking | null, isNew = false) => {
    setMade((before) => ({ booking: next, fresh: isNew || (before.fresh && next?.key === before.booking?.key) }));
    remember("booking", next);
  };

  // From here on the browser changes the pages by itself.
  useEffect(() => {
    loaded.current = Date.now();
    setMade({ booking: recall<Booking>("booking"), fresh: false });
    if (!hasDates(given.place.query)) setChosen(stillGood(recall<Draft>("dates"), start));
    startRouter((place, move) => {
      setWhere({ place, move });
      // The dates in the address are the chosen ones.
      if (move !== "layer" && hasDates(place.query)) setDraft(fromQuery(place.query, newest.current).draft);
    });
    const follow = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a");
      if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = inside(link);
      if (href === null || link.target) return;
      event.preventDefault();
      if ("back" in link.dataset) goBack(href);
      else go(href, { replace: "instead" in link.dataset });
    };
    document.addEventListener("click", follow);
    setTimeout(() => window.tapped?.click()); // tapped before this script had arrived
    return () => document.removeEventListener("click", follow);
  }, []);

  // Rooms, prices and the day itself may have changed while the phone was in a pocket.
  useEffect(() => {
    const look = () => {
      if (document.visibilityState !== "visible" || Date.now() - loaded.current < 60_000) return;
      loaded.current = Date.now();
      api.start().then(setStart, () => {});
    };
    document.addEventListener("visibilitychange", look);
    if (place.layer === "dates") look();
    return () => document.removeEventListener("visibilitychange", look);
  }, [place.layer]);
  useEffect(() => {
    if (move) setChosen((draft) => stillGood(draft, start));
  }, [start]);

  const Page = (place.path === "/software" && start.house.site.software && Software) || PAGES[place.path] || Missing;

  useLayoutEffect(() => {
    if (!move) return;
    document.title = headOf(place.path, start).title;
    seePage(place.path);
    if (move === "layer") return place.layer === null ? focusOpener() : undefined;
    if (move !== "first") document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    const samePage = place.path === shown.current;
    shown.current = place.path;
    if (move !== "new") return restoreScroll();
    const part = Page === Book ? "" : place.hash; // there it is the step with the code
    if (!samePage || !part) scrollTo(0, 0);
    if (/^#[\w-]+$/.test(part)) scrollToPart(part, samePage);
  }, [place, move]);

  const site: Site = {
    start, place, draft, setDraft, found, booking, fresh, setBooking,
    ready: move !== null,
    pickDates: (which, then) => {
      setDates({ which, then });
      open("dates");
    },
  };
  const software = Page === Software;
  const layer =
    place.layer === "menu" ? <Menu /> :
    place.layer === "dates" ? <Calendar {...dates} /> :
    place.layer === "cancel" && booking?.state === "confirmed" ? <Cancel booking={booking} /> : null;
  return (
    <SiteContext.Provider value={site}>
      <div class="site" inert={layer !== null}>
        {software ? <SoftwareTop /> : <Top over={Page === Home} />}
        {/* Another choice of dates or room is another page. */}
        <Page key={Page === Book ? place.query : place.path} />
        {software ? <SoftwareFoot /> : <Foot short={Page === Book} />}
      </div>
      {layer}
    </SiteContext.Provider>
  );
}

const hasDates = (query: string): boolean => new URLSearchParams(query).has("in");
