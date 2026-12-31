// What a visitor of the software page can try: a guest's phone and the front desk beside it, with the looks
// and the words of the two apps. Everybody in here is made up, and nothing leaves this page.
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { rupees } from "../say.ts";
import { texts } from "../texts.ts";
import { Icon } from "./icon.tsx";
import { Photo } from "./photo.tsx";

const say = texts.software.play;

const MINUTE = 60_000;
const clock = (at: number) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase().replace(/\s/, "\u00a0");

// ---- What all of them share

// Something that happens a little later. A newer one takes its place, and leaving the page ends it.
function useLater() {
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (wait: number, then: () => void) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(then, wait);
  };
}

// On a phone the front desk stands under the guest: what is new comes into view, and nothing moves when it
// can be seen already. The button that was tapped is often gone by then, so the keyboard goes on from here.
function useNews(isNew: unknown) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current || !isNew || !box.current) {
      first.current = false;
      return;
    }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.current.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    if (document.activeElement === document.body) (box.current.querySelector<HTMLElement>(".nudge") ?? box.current).focus({ preventScroll: true });
  }, [isNew]);
  return box;
}

// The bell of the front desk: two notes, twice. Silent until the visitor switches it on.
const NOTES = [
  [880, 0],
  [1175, 0.18],
  [880, 0.7],
  [1175, 0.88],
];
let audio: AudioContext | null = null;
function chime() {
  audio ??= window.AudioContext ? new AudioContext() : null;
  if (!audio) return;
  audio.resume();
  for (const [pitch, after] of NOTES) {
    const start = audio.currentTime + after;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.type = "triangle";
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.35, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(start + 0.5);
  }
}

export type Bell = { on: boolean; turn: (on: boolean) => void };
export function useBell(): Bell {
  const [on, set] = useState(false);
  const turn = (next: boolean) => {
    set(next);
    if (next) chime();
  };
  return { on, turn };
}

const Who = ({ name, tip }: { name: string; tip?: string | false }) => (
  <p class="who">
    {name}
    {tip && <b key={tip}>{tip}</b>}
  </p>
);

type SideProps = { tip?: string | false; children: ComponentChildren };

const Guest = ({ tip, children }: SideProps) => (
  <div class="guest" role="group" aria-label={say.guest}>
    <Who name={say.guest} tip={tip} />
    <div class="hand">
      <div class="glass">{children}</div>
    </div>
  </div>
);

const Desk = ({ tip, bell, children }: SideProps & { bell?: Bell }) => (
  <div class="desk" role="group" aria-label={say.desk}>
    <div class="over-desk">
      <Who name={say.desk} tip={tip} />
      {bell && (
        <button class="bell" type="button" aria-pressed={bell.on} onClick={() => bell.turn(!bell.on)}>
          <Icon name={bell.on ? "sound" : "quiet"} size={18} />
          {say.sound}
        </button>
      )}
    </div>
    <div class="screen">{children}</div>
  </div>
);

const Top = ({ children }: { children: string }) => (
  <div class="g-top">
    <b>{children}</b>
    <span class="g-room">{say.room}</span>
  </div>
);

// How far an order or a request is: three bars.
const Steps = ({ names, at, time }: { names: string[]; at: number; time?: string }) => (
  <ol class="g-steps">
    {names.map((name, nr) => (
      <li key={name} class={nr <= at ? "on" : undefined} aria-current={nr === at ? "step" : undefined}>
        {name}
        {nr === 0 && time && <small>{time}</small>}
      </li>
    ))}
  </ol>
);

const Line = ({ left, right, class: kind }: { left: ComponentChildren; right: string; class?: string }) => (
  <p class={kind ? `line ${kind}` : "line"}>
    <span>{left}</span>
    <span>{right}</span>
  </p>
);

// The green mark for food without meat.
const Veg = () => <i class="veg" />;

// ---- 1. A guest orders, the front desk accepts

type Order = { at: "menu" | "sent" | "rings" | "made" | "done" | "no"; snack: number; since: number };
const CHAI = 50; // free with the first order
const TAX = 0.05;
const taxOn = (price: number) => Math.round(price * TAX);

export function TryOrder({ bell }: { bell: Bell }) {
  const { order: words, tips } = say;
  const [{ at, snack, since }, set] = useState<Order>({ at: "menu", snack: 1, since: 0 });
  const later = useLater();
  const popup = useNews(at === "rings");
  const status = useNews(at === "made" || at === "no");
  const go = (next: Order["at"]) => set((order) => ({ ...order, at: next }));

  const order = (nr: number) => {
    set({ at: "sent", snack: nr, since: Date.now() });
    later(620, () => {
      go("rings");
      if (bell.on) chime();
    });
  };
  const accept = () => {
    go("made");
    later(3200, () => go("done"));
  };

  const { photo, name, price } = words.snacks[snack];
  const gst = taxOn(price) + taxOn(CHAI);
  const saved = CHAI + taxOn(CHAI);
  const total = rupees(price + CHAI + gst - saved);
  const step = at === "done" ? 2 : at === "made" ? 1 : 0;

  return (
    <div class="stage first">
      <Guest tip={at === "menu" && tips.snack}>
        {at === "menu" ? (
          <div class="g-page">
            <div class="g-top">
              <b>
                {words.hello}
                <small>{words.open}</small>
              </b>
              <span class="g-room">{say.room}</span>
            </div>
            <div class="g-offer">
              <Tag />
              <p>
                <b>{words.offer}</b>
                {words.pick}
              </p>
              <div class="g-snacks">
                {words.snacks.map((one, nr) => (
                  <button key={one.name} type="button" class={nr === 1 ? "nudge" : undefined} onClick={() => order(nr)}>
                    <span class="g-dish">
                      <Photo name={one.photo} alt="" sizes="110px" first />
                      <Photo name="dish-chai" alt="" sizes="60px" class="g-chai" first />
                      <Veg />
                    </span>
                    <span class="g-name">{one.name}</span>{" "}
                    <span class="g-price">{rupees(one.price)}</span>{" "}
                    <span class="unseen">{words.withGift}</span>
                  </button>
                ))}
              </div>
            </div>
            <div class="g-groups" aria-hidden="true">
              {words.groups.map((group) => (
                <span key={group}>{group}</span>
              ))}
            </div>
            {words.snacks.map((one) => (
              <div class="g-list" key={one.name} aria-hidden="true">
                <p>
                  <Veg />
                  <b>{one.name}</b>
                  <span>{rupees(one.price)}</span>
                </p>
                <Photo name={one.photo} alt="" sizes="110px" />
              </div>
            ))}
          </div>
        ) : (
          <div class="g-page grey soft-in" key="order">
            <Top>{words.title}</Top>
            {at === "no" ? (
              <div class="g-card" ref={status} tabIndex={-1} role="status">
                <h3>{words.no}</h3>
                <p>{words.noText}</p>
                <button class="g-btn" type="button" onClick={() => go("menu")}>
                  {words.menu}
                </button>
              </div>
            ) : (
              <>
                <div class="g-card" ref={status} tabIndex={-1}>
                  <div class="g-when" role="status">
                    <p>
                      {at === "done" ? words.done : words.about}
                      <b>{at === "done" ? words.enjoy : clock(since + 30 * MINUTE)}</b>
                    </p>
                    <span class="g-plates">
                      <Photo name={photo} alt="" sizes="60px" />
                      <Photo name="dish-chai" alt="" sizes="60px" />
                    </span>
                  </div>
                  <Steps names={words.steps} at={step} time={clock(since)} />
                  {at === "done" ? (
                    <button class="g-btn" type="button" onClick={() => go("menu")}>
                      {words.again}
                    </button>
                  ) : (
                    <p role="status">{at === "made" ? words.made : words.waits}</p>
                  )}
                </div>
                <div class="g-card g-bill">
                  <Line left={`${name} × 1`} right={rupees(price)} />
                  <Line left={`${words.gift} × 1`} right={rupees(CHAI)} />
                  <Line left={words.gst} right={rupees(gst)} />
                  <Line left={words.offer} right={`−${rupees(saved)}`} class="saved" />
                  <Line left={words.total} right={total} class="sum" />
                  <small>{words.pay}</small>
                </div>
              </>
            )}
          </div>
        )}
      </Guest>

      {at === "sent" && (
        <span class={`fly n${snack}`} aria-hidden="true">
          <Photo name={photo} alt="" sizes="110px" />
        </span>
      )}

      <Desk tip={at === "rings" && tips.accept} bell={bell}>
        <Photo name="sw-rooms" alt="" sizes="(min-width: 760px) 900px, 1px" class="board only-wide" />
        <Photo name="sw-board" alt="" sizes="(min-width: 760px) 1px, 440px" class="board only-phone" />
        {at === "rings" && (
          <div class="veil">
            <div class="pop" ref={popup} tabIndex={-1} role="group" aria-label={words.alert}>
              <h3>
                <Icon name="ring" size={22} />
                {words.alert}
              </h3>
              <div class="slip">
                <p class="slip-top">
                  {words.nr} <b>{say.number}</b>
                  <span>{words.by(say.name)}</span>
                </p>
                <Line left={<><Veg />{`1 x ${words.gift}`}</>} right={rupees(CHAI)} />
                <Line left={<><Veg />{`1 x ${name}`}</>} right={rupees(price)} />
                <hr />
                <Line left={words.gst} right={rupees(gst)} />
                <Line left={words.offerLine} right={`−${rupees(saved)}`} />
                <Line left={words.bill} right={total} />
              </div>
              <p class="acts">
                <button class="no" type="button" onClick={() => go("no")}>
                  {words.reject}
                </button>
                <button class="yes nudge" type="button" onClick={accept}>
                  {say.accept}
                </button>
              </p>
            </div>
          </div>
        )}
        {(at === "made" || at === "no") && (
          <p class="toast" role="status">
            {at === "made" ? words.accepted : words.rejected}
          </p>
        )}
      </Desk>
    </div>
  );
}

// ---- 2. A guest needs something for the room

type Ask = { nr: number; what: number; since: number; step: number; gone?: boolean };

export function TryRequests({ bell }: { bell: Bell }) {
  const { requests: words, tips } = say;
  const [asks, setAsks] = useState<Ask[]>([]); // the newest first
  const [last, setLast] = useState(0);
  const count = useRef(0);
  const list = useNews(asks.length > 0 && asks[0].step === 0 && asks[0].nr);
  const change = (nr: number, to: Partial<Ask>) => setAsks((all) => all.map((one) => (one.nr === nr ? { ...one, ...to } : one)));

  const open = asks.filter((one) => !one.gone);
  const ask = (what: number) => {
    const waits = open.find((one) => one.what === what && one.step < 2);
    if (waits) return setLast(waits.nr);
    count.current += 1;
    const next = { nr: count.current, what, since: Date.now(), step: 0 };
    setAsks((all) => [next, ...all.filter((one) => !one.gone)]);
    setLast(next.nr);
    if (bell.on) chime();
  };
  const move = (nr: number, step: number) => {
    change(nr, { step });
    setLast(nr);
  };
  const shown = asks.find((one) => one.nr === last);

  return (
    <div class="stage">
      <Guest tip={open.length === 0 && tips.ask}>
        <div class="g-page">
          <Top>{words.title}</Top>
          <p class="g-group">
            <b>{words.group}</b>
            <span>{words.free}</span>
          </p>
          <div class="g-tiles">
            {words.all.map(([icon, name], what) => {
              const waits = open.find((one) => one.what === what && one.step < 2);
              return (
                <button key={name} type="button" class={what === 0 && !asks.length ? "nudge" : waits && "on"} onClick={() => ask(what)}>
                  <Service name={icon} />
                  {name}
                </button>
              );
            })}
          </div>
          {shown ? (
            <div class="g-card g-state soft-in" key={shown.nr} role="status">
              <p>
                <b>{words.all[shown.what][1]}</b>
                <span>{words.steps[shown.step]}</span>
              </p>
              <span class={`bars at${shown.step}`} />
              {shown.step < 2 && <p>{shown.step ? words.busy : words.rings}</p>}
            </div>
          ) : (
            <div class="g-cars" aria-hidden="true">
              <p class="g-group">
                <b>{words.cars}</b>
              </p>
              {words.car.map(([name, price]) => (
                <div class="g-list" key={name}>
                  <p>
                    <b>{name}</b>
                    <span>{rupees(price)}</span>
                  </p>
                  <i>{words.book}</i>
                </div>
              ))}
            </div>
          )}
        </div>
      </Guest>
      <Desk tip={open.some((one) => one.step === 0) && tips.accept} bell={bell}>
        <div class="d-page">
          <h3>
            {words.list}
            <span>{open.length}</span>
          </h3>
          {open.length === 0 && <p class="d-none">{words.none}</p>}
          <div class="d-list" ref={list} tabIndex={-1}>
            {open.map((one) => (
              <Request key={one.nr} ask={one} onStep={(step) => move(one.nr, step)} onGone={() => change(one.nr, { gone: true })} />
            ))}
          </div>
        </div>
      </Desk>
    </div>
  );
}

function Request({ ask: { what, since, step }, onStep, onGone }: { ask: Ask; onStep: (step: number) => void; onGone: () => void }) {
  const { requests: words } = say;
  useEffect(() => {
    if (step < 2) return;
    const timer = setTimeout(onGone, 1500);
    return () => clearTimeout(timer);
  }, [step]);
  return (
    <div class={step === 2 ? "d-card drop over" : "d-card drop"}>
      <p class="d-who">
        <i class="d-room">{say.number}</i>
        <span>
          <b>{words.all[what][1]}</b>
          {say.name}
        </span>
      </p>
      {step === 0 && (
        <p class="d-wait">
          <b>{words.waits}</b>
          {words.sent(clock(since))}
        </p>
      )}
      {step === 2 ? (
        <p class="d-done">
          <Icon name="check" size={20} />
          {words.over}
        </p>
      ) : (
        <button class={step === 0 ? "d-btn nudge" : "d-btn"} type="button" onClick={() => onStep(step + 1)}>
          {step ? words.done : say.accept}
        </button>
      )}
    </div>
  );
}

// ---- 3. The messages of one arrival

// *Bold*, as in WhatsApp.
const bold = (text: string) => text.split(/\*([^*\n]+)\*/).map((part, nr) => (nr % 2 ? <b key={nr}>{part}</b> : part));

// The welcome is with the guest since yesterday. 0 the driver's details can go out, 1 the guest checks in,
// 2 the ID is here, 3 arrived, 4 the last message is out.
export function TryMessages() {
  const { messages: words, tips } = say;
  const [at, setAt] = useState(0);
  const chat = useRef<HTMLDivElement>(null);
  const phone = useNews(at === 1);
  const desk = useNews(at === 2);
  const sent = at === 0 ? 1 : at < 4 ? 2 : 3;
  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [at]);
  const next = at < 3 ? 1 : 2; // the message the front desk sees
  const ready = at === 0 || at === 3;
  return (
    <div class="stage">
      <Guest tip={at === 1 && tips.checkIn}>
        <div class="w-top">
          <i>{words.house[0]}</i>
          <p>
            <b>{words.house}</b>
            {words.kind}
          </p>
        </div>
        <div class="w-chat" ref={chat}>
          {words.sent.slice(0, sent).map(({ day, text, time, button }, nr) => (
            <div key={nr} class="w-message" ref={nr === 1 ? phone : undefined} tabIndex={-1}>
              {day && <small class="w-day">{day}</small>}
              <div class={nr ? "w-bubble drop" : "w-bubble"} role={nr && nr === sent - 1 ? "status" : undefined}>
                {text.split("\n\n").map((part) => (
                  <p key={part}>{bold(part)}</p>
                ))}
                <small>{time}</small>
                {button &&
                  (nr === 1 && at === 1 ? (
                    <button class="nudge" type="button" onClick={() => setAt(2)}>
                      {button}
                    </button>
                  ) : (
                    <span>{button}</span>
                  ))}
              </div>
            </div>
          ))}
        </div>
        {at === 2 && (
          <div class="g-green soft-in" role="status">
            <Icon name="check" size={44} />
            <b>{words.checkedIn}</b>
            {words.checkedInText}
          </div>
        )}
      </Guest>
      <Desk tip={ready ? tips.send : at === 2 && tips.arrived}>
        <div class="d-page">
          <h3>{texts.software.whole.pages.arrivals.tab}</h3>
          <div class="d-guest" ref={desk} tabIndex={-1}>
            <div class="d-strip">
              <p>
                <b>{words.guest}</b>
                {words.company}
                <br />
                {words.car}
              </p>
              <p>
                <b>{words.arrives}</b>
                {words.room}
              </p>
            </div>
            <div class={ready ? "d-strip due" : "d-strip"}>
              <p key={`${next}${ready}`} class={at ? "soft-in" : undefined}>
                <b>{words.sent[next].name}</b>
                {ready ? words.ready : words.sentAt(words.sent[next].time)}
              </p>
              {ready && (
                <button class="d-blue nudge" type="button" onClick={() => setAt(at + 1)}>
                  {say.send}
                </button>
              )}
            </div>
            <div class="d-strip">
              {at < 2 ? (
                <p>{words.notYet}</p>
              ) : (
                <>
                  <p class="d-good soft-in">
                    {words.id}
                    <Icon name="eye" size={20} />
                  </p>
                  {at === 2 ? (
                    <button class="d-blue nudge" type="button" onClick={() => setAt(3)}>
                      {words.arrived}
                    </button>
                  ) : (
                    <p class="d-good">{words.arrived}</p>
                  )}
                </>
              )}
            </div>
          </div>
          {at === 4 && (
            <button class="d-again soft-in" type="button" onClick={() => setAt(0)}>
              <Icon name="again" size={18} />
              {words.again}
            </button>
          )}
        </div>
      </Desk>
    </div>
  );
}

// ---- 4. How a guest liked it

export function TryRating() {
  const { ratings: words, order, tips } = say;
  const [stars, setStars] = useState(0);
  const [done, setDone] = useState(false);
  const card = useNews(stars);
  const isLow = stars > 0 && stars < 4;
  const rate = (count: number) => {
    setStars(count);
    setDone(false);
  };
  return (
    <div class="stage">
      <Guest tip={!stars && tips.stars}>
        <div class="g-page grey">
          <Top>{order.title}</Top>
          <div class="g-card">
            <div class="g-when">
              <p>
                {order.done}
                <b>{order.enjoy}</b>
              </p>
              <span class="g-plates">
                <Photo name="dish-pakora" alt="" sizes="60px" />
                <Photo name="dish-chai" alt="" sizes="60px" />
              </span>
            </div>
            <Steps names={order.steps} at={2} />
          </div>
          <div class="g-card">
            <h3>
              <span role="status">{stars ? words.thanks : words.how}</span>
            </h3>
            <div class="g-stars">
              {[1, 2, 3, 4, 5].map((count) => (
                <button key={count} type="button" class={[count <= stars && "on", count === 2 && !stars && "nudge"].filter(Boolean).join(" ") || undefined} aria-label={words.star(count)} aria-pressed={count <= stars} onClick={() => rate(count)}>
                  <Star full={count <= stars} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </Guest>
      <Desk>
        <div class="d-page">
          <h3>
            {words.title}
            {isLow && !done && <em class="soft-in">{words.open}</em>}
          </h3>
          {stars > 0 && (
            <div class="d-card drop" key={stars} ref={card} tabIndex={-1} role="status">
              <Rated name={say.name} about={words.about} stars={stars} />
              {isLow && (
                <p class="d-call">
                  <b>
                    <Icon name="phone" size={17} />
                    {say.phone}
                  </b>
                  {done ? (
                    <span class="d-good">
                      <Icon name="check" size={18} />
                      {words.done}
                    </span>
                  ) : (
                    <button type="button" onClick={() => setDone(true)}>
                      {words.mark}
                    </button>
                  )}
                </p>
              )}
            </div>
          )}
          <div class="d-card">
            <Rated {...words.before} />
          </div>
        </div>
      </Desk>
    </div>
  );
}

const Rated = ({ name, about, stars }: { name: string; about: string; stars: number }) => (
  <div class="d-rated">
    <p>
      <b>{name}</b>
      {about}
    </p>
    <span class={stars < 4 ? "low" : undefined}>
      {stars}
      <Star full />
    </span>
  </div>
);

// ---- The small filled pictures of the guest app (Material Icons, Apache licence 2.0)

const SHAPES: Record<string, string> = {
  tag: "m21.41 11.58-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42M5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7",
  star: "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  "star-line": "m22 9.24-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28z",
  towel: "M7.6 2.6h9.2a3.6 3.6 0 0 0-1.6 3V21.4H4V6.2a3.6 3.6 0 0 1 3.6-3.6zM4 15h11.2v1.5H4zM4 17.7h11.2v1.5H4zM18.4 3.6a2 2 0 0 1 2 2V14h-3.6V5.4a1.7 1.7 0 0 1 1.6-1.8z",
  cleaning: "M16 11h-1V3c0-1.1-.9-2-2-2h-2c-1.1 0-2 .9-2 2v8H8c-2.76 0-5 2.24-5 5v7h18v-7c0-2.76-2.24-5-5-5m3 10h-2v-3c0-.55-.45-1-1-1s-1 .45-1 1v3h-2v-3c0-.55-.45-1-1-1s-1 .45-1 1v3H9v-3c0-.55-.45-1-1-1s-1 .45-1 1v3H5v-5c0-1.65 1.35-3 3-3h8c1.65 0 3 1.35 3 3z",
  soap: "m9.12 5-7.18 6.79c-.6.56-.94 1.35-.94 2.18V20c0 1.66 1.34 3 3 3h13.75c.69 0 1.25-.56 1.25-1.25s-.56-1.25-1.25-1.25H12v-1h7.75c.69 0 1.25-.56 1.25-1.25S20.44 17 19.75 17H12v-1h8.75c.69 0 1.25-.56 1.25-1.25s-.56-1.25-1.25-1.25H12v-1h6.75c.69 0 1.25-.56 1.25-1.25S19.44 10 18.75 10H8.86c.64-1.11 1.48-2.58 1.49-2.61.09-.16.14-.33.14-.53 0-.26-.09-.5-.26-.7C10.22 6.12 9.12 5 9.12 5M14 6.25c.41 0 .75.34.75.75s-.34.75-.75.75-.75-.34-.75-.75.34-.75.75-.75m0-1.5c-1.24 0-2.25 1.01-2.25 2.25S12.76 9.25 14 9.25 16.25 8.24 16.25 7 15.24 4.75 14 4.75m5.75.75c.28 0 .5.22.5.5s-.22.5-.5.5-.5-.22-.5-.5.22-.5.5-.5m0-1.5c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2M16.5 1c-.83 0-1.5.67-1.5 1.5S15.67 4 16.5 4 18 3.33 18 2.5 17.33 1 16.5 1",
  bed: "M21 10.78V8c0-1.65-1.35-3-3-3h-4c-.77 0-1.47.3-2 .78-.53-.48-1.23-.78-2-.78H6C4.35 5 3 6.35 3 8v2.78c-.61.55-1 1.34-1 2.22v6h2v-2h16v2h2v-6c0-.88-.39-1.67-1-2.22M14 7h4c.55 0 1 .45 1 1v2h-6V8c0-.55.45-1 1-1M5 8c0-.55.45-1 1-1h4c.55 0 1 .45 1 1v2H5z",
  repair: "m22.7 19-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4",
  alarm: "m22 5.72-4.6-3.86-1.29 1.53 4.6 3.86zM7.88 3.39 6.6 1.86 2 5.71l1.29 1.53zM12.5 8H11v6l4.75 2.85.75-1.23-4-2.37zM12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9c4.97 0 9-4.03 9-9s-4.03-9-9-9m0 16c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7",
};

const Shape = ({ name, size }: { name: string; size: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path fill-rule="evenodd" d={SHAPES[name]} />
  </svg>
);
const Tag = () => <Shape name="tag" size={24} />;
const Star = ({ full }: { full?: boolean }) => <Shape name={full ? "star" : "star-line"} size={34} />;
const Service = ({ name }: { name: string }) => <Shape name={name} size={28} />;
