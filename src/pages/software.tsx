// The page about the software behind the guesthouse, for other guesthouses: what it brings their owners,
// and what they can try. For something new: its words in texts.ts and its picture in the folder "software".
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { checkName, checkRooms, checkSomething, clean, fullPhone } from "../check.ts";
import { Call, Flag, Parts, Send } from "../parts/bits.tsx";
import { Failed, Field, Input, useForm, Wrong } from "../parts/form.tsx";
import { Icon } from "../parts/icon.tsx";
import { Photo } from "../parts/photo.tsx";
import { TryMessages, TryOrder, TryRating, TryRequests, useBell } from "../parts/play.tsx";
import { greeted, phoneText } from "../say.ts";
import { useSite } from "../site.ts";
import css from "../styles/software.css";
import { texts } from "../texts.ts";
import { seeParts } from "../track.ts";
import { useRequest } from "./companies.tsx";

const { software: say } = texts;

// Stays in view, so the way back to the guesthouse is always there. The looks of this page come with it,
// so that the pages of the guesthouse stay small.
export function SoftwareTop() {
  const { name } = useSite().start.house;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <header class="ware-bar">
        <div class="wrap">
          <a class="back" href="/" aria-label={say.back(name)}>
            <Icon name="left" size={20} />
            <span class="word">{name}</span>
          </a>
          <a class="demo" href="#demo">
            {say.demo}
          </a>
        </div>
      </header>
    </>
  );
}

export function SoftwareFoot() {
  const { name, address } = useSite().start.house;
  return (
    <footer class="foot">
      <div class="wrap">
        <div>
          <span class="word">{say.name}</span>
          <p>
            {say.madeAt(name)}
            <br />
            <Parts text={address} />
          </p>
        </div>
        <ul>
          <li>
            <a href="/">{say.guestHouse}</a>
          </li>
          <li>
            <a href="/contact">{texts.menu.contact}</a>
          </li>
          <li>
            <a href="/terms">{texts.menu.terms}</a>
          </li>
          <li>
            <a href="/privacy">{texts.menu.privacy}</a>
          </li>
          <li>
            <a href="/admin/login">{texts.menu.staff}</a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

const EARNS = [
  ["offers", "sw-teatime"],
  ["cars", "sw-rides"],
  ["website", "sw-site"],
] as const;

// `data-part`: what a part is called in the count of visits.
export function Software() {
  const bell = useBell();
  const { name, site } = useSite().start.house;
  const page = useRef<HTMLElement>(null);
  const cards = useRef<HTMLUListElement>(null);
  const [slides, setSlides] = useState(false); // on a phone the cards stand side by side, also for the arrow keys
  useEffect(() => {
    setSlides((cards.current?.scrollWidth ?? 0) > (cards.current?.clientWidth ?? 0));
    return seeParts(page.current as HTMLElement);
  }, []);
  return (
    <main class="ware" ref={page}>
      <section class="lead" data-part="Orders">
        <div class="wrap">
          <p class="mark">
            <Flag />
            <span class="word">{say.name}</span>
          </p>
          <h1 tabIndex={-1}>{say.lead}</h1>
          <p>{say.leadText}</p>
          <TryOrder bell={bell} />
        </div>
      </section>

      <section class="wrap" data-part="Earnings">
        <ul class="earns" ref={cards} tabIndex={slides ? 0 : undefined}>
          {EARNS.map(([what, photo]) => (
            <li key={what}>
              <Photo name={photo} alt={say.earns[what].picture} sizes="(min-width: 760px) 346px, 290px" />
              <h2>{say.earns[what].title}</h2>
              <p>{say.earns[what].text}</p>
            </li>
          ))}
        </ul>
      </section>

      <Trial name="requests">
        <TryRequests bell={bell} />
      </Trial>
      <Trial name="messages">
        <TryMessages />
      </Trial>
      <Trial name="ratings">
        <TryRating />
      </Trial>

      <Whole />

      <section class="own" data-part="Our house">
        <Photo name={site.cover.photo} alt="" sizes="100vw" />
        <div class="wrap">
          <h2>{say.own.title}</h2>
          <p>{say.own.text(name)}</p>
          <a class="btn" href="/">
            {say.own.link}
          </a>
        </div>
      </section>

      <section class="ask" id="demo" data-part="Demo form">
        <div class="wrap">
          <Demo />
        </div>
      </section>
    </main>
  );
}

const PARTS = { requests: "Room service", messages: "WhatsApp", ratings: "Ratings" };
const Trial = ({ name, children }: { name: "requests" | "messages" | "ratings"; children: ComponentChildren }) => (
  <section class={`trial ${name}`} data-part={PARTS[name]}>
    <div class="wrap">
      <div>
        <h2>{say[name].title}</h2>
        <p>{say[name].text}</p>
      </div>
      {children}
    </div>
  </section>
);

// The screens of the staff, one after the other: on a computer with a phone in front of it.
type Page = keyof typeof say.whole.pages;
const PAGES = Object.keys(say.whole.pages) as Page[];
function Whole() {
  const { title, text, pages } = say.whole;
  const [open, setOpen] = useState<Page>(PAGES[0]);
  const tabs = useRef<HTMLDivElement>(null);
  const turn = (event: KeyboardEvent) => {
    const at = PAGES.indexOf(open);
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1 + PAGES.length, Home: 0, End: PAGES.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setOpen(PAGES[next % PAGES.length]);
    tabs.current?.querySelectorAll("button")[next % PAGES.length].focus();
  };
  const page = pages[open];
  return (
    <section class="wrap whole" data-part="Screens">
      <h2>{title}</h2>
      <p>{text}</p>
      <div class="tabs" role="tablist" aria-label={title} ref={tabs} onKeyDown={turn}>
        {PAGES.map((name) => (
          <button key={name} id={`tab-${name}`} type="button" role="tab" aria-selected={name === open} aria-controls="screens" tabIndex={name === open ? 0 : -1} onClick={() => setOpen(name)}>
            {pages[name].tab}
          </button>
        ))}
      </div>
      <div id="screens" role="tabpanel" aria-labelledby={`tab-${open}`}>
        <p key={open}>{page.text}</p>
        <div class="devices" key={`${open}-screens`}>
          <Photo name={`sw-${open}`} alt={page.picture} sizes="(min-width: 760px) 960px, 1px" class="wide only-wide" />
          <Photo name={`sw-${open}-phone`} alt={page.picture} sizes="230px" class="held light only-phone" />
          <Photo name={`sw-${open}-dark`} alt="" sizes="230px" class="held dark" />
        </div>
      </div>
      <p class="soft small">{say.madeUp}</p>
    </section>
  );
}

function Demo() {
  const { busy, problem, typing, send } = useRequest("Software demo");
  const [sent, setSent] = useState<{ name: string; phone: string } | null>(null);
  const form = useForm(
    "demo",
    { owner: "", place: "", count: "", call: "" },
    { owner: checkName, place: checkSomething(texts.wrong.place), count: checkRooms, call: (value) => fullPhone("+91", value).wrong }
  );
  const submit = (event: Event) => {
    event.preventDefault();
    const typed = form.passes();
    if (!typed) return;
    const { phone } = fullPhone("+91", typed.call);
    const name = clean(typed.owner);
    send({ topic: "software", name, company: clean(typed.place), phone, rooms: typed.count.trim() }, () => setSent({ name, phone }));
  };
  if (sent) {
    return (
      <div class="thanks" role="status">
        <h2>{say.thanks(greeted(sent.name))}</h2>
        <p>{say.next(phoneText(sent.phone))}</p>
        <button class="link" type="button" onClick={() => setSent(null)}>
          {say.wrongNumber}
        </button>
      </div>
    );
  }
  const wrong = { count: form.wrong("count"), call: form.wrong("call") };
  return (
    <>
      <div>
        <h2>{say.demo}</h2>
        <p>{say.demoText}</p>
        <ul class="facts">
          {say.facts.map(([icon, text]) => (
            <li key={text}>
              <Icon name={icon} size={24} />
              {text}
            </li>
          ))}
        </ul>
        <Call />
      </div>
      <form class="form" action="/software" noValidate onInput={typing} onSubmit={submit}>
        <Field id="owner" label={say.owner} wrong={form.wrong("owner")}>
          <Input form={form} id="owner" autocomplete="name" maxLength={80} />
        </Field>
        <Field id="place" label={say.place} wrong={form.wrong("place")}>
          <Input form={form} id="place" autocomplete="organization" maxLength={120} />
        </Field>
        <div class="split">
          <div class={wrong.count ? "field bad" : "field"}>
            <label for="count">{say.rooms}</label>
            <Input form={form} id="count" inputMode="numeric" autocomplete="off" maxLength={3} numbers />
          </div>
          <div class={wrong.call ? "field bad" : "field"}>
            <label for="call">{say.phone}</label>
            <Input form={form} id="call" type="tel" inputMode="tel" autocomplete="tel" maxLength={24} numbers />
          </div>
          {wrong.count ? <Wrong id="count" text={wrong.count} /> : <Wrong id="call" text={wrong.call} />}
        </div>
        <Failed trouble={problem.trouble} minutes={problem.minutes} />
        <Send busy={busy} busyText={say.busy}>
          {problem.trouble ? texts.trouble.again : say.demo}
        </Send>
      </form>
    </>
  );
}
