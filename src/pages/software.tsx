// The page about the software behind the guesthouse, for other guesthouses.
import { useState } from "preact/hooks";
import { checkName, checkRooms, checkSomething, clean, fullPhone } from "../check.ts";
import { Call, Flag, Parts, Send } from "../parts/bits.tsx";
import { Failed, Field, Input, useForm, Wrong } from "../parts/form.tsx";
import { Icon } from "../parts/icon.tsx";
import { Photo } from "../parts/photo.tsx";
import { greeted, phoneText } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { useRequest } from "./companies.tsx";

const { software: say } = texts;

export const SoftwareTop = () => (
  <header class="top over ware">
    <a class="brand" href="/software">
      <Flag />
      <span class="word">{say.name}</span>
    </a>
    <nav class="links" aria-label={texts.menu.pages}>
      <a href="/">{say.guestHouse}</a>
      <a class="demo" href="#demo">
        {say.demo}
      </a>
    </nav>
    <a class="demo only-phone" href="#demo" aria-label={say.demo}>
      {say.demoShort}
    </a>
  </header>
);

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

// What the software does, a picture beside a few words. For something new: a line here, its words in
// texts.ts and its picture in the folder "software".
type Part = { name: keyof typeof say.parts; photo: string; kind: string; sizes: string; onPhone?: string };
const WIDE = "(min-width: 760px) 800px, 650px";
const TALL = "(min-width: 760px) 460px, 310px";
// The way of a guest: first the booking and the check-in, then the orders, then what the staff do with it.
const BEFORE: Part[] = [
  { name: "website", photo: "sw-website", kind: "plate site", sizes: "508px", onPhone: "sw-website-phone" },
  { name: "checkIn", photo: "sw-checkin", kind: "plate held", sizes: "(min-width: 760px) 280px, 250px" },
];
const AFTER: Part[] = [
  { name: "requests", photo: "sw-requests", kind: "plate held", sizes: "(min-width: 760px) 280px, 250px" },
  { name: "meals", photo: "sw-meals", kind: "plate", sizes: WIDE },
  { name: "cars", photo: "sw-cars", kind: "plate", sizes: WIDE },
  { name: "companies", photo: "sw-companies", kind: "plate tall-one", sizes: TALL },
];

const Shows = ({ parts }: { parts: Part[] }) => (
  <section class="wrap">
    {parts.map(({ name, photo, kind, sizes, onPhone }, nr) => {
      const { title, text, picture } = say.parts[name];
      return (
        <div class={nr % 2 ? "show flip" : "show"} key={name}>
          <div class={kind}>
            <Photo name={photo} alt={picture} sizes={sizes} class={onPhone && "only-wide"} />
            {onPhone && <Photo name={onPhone} alt={picture} sizes="310px" class="only-phone" />}
          </div>
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        </div>
      );
    })}
  </section>
);

export function Software() {
  const { pictures, steps } = say;
  return (
    <main class="ware">
      <section class="lead">
        <div class="wrap">
          <div class="say">
            <h1 tabIndex={-1}>{say.lead}</h1>
            <div>
              <p>
                {say.leadText[0]}
                <a href="/">{say.leadText[1]}</a>
                {say.leadText[2]}
              </p>
              <a class="btn" href="#demo">
                {say.demo}
              </a>
            </div>
          </div>
          <div class="stage">
            <Photo name="sw-rooms" alt={pictures.rooms} sizes="(min-width: 760px) 1000px, 1px" class="desk only-wide" first />
            <Photo name="sw-phone-rooms" alt={pictures.roomsPhone} sizes="(min-width: 760px) 250px, 212px" class="hand one" first />
            <Photo name="sw-menu" alt={pictures.menu} sizes="148px" class="hand two only-phone" first />
          </div>
        </div>
      </section>

      <section class="wrap">
        <ul class="facts">
          {say.facts.map(([icon, text]) => (
            <li key={text}>
              <Icon name={icon} size={26} />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <Shows parts={BEFORE} />

      <section class="ground">
        <div class="wrap">
          <h2>{say.order}</h2>
          <ol class="steps">
            <li>
              <p>{steps[0]}</p>
              <Photo name="sw-menu" alt={pictures.menuOffer} sizes="(min-width: 760px) 288px, 100vw" class="cut" />
            </li>
            <li>
              <p>{steps[1]}</p>
              <Photo name="sw-alert" alt={pictures.alert} sizes="(min-width: 760px) 420px, 100vw" class="alert" />
            </li>
            <li>
              <p>{steps[2]}</p>
              <Photo name="sw-order" alt={pictures.order} sizes="(min-width: 760px) 288px, 100vw" class="cut" />
            </li>
          </ol>
        </div>
      </section>

      <Shows parts={AFTER} />

      <section class="wrap">
        <div class="lists">
          <h2>{say.also}</h2>
          <ul>
            {say.alsoList.map(([icon, text]) => (
              <li key={text}>
                <Icon name={icon} size={22} />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p class="soft small made-up">{say.madeUp}</p>
      </section>

      <section class="ground ask" id="demo">
        <div class="wrap">
          <Demo />
        </div>
      </section>
    </main>
  );
}

function Demo() {
  const { busy, problem, send } = useRequest();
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
        <Call />
      </div>
      <form class="form" noValidate onSubmit={submit}>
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
