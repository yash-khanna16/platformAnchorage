import { useEffect, useRef, useState } from "preact/hooks";
import { Broken, Call, Empty, Note, Parts, Waiting } from "../parts/bits.tsx";
import { Icon } from "../parts/icon.tsx";
import { hasPhoto, Photo } from "../parts/photo.tsx";
import { SearchBox } from "../parts/searchbox.tsx";
import { bookLink, fromQuery, isSame, toQuery } from "../search.ts";
import { many, nightsBetween, phoneText, rupees, sayDays, sayRange } from "../say.ts";
import { useRooms, useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { choice, track, whyNot } from "../track.ts";
import type { Offer, Plan, RoomType, Search, Start } from "../types.ts";

const { rooms: say } = texts;
const PLANS = Object.keys(say.plans) as Plan[];

export function Rooms() {
  const { start, place, draft } = useSite();
  const { search, over } = fromQuery(place.query, start);
  const { found, trouble, again } = useRooms(start.open ? search : null);
  const [changing, setChanging] = useState(false);
  useEffect(() => setChanging(false), [place.query]);

  const folded = search !== null && !changing; // on the phone the dates take only one line
  const old = search !== null && !isSame(draft, search); // something else is chosen, but not asked for yet
  const closed = !start.open || found?.open === false;
  const none = closed ? "Booking closed" : trouble ? whyNot(trouble) : "";
  useEffect(() => void (none && track("rooms_none", { reason: none })), [none]);
  return (
    <main class="wrap page">
      <div class={search ? "unseen" : "headline"}>
        <h1 tabIndex={-1}>{texts.menu.rooms}</h1>
        {!search && start.types.length > 0 && <span class="soft small">{start.types.some(({ varies }) => varies) ? say.usual : texts.home.taxes}</span>}
      </div>
      {closed ? (
        <Note title={say.off} icon="phone" calm acts={<Call class="btn" />}>
          {say.offText}
        </Note>
      ) : (
        <>
          {over && <Note title={say.over} icon="calendar" calm />}
          {folded && (
            <div class="trip only-phone">
              <span>
                <b class="num">{sayDays(search.from, search.to)}</b>
                <span class="soft small">{people(search)}</span>
              </span>
              <button class="link" type="button" onClick={() => setChanging(true)}>
                {texts.search.change}
              </button>
            </div>
          )}
          <div class={folded ? "only-wide" : ""}>
            <SearchBox button={search ? texts.search.update : texts.search.go} flat onGo={() => (setChanging(false), again())} />
          </div>
        </>
      )}
      {closed || !search ? (
        <Types start={start} canBook={!closed} />
      ) : (
        <div class={old ? "old" : ""} inert={old}>
          {found ? <Offers search={search} found={found.offers} near={found.near} /> : trouble ? <Trouble again={again} message={trouble.message} /> : <Loading />}
        </div>
      )}
    </main>
  );
}

export const people = ({ guests, rooms, plan }: { guests: number; rooms: number; plan?: Plan }): string =>
  `${many(guests, "guest")}, ${many(rooms, "room")}${plan === "breakfast" ? `, ${texts.book.breakfast}` : ""}`;

const Trouble = ({ again, message }: { again: () => void; message: string }) =>
  message ? <Empty heading="h2" title={message} /> : <Broken heading="h2" title={say.broken} text={say.brokenText} again={again} />;

const Loading = () => (
  <Waiting label={say.loading}>
    {[1, 2].map((nr) => (
      <div class="offer" key={nr}>
        <div class="wait shot" />
        <div>
          <div class="wait line" />
          <div class="wait line long" />
          <div class="wait row" />
          <div class="wait row" />
        </div>
      </div>
    ))}
  </Waiting>
);

// ---- Before the dates are chosen: every kind of room, with its prices for a night

function Types({ start, canBook }: { start: Start; canBook: boolean }) {
  const { pickDates } = useSite();
  return (
    <div>
      {start.types.map((type, nr) => (
        <article class="offer" id={type.id} key={type.id}>
          <Shots type={type} first={nr === 0} />
          <div>
            <About type={type} />
            <Prices type={type} />
            {canBook && (
              <button class="btn" type="button" onClick={() => pickDates("in", `#${type.id}`)}>
                {say.choose}
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

function Prices({ type: { takes, night } }: { type: Start["types"][number] }) {
  const plans = PLANS.filter((plan) => night[plan].length > 0);
  return (
    <table class="prices num">
      <thead>
        <tr>
          <th scope="col">{say.night}</th>
          {plans.map((plan) => (
            <th scope="col" key={plan}>
              {say.plans[plan]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: takes }, (_, nr) => (
          <tr key={nr}>
            <th scope="row">{many(nr + 1, "guest")}</th>
            {plans.map((plan) => (
              <td key={plan}>{night[plan][nr] ? rupees(night[plan][nr]) : "–"}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// "Double bed, seating, up to 4 guests with extra mattresses"
export const factsOf = ({ facts, takes, beds = takes }: RoomType): string => `${facts}, ${texts.home.upTo(takes, takes > beds)}`;

const About = ({ type }: { type: RoomType }) => (
  <>
    <h2>{type.name}</h2>
    <p class="soft">
      <Parts text={factsOf(type)} />
    </p>
  </>
);

// ---- The free rooms

function Offers({ search, found, near }: { search: Search; found: Offer[]; near: { from: string; to: string }[] }) {
  const { start } = useSite();
  const free = found.filter(isFree);
  const some = found.some((offer) => offer.free > 0); // but not enough of one kind
  useEffect(() => {
    const { from, to, guests, rooms } = search;
    if (free.length === 0) return track("rooms_none", { reason: some && near.length === 0 ? "Too many guests" : "Full" });
    const items = free.map(({ id, name }) => ({ item_id: id, item_name: name }));
    track("view_item_list", { nights: nightsBetween(from, to), guests, rooms, days_ahead: nightsBetween(start.today, from), items });
  }, [toQuery(search)]);
  if (free.length === 0) {
    const dates = sayRange(search.from, search.to);
    const title = !some ? say.none(dates) : near.length ? say.few(dates) : say.big(search.guests);
    return (
      <>
        <Empty heading="h2" title={title} text={near.length ? say.near : some ? say.bigText : undefined}>
          {near.length > 0 &&
            near.map((stay) => (
              <a class="chip num" key={stay.from} href={`/rooms${toQuery({ ...search, ...stay })}`}>
                {sayRange(stay.from, stay.to)}
              </a>
            ))}
        </Empty>
        <Call>{texts.trouble.callNumber(phoneText(start.house.phone))}</Call>
      </>
    );
  }
  return (
    <>
      <p class="promise">
        <Icon name="check" size={20} />
        <span>{say.promise}</span>
      </p>
      {free.map((offer, nr) => (
        <FreeOffer key={offer.id} offer={offer} search={search} first={nr === 0} />
      ))}
      {found.filter((offer) => !isFree(offer)).map((offer) => (
        <article class="offer gone" id={offer.id} key={offer.id}>
          <h2>{offer.name}</h2>
          <p class="soft">{offer.free === 0 || offer.rooms <= offer.free ? say.full : say.needs(search.guests, offer.rooms, offer.free)}</p>
        </article>
      ))}
    </>
  );
}

export const isFree = ({ fits, rates }: Offer): boolean => fits && PLANS.some((plan) => rates[plan]);

function FreeOffer({ offer, search, first }: { offer: Offer; search: Search; first: boolean }) {
  const nights = nightsBetween(search.from, search.to);
  const note = offer.rooms > search.rooms ? say.split(offer.rooms, search.guests) : offer.free === offer.rooms ? say.last(offer.rooms) : "";
  return (
    <article class="offer" id={offer.id}>
      <Shots type={offer} first={first} />
      <div>
        <About type={offer} />
        {note && <p class="tag">{note}</p>}
        <div class="rates">
          {PLANS.map((plan) => {
            const rate = offer.rates[plan];
            if (!rate) return null;
            const total = rupees(rate.total);
            const each = rate.each === null || nights * offer.rooms === 1 ? "" : `, ${say.each(rupees(rate.total / (nights * offer.rooms)))}`;
            return (
              <div class="rate" key={plan}>
                <span class="what">{say.plans[plan]}</span>
                <span class="sum num">{total}</span>
                <span class="soft small num per">
                  {many(nights, "night")}
                  {offer.rooms > 1 && `, ${many(offer.rooms, "room")}`}
                  {each}
                </span>
                <a class="btn" href={bookLink(search, offer.id, plan)} aria-label={say.bookThis(offer.name, say.plans[plan], total)} onClick={() => track("select_item", choice(offer, plan, rate.total))}>
                  {say.book}
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}

// ---- Photos, to swipe or to click through

function Shots({ type, first }: { type: RoomType; first: boolean }) {
  const film = useRef<HTMLDivElement>(null);
  const [nr, setNr] = useState(0);
  const photos = type.photos.filter(hasPhoto);
  const turn = (step: number) => {
    const next = (nr + step + photos.length) % photos.length;
    film.current?.scrollTo({ left: next * film.current.clientWidth, behavior: Math.abs(next - nr) > 1 ? "auto" : "smooth" });
  };
  const moved = () => film.current && setNr(Math.round(film.current.scrollLeft / film.current.clientWidth));
  return (
    <div class="shots">
      <div class="film" ref={film} onScroll={moved} {...(photos.length > 1 && { tabIndex: 0, role: "group", "aria-label": say.photos(type.name) })}>
        {photos.map((photo, index) => (
          <Photo key={photo} name={photo} alt={say.photo(type.name, index + 1)} sizes="(min-width: 1168px) 475px, (min-width: 760px) 42vw, 100vw" first={first && index === 0} />
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button class="icon arrow prev" type="button" aria-label={say.before} onClick={() => turn(-1)}>
            <span>
              <Icon name="left" size={20} />
            </span>
          </button>
          <button class="icon arrow next" type="button" aria-label={say.after} onClick={() => turn(1)}>
            <span>
              <Icon name="right" size={20} />
            </span>
          </button>
          <span class="nr num" aria-live="polite">
            {nr + 1} / {photos.length}
          </span>
        </>
      )}
    </div>
  );
}
