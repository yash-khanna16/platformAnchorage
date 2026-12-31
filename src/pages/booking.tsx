import { useEffect, useRef, useState } from "preact/hooks";
import { api, Trouble } from "../api.ts";
import { checkCode, cleanCode } from "../check.ts";
import { Broken, Call, Note, Send, Waiting } from "../parts/bits.tsx";
import { Failed, Field, Input, useForm, useOnce } from "../parts/form.tsx";
import { Icon } from "../parts/icon.tsx";
import { Layer, open } from "../parts/layer.tsx";
import { Photo } from "../parts/photo.tsx";
import { closeLayer, go } from "../router.ts";
import { addDays, greeted, nightsBetween, rupees, sayRange } from "../say.ts";
import { NOTHING } from "../search.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { track } from "../track.ts";
import type { Booking, House } from "../types.ts";
import { Stay } from "./book.tsx";
import { people } from "./rooms.tsx";

const { booking: say } = texts;

// The link in the email carries the code and a key behind the #, which never reaches our server's
// log or anybody else.
export function YourBooking() {
  const { place, ready, booking, setBooking } = useSite();
  const [, code, key] = /^#([a-z\d]{5})\.([\w-]{10,60})$/i.exec(place.hash) ?? [];
  const [state, setState] = useState<"" | "lost" | "broken">("");
  const [tries, setTries] = useState(0);
  const known = booking?.key === key ? booking : null;
  useEffect(() => {
    if (!code) return;
    let current = true;
    api.open(code.toUpperCase(), key).then(
      (answer) => {
        if (!current) return;
        if (answer.ok) setBooking(answer.booking);
        setState(answer.ok ? "" : "lost");
      },
      (trouble: Trouble) => current && setState(trouble.kind === "said" ? "lost" : "broken")
    );
    return () => void (current = false);
  }, [place.hash, tries]);

  if (!ready || (code && !known && !state)) return <Loading />;
  if (known) return <Ticket booking={known} />;
  if (code && state === "broken") {
    const again = () => (setState(""), setTries(tries + 1));
    return (
      <main class="wrap page">
        <Broken title={say.broken} text={say.brokenText} again={again} />
      </main>
    );
  }
  return <Find cut={place.hash.length > 1} />;
}

const Loading = () => (
  <main class="wrap page">
    <Waiting label={say.loading}>
      <div class="cols">
        <div>
          <div class="wait line tall" />
          <div class="wait sheet-shape" />
        </div>
      </div>
    </Waiting>
  </main>
);

// ---- With the code and the mobile number. `cut`: a link brought the guest here that opens nothing.

function Find({ cut }: { cut: boolean }) {
  const { setBooking } = useSite();
  const [busy, once] = useOnce();
  const [problem, setProblem] = useState<{ lost?: boolean; minutes?: number; trouble?: Trouble } | null>(null);
  const form = useForm(
    "find",
    { code: "", mobile: "" },
    { code: checkCode, mobile: (value) => (value.replace(/\D/g, "").length < 6 ? texts.wrong.phone : "") }
  );
  const find = async () => {
    const typed = form.passes();
    if (!typed) return;
    setProblem(null);
    try {
      const answer = await api.find(cleanCode(typed.code), typed.mobile);
      if (answer.ok) {
        setBooking(answer.booking);
        go(`/booking#${answer.booking.code}.${answer.booking.key}`, { replace: true });
      } else setProblem(answer.reason === "wait" ? { minutes: answer.minutes } : { lost: true });
    } catch (error) {
      setProblem({ trouble: error as Trouble });
    }
  };
  const send = (event: Event) => {
    event.preventDefault();
    once(find);
  };
  return (
    <main class="wrap page">
      <div class="narrow">
        <h1 tabIndex={-1}>{say.title}</h1>
        <form class="form" action="/booking" noValidate onSubmit={send}>
          {cut && !problem && <Note title={say.oldLink} calm>{say.oldLinkText}</Note>}
          {problem?.lost && <Note title={say.lost}>{say.lostText}</Note>}
          <Failed trouble={problem?.trouble} minutes={problem?.minutes} />
          <Field id="code" label={say.code} wrong={form.wrong("code")}>
            <Input form={form} id="code" autocomplete="off" autocapitalize="characters" spellcheck={false} maxLength={12} numbers />
          </Field>
          <Field id="mobile" label={say.phone} wrong={form.wrong("mobile")}>
            <Input form={form} id="mobile" type="tel" inputMode="tel" autocomplete="tel" maxLength={24} numbers />
          </Field>
          <Send busy={busy} busyText={say.busy}>
            {say.button}
          </Send>
        </form>
        <Call>{say.noCode}</Call>
      </div>
    </main>
  );
}

// ---- The booking

function Ticket({ booking }: { booking: Booking }) {
  const { start, fresh, setBooking, setDraft } = useSite();
  const { state, code, from, to } = booking;
  const { where } = start.house.site;
  const photo = start.types.find(({ id }) => id === booking.type)?.photos[0];
  const coming = state === "confirmed";
  const here = coming || state === "inside";
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(state);
  // What has become of the booking is said at the top.
  useEffect(() => {
    if (shown.current === state) return;
    shown.current = state;
    scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [state]);
  return (
    <main class="wrap page">
      <div class="cols">
        <div>
          <div class="done">
            <h1 tabIndex={-1} ref={heading}>{say.states[state](greeted(booking.name))}</h1>
            {coming && fresh && <p class="soft">{say.sent(booking.email)}</p>}
            {state === "cancelled" && <p class="soft">{say.nothingToPay}</p>}
          </div>
          <div class="ticket">
            <div class="in">
              <p class="soft small">{say.code}</p>
              <p class="code num">{code}</p>
              <h2>{texts.rooms.room(booking.typeName)}</h2>
              <p class="soft">{people(booking)}</p>
              <Stay from={from} to={to} ready={coming && from < start.today} />
              {coming && booking.pickUp && (
                <p class="ride">
                  <Icon name="car" size={22} />
                  <span>
                    {say.pickUp(booking.pickUp.name, rupees(booking.pickUp.price))}
                    <small>{texts.book.pickUpNote(booking.pickUp.note)}</small>
                  </span>
                </p>
              )}
            </div>
            {coming && (
              <div class="due num">
                <span>{say.toPay}</span>
                <b>{rupees(booking.total)}</b>
              </div>
            )}
          </div>
          {here && (
            <>
              <div class="trio">
                {where && (
                  <a href={where.map}>
                    <Icon name="pin" size={22} />
                    {texts.menu.directions}
                  </a>
                )}
                {coming && (
                  <a href={calendarLink(booking, start.house)}>
                    <Icon name="calendar-plus" size={22} />
                    {say.calendar}
                  </a>
                )}
                <Call class="" icon={22}>
                  {say.call}
                </Call>
              </div>
              {coming && <p class="bring">{say.bring}</p>}
              {coming && (
                <button class="link" type="button" onClick={() => open("cancel")}>
                  {say.cancel}
                </button>
              )}
              {state === "inside" && <p class="soft bring">{say.change}</p>}
            </>
          )}
          {!here && (
            <a class="btn again" href="/" onClick={() => (setDraft(NOTHING), setBooking(null))}>
              {say.again}
            </a>
          )}
        </div>
        {photo && (
          <div class="only-wide">
            <Photo name={photo} alt={texts.rooms.room(booking.typeName)} sizes="460px" class="tall" />
          </div>
        )}
      </div>
    </main>
  );
}

export function Cancel({ booking }: { booking: Booking }) {
  const { start, setBooking } = useSite();
  const [busy, once] = useOnce();
  const [failed, setFailed] = useState(false);
  const cancel = async () => {
    setFailed(false);
    try {
      const answer = await api.cancel(booking.code, booking.key);
      if (answer.ok) track("booking_cancelled", { days_ahead: nightsBetween(start.today, booking.from) });
      // Meanwhile they have arrived, or the desk has taken the booking away.
      const now = answer.ok ? answer : await api.open(booking.code, booking.key);
      closeLayer();
      if (now.ok) setBooking(now.booking);
    } catch {
      setFailed(true);
    }
  };
  return (
    <Layer label={say.ask} kind="box">
      <div class="head">
        <h2>{say.ask}</h2>
      </div>
      <div class="body">
        <p class="soft">
          {texts.rooms.room(booking.typeName)}, {sayRange(booking.from, booking.to)}. {say.nothingToPay}
        </p>
        {failed && <Note title={texts.trouble.down} acts={<Call>{texts.trouble.call}</Call>}>{texts.trouble.downText}</Note>}
        <div class="stack">
          <button class={busy ? "btn red full busy" : "btn red full"} type="button" onClick={() => once(cancel)} aria-disabled={busy}>
            {busy && <span class="spin" aria-hidden="true" />}
            {busy ? say.cancelling : say.cancel}
          </button>
          <button class="btn line full" type="button" data-first onClick={closeLayer}>
            {say.keep}
          </button>
        </div>
      </div>
    </Layer>
  );
}

// A file for the calendar of an iPhone, iPad or Mac, Google's calendar for everybody else. A page that
// opens inside another app on an iPhone can't pass on a file. It doesn't call itself Safari.
function calendarLink({ code, from, to }: Booking, { name, address, phone, checkIn, checkOut }: House): string {
  if (/(iPhone|iPad|Macintosh).*Safari\//.test(navigator.userAgent)) return `/stay.ics?in=${from}&out=${to}&code=${code}`;
  const day = (value: string) => value.replace(/-/g, "");
  const values = {
    action: "TEMPLATE",
    text: name,
    dates: `${day(from)}/${day(addDays(to, 1))}`,
    location: address,
    details: say.calendarText(checkIn, checkOut, code, phone),
  };
  return `https://calendar.google.com/calendar/render?${new URLSearchParams(values)}`;
}
