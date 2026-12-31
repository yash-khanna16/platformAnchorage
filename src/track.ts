// Counts visits with Google Analytics, if the house has a number there (setting "google"): which pages
// help, where people come from, and where they give up. Names, numbers, emails, booking codes and all
// that is typed never go there, and the pages work the same without it.
//
// Taps on links that stand in many places are looked at here. Everything else is told by the page where
// it happens, with track(). Words such as "Room gone" are read by people, in Google's reports.
import { Trouble } from "./api.ts";
import { isMark } from "./found.ts";
import { texts } from "./texts.ts";
import type { Plan, Start } from "./types.ts";

const KEY = "not-counted"; // kept until it is changed, unlike everything in memory.ts
let account = ""; // the house's number at Google
let on = false; // this visit is counted
let begun = false;
let loaded = false; // Google's script is here, or on its way
let page = ""; // what was counted last
let address = "";
let map: string | undefined;
let spare = false; // for browsers that forbid storage

// What Google's script and this website share.
const google = globalThis as unknown as { dataLayer?: unknown[]; [disable: `ga-disable-${string}`]: boolean };

type Fields = Record<string, string | number | object[]>;
export function track(name: string, fields: Fields = {}): void {
  if (on) gtag("event", name, { content_group: page === "/software" ? "Software" : "Guesthouse", ...fields });
}

// What is waiting for Google's script. It wants exactly this kind of list.
function gtag(..._: unknown[]): void {
  try {
    (google.dataLayer ??= []).push(arguments);
  } catch {
    // then this one is not counted
  }
}

// ---- Whether to count

export function startCounting(start: Start): void {
  account = start.google ?? "";
  map = start.house.site.where?.map;
  if (!account) return;
  document.addEventListener("click", tapped, true);
  if (isCounted()) begin();
}

export function isCounted(): boolean {
  try {
    return localStorage.getItem(KEY) === null;
  } catch {
    return !spare;
  }
}

// The button on the privacy page.
export function count(wanted: boolean): void {
  spare = !wanted;
  try {
    if (wanted) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "1");
  } catch {
    // remembered until the page is closed
  }
  if (!account) return;
  if (wanted) return begin();
  on = false;
  stop(true);
  const names = document.cookie.split("; ").map((cookie) => cookie.split("=")[0]);
  const hosts = location.hostname.split(".").map((_, nr, all) => `;domain=${all.slice(nr).join(".")}`);
  for (const name of names.filter((name) => name.startsWith("_ga"))) for (const host of ["", ...hosts]) document.cookie = `${name}=;path=/;max-age=0${host}`;
}

// Google's own switch. It works at once, also for a script that is already here.
const stop = (stopped: boolean) => void (google[`ga-disable-${account}`] = stopped);

// Visitors from Europe would have to be asked first, so they are not counted. Their browser knows its
// time zone, and Google the country.
const EUROPE = "AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK".split(" ");

function begin(): void {
  if (/^Europe\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) return;
  on = true;
  stop(false);
  if (!begun) {
    begun = true;
    const never = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
    gtag("consent", "default", { ...never, analytics_storage: "granted" });
    gtag("consent", "default", { ...never, analytics_storage: "denied", region: EUROPE });
    // With "set", because Google's script starts by itself before it reads "config", and would count the first page twice.
    gtag("set", { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    // Staff look at the website too. They are marked, so that their visits can be left out.
    if (/(^|; )staff-access=/.test(document.cookie) || location.hostname === "localhost") gtag("set", { traffic_type: "internal" });
    look(location.pathname);
    gtag("js", new Date());
    gtag("config", account);
    track("page_view");
  }
  if (document.readyState === "complete") later();
  else addEventListener("load", later, { once: true });
}

// Google's script comes last, so that it never holds up the page.
function later(): void {
  if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 4000 });
  else setTimeout(load, 1500);
}

function load(): void {
  if (!on || loaded) return;
  loaded = true;
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${account}`;
  document.head.append(script);
}

// ---- Pages

// Once for every page: not for the calendar and the menu, and not for other dates on the same page.
export function seePage(path: string): void {
  if (!on || path === page) return;
  track("page_left"); // Google adds the time since the last event to it, and the time belongs to the page that was read
  look(path);
  track("page_view");
}

// Google is told the address by us, because the real one can hold the key of a booking (behind the #)
// and the dates of a stay. Only the tags of our own links stay in it. Google's script can also read where
// a form goes, and without an "action" that is the real address, so every form here names its page.
function look(path: string): void {
  const before = address || website(document.referrer);
  address = location.origin + (/^\/[a-z-]*$/.test(path) ? path : "/missing") + (page ? "" : tags());
  page = path;
  gtag("set", { page_location: address, page_referrer: before });
}

function tags(): string {
  const kept = [...new URLSearchParams(location.search)].filter(([name, value]) => (/^utm_\w+$/.test(name) && isMark(value.toLowerCase())) || (name === "gclid" && /^[\w-]{1,200}$/.test(value)));
  return kept.length ? `?${new URLSearchParams(kept)}` : "";
}

const website = (referrer: string): string => /^[a-z-]+:\/\/[^/?#]+/i.exec(referrer)?.[0].concat("/") ?? "";

// ---- Taps

const PLACES: Record<string, string> = {
  "/": "First page",
  "/rooms": "Rooms",
  "/book": "Booking",
  "/booking": "Your booking",
  "/companies": "Companies",
  "/contact": "Contact",
  "/software": "Software",
};

function placeOf(part: Element): string {
  if (part.closest("header, .layer .menu")) return "Menu";
  if (part.closest("footer")) return "Foot";
  if (part.closest(".note, .empty, .help")) return "Trouble";
  return part.closest("#cars") ? "Cars" : PLACES[page] ?? page;
}

const known = new Set<string>(); // what counts only the first time
function first(name: string, fields: Fields): void {
  const what = `${name} ${fields.part}`;
  if (!known.has(what)) track(name, fields);
  if (on) known.add(what);
}

function tapped({ target }: MouseEvent): void {
  if (!on || !(target instanceof Element)) return;
  const [link, button] = [target.closest("a"), target.closest("button")];
  const part = target.closest<HTMLElement>("[data-part]")?.dataset.part;
  if (button && part && !target.closest("form")) first("demo_tried", { part });
  if (!link) return;
  const place = placeOf(link);
  if (link.protocol === "tel:") track("phone_tapped", { place });
  else if (link.getAttribute("href") === map) track("directions_tapped", { place });
  else if (link.pathname === "/software" && page !== "/software") track("software_opened_from", { place });
  else if (link.hash === "#demo") track("ask_tapped", { place });
}

// Which parts of a long page are read: half of a part can be seen for a second, or it fills half of the
// screen.
export function seeParts(whole: HTMLElement): (() => void) | undefined {
  if (!on) return;
  const timers = new Map<Element, number>();
  const watch = new IntersectionObserver(
    (changes) => {
      for (const { target, intersectionRatio, intersectionRect } of changes) {
        const { part = "" } = (target as HTMLElement).dataset;
        const seen = intersectionRatio >= 0.5 || intersectionRect.height >= innerHeight / 2;
        if (seen && !timers.has(target)) timers.set(target, window.setTimeout(() => first("part_seen", { part }), 1000));
        if (seen) continue;
        clearTimeout(timers.get(target));
        timers.delete(target);
      }
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1] }
  );
  for (const part of whole.querySelectorAll("[data-part]")) watch.observe(part);
  return () => {
    watch.disconnect();
    for (const timer of timers.values()) clearTimeout(timer);
  };
}

// ---- Words that several pages use

type Room = { id: string; name: string; rooms: number };
// What a guest chose. `total`: for the whole stay, with GST.
export function choice({ id, name, rooms }: Room, plan: Plan, total: number): Fields {
  const variant = texts.rooms.plans[plan];
  return { plan: variant, items: [{ item_id: id, item_name: name, item_variant: variant, price: Math.round(total / rooms), quantity: rooms }] };
}

export const whyNot = (error: unknown): string => (error instanceof Trouble && error.kind === "net" ? "No connection" : "Server");
