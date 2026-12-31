import { useEffect, useRef, useState } from "preact/hooks";
import { where } from "../address.ts";
import { api, newId, Trouble } from "../api.ts";
import { checkEmail, checkGstin, checkName, checkSomething, clean, cleanGstin, COUNTRIES, fullPhone } from "../check.ts";
import { forget, recall, remember } from "../memory.ts";
import { Broken, Call, Note, Send, Waiting } from "../parts/bits.tsx";
import { Failed, Field, Input, Select, useForm, useOnce } from "../parts/form.tsx";
import { Icon } from "../parts/icon.tsx";
import { Photo } from "../parts/photo.tsx";
import { go, goBack, goPast } from "../router.ts";
import { addDays, many, nightsBetween, rupees, sayDay } from "../say.ts";
import { bookLink, fromQuery, NOTHING, toQuery } from "../search.ts";
import { useRooms, useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { choice, track, whyNot } from "../track.ts";
import type { Offer, Plan, Quote, Search, Start } from "../types.ts";
import { Code, CodeProblem, Sent } from "./code.tsx";
import { isFree, people } from "./rooms.tsx";

const { book: say, wrong } = texts;

// Another choice is another page, see app.tsx. What is typed stays.
export function Book() {
  const { start, place, ready } = useSite();
  const { search } = fromQuery(place.query, start);
  const values = new URLSearchParams(place.query);
  const plan: Plan = values.get("plan") === "breakfast" ? "breakfast" : "room";
  const { found, trouble, again } = useRooms(start.open ? search : null);
  // Once chosen the room stays on the page, even if it is taken while the guest is typing.
  const [offer, setOffer] = useState<Offer | null>(null);
  useEffect(() => {
    if (!ready || (offer && search)) return;
    const chosen = found?.offers.find((one) => one.id === values.get("type") && isFree(one) && one.rates[plan]);
    if (chosen) setOffer(chosen);
    else if (found || !search || !start.open) go(`/rooms${place.query}`, { replace: true });
  }, [ready, found, offer, !search]);

  if (offer && search) return <Details search={search} plan={plan} offer={offer} />;
  if (trouble) {
    return (
      <main class="wrap page">
        <Broken title={trouble.message || texts.rooms.broken} text={trouble.message ? "" : texts.rooms.brokenText} again={again} />
      </main>
    );
  }
  return (
    <main class="wrap page tight">
      <Waiting label={say.loading}>
        <div class="cols">
          <div class="side wait sheet-shape" />
          <div>
            <div class="wait line" />
            <div class="wait row" />
            <div class="wait row" />
            <div class="wait row" />
          </div>
        </div>
      </Waiting>
    </main>
  );
}

// `offers`: "yes" or "no" once the guest has touched the box.
const EMPTY = { name: "", country: "+91", phone: "", email: "", arrival: "", invoice: "", company: "", gstin: "", offers: "", pickUp: "" };

type Problem = { reason: "taken" | "price" | "limit" | "closed"; before?: number; other?: Offer } | CodeProblem;
const CODE = "#code"; // the step after the details

// For the count of visits
const REFUSED = { taken: "Room gone", price: "Price changed", limit: "Too many bookings", closed: "Booking closed" };
const OFFERS = { left: "Left ticked", yes: "Ticked", no: "Unticked", "": "Left unticked" };

function Details({ search, plan, offer }: { search: Search; plan: Plan; offer: Offer }) {
  const { start, place, found, setBooking, setDraft } = useSite();
  const [quote, setQuote] = useState(offer.rates[plan] as Quote);
  const [busy, once] = useOnce();
  const [problem, setProblem] = useState<Problem | null>(null);
  // Where the code went, and the email this tab has confirmed. Kept, because a phone may load the page
  // again after the guest has looked into their emails.
  const [sent, setSent] = useKept<Sent | null>("sent", null);
  const [confirmed, setConfirmed] = useKept("confirmed", "");
  const [sending, onceMore] = useOnce();
  const [nobodys, setNobodys] = useState(""); // an email that doesn't exist
  const change = useRef(false);
  const below = useRef<HTMLDivElement>(null);
  const form = useForm("details", EMPTY, {
    name: checkName,
    phone: (phone, { country }) => fullPhone(country, phone).wrong,
    email: (email) => checkEmail(email) || (email.trim() === nobodys ? wrong.emailGone : ""),
    company: (company, { invoice }) => (invoice ? checkSomething(wrong.company)(company) : ""),
    gstin: (gstin, { invoice }) => (invoice ? checkGstin(gstin) : ""),
  });
  const { values } = form;
  const sale = (total: number) => ({ ...choice(offer, plan, total), value: total, currency: "INR" });
  useEffect(() => {
    if (recall("chosen") === place.query) return; // the same page once more
    remember("chosen", place.query);
    track("begin_checkout", sale(quote.total));
  }, []);
  const reason = problem?.reason;
  const details = `/book${place.query}`;

  // What concerns the room is said above it, what concerns the sending is said at the button.
  const above = reason === "taken" || reason === "price" || reason === "limit" || reason === "closed";
  const atCode = place.hash === CODE && sent !== null && sent.email !== confirmed && !above;
  useEffect(() => {
    if (above) scrollTo(0, 0);
    else if (problem) below.current?.scrollIntoView({ block: "center" });
  }, [problem]);
  useEffect(() => void (nobodys && form.passes()), [nobodys]);
  // "Change" leads to the email, once the page stands where it was left.
  useEffect(() => {
    if (atCode || !change.current) return;
    change.current = false;
    setTimeout(() => document.getElementById("email")?.focus(), 60);
  }, [atCode]);
  const toEmail = () => {
    change.current = true;
    goBack(details);
  };

  const arrivals = arrivalsFor(search, start);
  const rides = (start.cars ?? []).filter(({ pickUp }) => pickUp);
  // Without a code the server sends one, unless the email is confirmed.
  const book = async (code = "") => {
    const typed = form.passes();
    if (!typed) return;
    // While the code goes out once more, the page stays as it is.
    if (code || !atCode || reason === "trouble") setProblem(null);
    const email = typed.email.trim();
    const offers = !start.offers ? "" : typed.offers === "yes" || typed.offers === "no" ? typed.offers : start.offers === "ticked" ? "left" : "";
    try {
      const { from, to, guests } = search;
      const company = typed.invoice ? clean(typed.company) : "";
      const answer = await api.book({
        id: idFor(place.query),
        type: offer.id,
        plan, from, to, guests,
        rooms: offer.rooms,
        name: clean(typed.name),
        phone: fullPhone(typed.country, typed.phone).phone,
        email,
        arrival: arrivals.some(({ id }) => id === typed.arrival) ? typed.arrival : "",
        company,
        gstin: company && cleanGstin(typed.gstin),
        pickUp: rides.some(({ pickUp }) => pickUp === typed.pickUp) ? typed.pickUp : "",
        offers,
        offersText: start.offers ? say.offers(start.house.name) : "",
        expect: quote.total,
        visit: visit(),
        code,
      });
      if (!answer.ok && answer.reason === "email") {
        setNobodys(email);
        if (atCode) toEmail();
        return;
      }
      if (!answer.ok && answer.reason === "code") {
        if (answer.code !== "sent") {
          track("code_failed", { reason: answer.code === "old" ? "Expired" : "Wrong" });
          return setProblem({ reason: answer.code ?? "wrong" });
        }
        track("code_sent");
        setProblem(null);
        setConfirmed("");
        setSent({ email, at: Date.now(), times: sent?.email === email ? sent.times + 1 : 1 });
        if (where().hash !== CODE) go(details + CODE);
        return;
      }
      found.clear();
      if (answer.ok) {
        const { booking } = answer;
        if (start.code && !code && email !== confirmed) track("code_failed", { reason: "Email service away" });
        track("purchase", { ...sale(booking.total), transaction_id: newId(), nights: nightsBetween(from, to) }); // a number nobody else knows
        if (start.offers) track("offers_choice", { reason: OFFERS[offers] });
        if (booking.pickUp) track("pickup_added", { item: booking.pickUp.name });
        forget("attempt");
        setConfirmed(email);
        setDraft(NOTHING);
        setBooking(booking, true);
        // Also if the guest has gone back meanwhile: the room is booked, and they have to know.
        const page = `/booking#${booking.code}.${booking.key}`;
        if (where().hash === CODE && place.before === details) goPast(page);
        else go(page, { replace: where().path === "/book" });
        return;
      }
      if (code && answer.reason !== "wait") setConfirmed(email); // what is left is about the room
      if (answer.reason in REFUSED) track("booking_refused", { reason: REFUSED[answer.reason as keyof typeof REFUSED] });
      else track(atCode ? "code_failed" : "booking_refused", { reason: "Too many tries" });
      if (answer.reason === "price" && answer.quote) {
        setProblem({ reason: "price", before: quote.total });
        setQuote(answer.quote);
      } else if (answer.reason === "taken") {
        const now = await api.rooms(search).catch(() => null);
        if (now) found.set(toQuery(search), { found: now, at: Date.now() });
        const others = (now?.offers ?? []).filter((one) => one.id !== offer.id && isFree(one) && one.rates[plan]);
        const gap = (one: Offer) => Math.abs((one.rates[plan] as Quote).total - quote.total);
        setProblem({ reason: "taken", other: others.sort((a, b) => gap(a) - gap(b))[0] }); // the one nearest in price
      } else if (answer.reason === "limit" || answer.reason === "closed") setProblem({ reason: answer.reason });
      else setProblem({ reason: "wait", minutes: answer.minutes });
    } catch (error) {
      track("booking_refused", { reason: whyNot(error) });
      setProblem({ reason: "trouble", trouble: error instanceof Trouble ? error : new Trouble("down") });
    }
  };
  const send = (event?: Event) => {
    event?.preventDefault();
    once(() => book());
  };

  const list = `/rooms${toQuery(search)}`;
  const canSend = reason !== "taken" && reason !== "closed" && reason !== "limit";
  const trouble = problem?.reason === "trouble" ? problem.trouble : null;
  const codeNext = !atCode && start.code !== undefined && !(confirmed && values.email.trim() === confirmed);
  const button = (
    <Send busy={busy} busyText={codeNext ? texts.code.sending : say.busy} form="book">
      {reason === "price" ? say.priceButton(rupees(quote.total)) : trouble ? say.again : codeNext ? texts.code.next : say.button}
    </Send>
  );
  const sheet = <Sheet search={search} plan={plan} offer={offer} quote={quote} gone={reason === "taken"} />;
  const bar = (
    <div class="bar">
      <span class="num">
        <b>{rupees(quote.total)}</b>
        <span class="soft small">{say.pay}</span>
      </span>
      {button}
    </div>
  );
  if (atCode) {
    return (
      <main class="wrap page tight step">
        <a class="link back" href={details} data-back>
          <Icon name="left" size={22} />
          {texts.code.back}
        </a>
        <div class="cols">
          <aside class="side only-wide">{sheet}</aside>
          <Code
            sent={sent}
            problem={problem as CodeProblem | null}
            busy={busy}
            sending={sending}
            details={details}
            button={button}
            onCode={(code) => once(() => book(code))}
            onAgain={() => onceMore(() => book())}
            onChange={() => (change.current = true)}
          />
        </div>
        {reason !== "old" && bar}
      </main>
    );
  }
  return (
    <main class="wrap page tight">
      <a class="link back" href={list} data-back>
        <Icon name="left" size={22} />
        {say.back}
      </a>
      {above && <Above problem={problem as Problem} list={list} search={search} plan={plan} quote={quote} most={start.limits.openBookings} send={send} />}
      <div class="cols">
        <aside class="side">{sheet}</aside>
        <form class="form" id="book" action="/book" noValidate onSubmit={send}>
          <h1 tabIndex={-1}>{say.title}</h1>
          <Field id="name" label={say.name} wrong={form.wrong("name")}>
            <Input form={form} id="name" autocomplete="name" maxLength={80} />
          </Field>
          <Field id="phone" label={say.phone} wrong={form.wrong("phone")}>
            <div class="tel">
              <Select form={form} id="country" label={say.country} options={[...COUNTRIES.map((code): [string, string] => [code, code]), ["other", say.otherCountry]]} />
              <Input form={form} id="phone" type="tel" inputMode="tel" autocomplete="tel-national" maxLength={24} numbers />
            </div>
          </Field>
          <Field id="email" label={say.email} wrong={form.wrong("email")}>
            <Input form={form} id="email" type="email" inputMode="email" autocomplete="email" maxLength={120} />
            {codeNext && !form.wrong("email") && <p class="small soft below">{texts.code.hint}</p>}
          </Field>
          <Arrival form={form} search={search} arrivals={arrivals} />
          {rides.length > 0 && (
            <Field id="pickUp" label={say.pickUp} optional>
              <Select form={form} id="pickUp" options={[["", say.noPickUp], ...rides.map(({ pickUp = "", price }): [string, string] => [pickUp, say.pickUpFrom(pickUp, rupees(price))])]} />
              {values.pickUp && <p class="small soft below">{say.pickUpNote(rides.find(({ pickUp }) => pickUp === values.pickUp)?.note)}</p>}
            </Field>
          )}
          <label class="tick">
            <input id="invoice" type="checkbox" checked={!!values.invoice} onChange={(event) => form.set({ invoice: event.currentTarget.checked ? "yes" : "" })} />
            {say.invoice}
          </label>
          {values.invoice && (
            <>
              <Field id="company" label={say.company} wrong={form.wrong("company")}>
                <Input form={form} id="company" autocomplete="organization" maxLength={120} />
              </Field>
              <Field id="gstin" label={say.gstin} wrong={form.wrong("gstin")}>
                <Input form={form} id="gstin" autocomplete="off" autocapitalize="characters" spellcheck={false} maxLength={20} numbers />
              </Field>
            </>
          )}
          {start.offers && (
            <label class="tick">
              <input id="offers" type="checkbox" checked={values.offers === "yes" || (!values.offers && start.offers === "ticked")} onChange={(event) => form.set({ offers: event.currentTarget.checked ? "yes" : "no" })} />
              {say.offers(start.house.name)}
            </label>
          )}
          <p class="fineprint">
            {say.id} {say.accept[0]}
            <a href="/house-rules">{say.houseRules}</a>
            {say.accept[1]}
            <a href="/terms">{say.terms}</a>
            {say.accept[2]}
            <a href="/privacy">{say.privacy}</a>
            {say.accept[3]}
          </p>
          <div ref={below}>
            {trouble && <Failed trouble={trouble} netText={say.netText} downText={say.downText} />}
            {problem?.reason === "wait" && <Failed minutes={problem.minutes ?? 60} />}
          </div>
          {canSend && <div class="only-wide">{button}</div>}
        </form>
      </div>
      {canSend && bar}
    </main>
  );
}

// The same number as long as the guest wants the same room, so that trying again can't book twice.
function idFor(choice: string): string {
  const kept = recall<{ choice: string; id: string }>("attempt");
  if (kept?.choice === choice) return kept.id;
  const id = newId();
  remember("attempt", { choice, id });
  return id;
}

// This tab, so that an email confirmed here counts only here.
function visit(): string {
  const id = recall<string>("visit") ?? newId();
  remember("visit", id);
  return id;
}

function useKept<T>(name: string, otherwise: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => recall<T>(name) ?? otherwise);
  return [value, (next) => (remember(name, next), setValue(next))];
}

type AboveProps = { problem: Problem; list: string; search: Search; plan: Plan; quote: Quote; most: number; send: () => void };

function Above({ problem, list, search, plan, quote, most, send }: AboveProps) {
  const all = (
    <a class="link" href={list} data-back>
      {say.allRooms}
    </a>
  );
  if (problem.reason === "taken") {
    const other = problem.other?.rates[plan] && problem.other;
    const take = other && (
      <a class="btn" href={bookLink(search, other.id, plan)} data-instead onClick={() => track("select_item", choice(other, plan, (other.rates[plan] as Quote).total))}>
        {say.takeOther(other.name)}
      </a>
    );
    return (
      <Note title={say.taken} acts={<>{take}{all}</>}>
        {other ? say.takenOther(other.name, rupees((other.rates[plan] as Quote).total)) : say.takenNone}
      </Note>
    );
  }
  if (problem.reason === "price") {
    const acts = (
      <>
        <button class="btn" type="button" onClick={() => send()}>
          {say.priceButton(rupees(quote.total))}
        </button>
        {all}
      </>
    );
    return <Note title={say.price} calm acts={acts}>{say.priceText(rupees(quote.total), rupees(problem.before ?? 0))}</Note>;
  }
  const call = <Call class="btn" />;
  if (problem.reason === "limit") return <Note title={say.limit(most)} calm acts={call}>{say.limitText}</Note>;
  return <Note title={texts.rooms.off} calm icon="phone" acts={call}>{texts.rooms.offText}</Note>;
}

// Today only the hours that are still to come, and none at night for a room right now. India is 5:30
// hours ahead of the world's time, all year.
function arrivalsFor({ from }: Search, { today, arrivals }: Start): Start["arrivals"] {
  const hour = new Date(Date.now() + 330 * 60_000).getUTCHours();
  return from < today ? [] : arrivals.filter(({ id }) => from > today || Number(id) + 3 > hour);
}

type ArrivalProps = { form: ReturnType<typeof useForm<typeof EMPTY>>; search: Search; arrivals: Start["arrivals"] };

function Arrival({ form, search, arrivals }: ArrivalProps) {
  if (arrivals.length === 0) return null;
  const value = arrivals.some(({ id }) => id === form.values.arrival) ? form.values.arrival : "";
  return (
    <Field id="arrival" label={say.arrival} optional>
      <Select form={{ ...form, values: { ...form.values, arrival: value } }} id="arrival" options={[["", say.unknown], ...arrivals.map(({ id, text }): [string, string] => [id, text])]} />
      {value === "24" && <p class="small soft below">{say.early(sayDay(addDays(search.from, 1)))}</p>}
    </Field>
  );
}

type SheetProps = { search: Search; plan: Plan; offer: Offer; quote: Quote; gone: boolean };

function Sheet({ search, plan, offer, quote, gone }: SheetProps) {
  const { today } = useSite().start;
  const nights = many(nightsBetween(search.from, search.to), "night");
  const each = quote.each === null ? "" : ` × ${rupees(quote.each)}`;
  return (
    <div class={gone ? "sheet gone" : "sheet"}>
      <div class="only-wide">
        <Photo name={offer.photos[0]} alt={texts.rooms.room(offer.name)} sizes="460px" />
      </div>
      <div class="in">
        <h2>{texts.rooms.room(offer.name)}</h2>
        <p class="soft">{people({ guests: search.guests, rooms: offer.rooms, plan })}</p>
        <Stay from={search.from} to={search.to} ready={search.from < today} />
        <div class="money num">
          <div>
            <span>
              {nights}
              {offer.rooms > 1 && ` × ${many(offer.rooms, "room")}`}
              {each}
            </span>
            <span>{rupees(quote.net)}</span>
          </div>
          {quote.tax > 0 && (
            <div>
              <span>
                {say.gst}
                {quote.percent !== null && ` ${quote.percent}%`}
              </span>
              <span>{rupees(quote.tax)}</span>
            </div>
          )}
          <div class="all">
            <span>{say.toPay}</span>
            <span>{rupees(quote.total)}</span>
          </div>
        </div>
        <p class="free">
          <Icon name="check" size={20} />
          <span>{say.free}</span>
        </p>
      </div>
    </div>
  );
}

// When the stay begins and ends. `ready`: it is night, and the room is for right now.
export function Stay({ from, to, ready }: { from: string; to: string; ready: boolean }) {
  const { checkIn, checkOut } = useSite().start.house;
  return (
    <div class="stay num">
      <span>
        <span class="soft small">{texts.search.checkIn}</span>
        <b>{sayDay(from)}</b>
        <span class="soft small">{ready ? say.ready : say.from(checkIn)}</span>
      </span>
      <span>
        <span class="soft small">{texts.search.checkOut}</span>
        <b>{sayDay(to)}</b>
        <span class="soft small">{say.until(checkOut)}</span>
      </span>
    </div>
  );
}
