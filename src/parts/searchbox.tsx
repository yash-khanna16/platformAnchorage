import { go } from "../router.ts";
import { isWhole, mostGuests, roomsLink, withPeople } from "../search.ts";
import { sayDay } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { Icon } from "./icon.tsx";

const { search } = texts;

// Dates, guests and rooms. On the rooms page the chosen dates count as soon as the calendar closes,
// on the first page the guest comes back here first.
export function SearchBox({ button, flat, onGo }: { button: string; flat?: boolean; onGo?: () => void }) {
  const { start, draft, setDraft, pickDates } = useSite();
  const then = flat ? "" : undefined;
  const send = () => {
    if (!isWhole(draft)) return pickDates(draft.from ? "out" : "in", "");
    onGo?.();
    go(roomsLink(draft));
  };
  const date = (label: string, day: string | null, which: "in" | "out") => (
    <button class="cell" type="button" onClick={() => pickDates(which === "out" && draft.from ? "out" : "in", then)}>
      <span class="label">{label}</span>
      <span class={day ? "value num" : "value none"}>{day ? sayDay(day) : search.addDate}</span>
    </button>
  );
  const count = (label: string, name: "guests" | "rooms", most: number, less: string, more: string) => (
    <div role="group" aria-label={label}>
      <span class="label">{label}</span>
      <span class="count num">
        <button class="round" type="button" aria-label={less} disabled={draft[name] <= 1} onClick={() => setDraft(withPeople(draft, { [name]: draft[name] - 1 }, start))}>
          <span>
            <Icon name="minus" size={16} />
          </span>
        </button>
        <b aria-live="polite">{draft[name]}</b>
        <button class="round" type="button" aria-label={more} disabled={draft[name] >= most} onClick={() => setDraft(withPeople(draft, { [name]: draft[name] + 1 }, start))}>
          <span>
            <Icon name="plus" size={16} />
          </span>
        </button>
      </span>
    </div>
  );
  return (
    <div class={flat ? "search flat" : "search"}>
      {date(search.checkIn, draft.from, "in")}
      {date(search.checkOut, draft.to, "out")}
      {count(search.guests, "guests", mostGuests(start), search.lessGuests, search.moreGuests)}
      {count(search.rooms, "rooms", start.limits.rooms, search.lessRooms, search.moreRooms)}
      <div class="go">
        <button class="btn full" type="button" onClick={send}>
          {button}
        </button>
      </div>
    </div>
  );
}
