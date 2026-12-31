// Which page is shown. Every page has an address of its own, so the back button, a refresh and a
// shared link always work.
//
// What opens over a page (the calendar, the menu, a question) is a step of its own in the browser's
// history: the back button closes it, instead of leaving the page underneath.
import { Address, where, write } from "./address.ts";
import { recall, remember } from "./memory.ts";

export type Place = Address & {
  layer: string | null; // what is open over the page
  before: string | null; // the page of this website the guest came from
};
export type Move = "first" | "new" | "back" | "layer";

type Step = { key: string; layer: string | null; before: string | null };

const newKey = () => Math.random().toString(36).slice(2, 10);
const isStep = (state: any): state is Step => typeof state?.key === "string";
const address = () => {
  const { path, query, hash } = where();
  return path + query + hash;
};

let step: Step;
let place: Place;
let listener: (place: Place, move: Move) => void;
let closing = 0;
let past = { href: "", timer: 0 };

function tell(move: Move): void {
  place = { ...where(), layer: step.layer, before: step.before };
  listener(place, move);
}

function put(how: "pushState" | "replaceState", next: Step, href = address()): void {
  step = next;
  write(how, next, href);
}

export function startRouter(listen: typeof listener): void {
  listener = listen;
  history.scrollRestoration = "manual";
  put("replaceState", isStep(history.state) ? history.state : { key: newKey(), layer: null, before: null });
  addEventListener("popstate", moved);
  addEventListener("scroll", scrolled, { passive: true });
  addEventListener("pagehide", saveScroll);
  tell("first");
}

// Back, forward, or a new address typed behind the #.
function moved(): void {
  saveScroll();
  clearTimeout(closing);
  closing = 0;
  const { path, query, hash, layer } = place;
  const before = path + query + hash;
  if (isStep(history.state)) step = history.state;
  else put("replaceState", { key: newKey(), layer: null, before });
  if (past.href) return takePlace();
  const samePage = address() === before;
  tell(samePage && step.layer !== layer ? "layer" : "back");
}

export function go(href: string, { replace = false } = {}): void {
  saveScroll();
  // A page opened from the menu or the calendar takes its place, so that going back doesn't open
  // the menu again.
  const instead = replace || step.layer !== null || href === address();
  const before = replace || href === address() ? step.before : address();
  put(instead ? "replaceState" : "pushState", { key: newKey(), layer: null, before }, href);
  tell("new");
}

// To a page that takes the place of this one and of the one before it: once the room is booked, the
// details and the code are over.
export function goPast(href: string): void {
  if (step.before === null) return go(href, { replace: true });
  past = { href, timer: window.setTimeout(takePlace, 500) }; // if there is nothing to go back to
  history.back();
}

function takePlace(): void {
  const { href, timer } = past;
  clearTimeout(timer);
  past = { href: "", timer: 0 };
  put("replaceState", { key: newKey(), layer: null, before: step.before }, href);
  tell("new");
}

// For links that lead back, such as "All rooms": the page opens as it was left.
export function goBack(href: string): void {
  if (step.layer === null && step.before === href) history.back();
  else go(href);
}

export function openLayer(layer: string): void {
  if (step.layer !== null) return;
  saveScroll();
  put("pushState", { ...step, layer });
  tell("layer");
}

export function closeLayer(): void {
  if (step.layer === null || closing) return; // tapped twice
  history.back();
  // If there is nothing to go back to, for example in a tab the browser has opened again.
  closing = window.setTimeout(() => {
    closing = 0;
    put("replaceState", { ...step, layer: null });
    tell("layer");
  }, 500);
}

// ---- How far a page was scrolled

type Marks = Record<string, number>;
let timer = 0;

function saveScroll(): void {
  clearTimeout(timer);
  const others = Object.entries(recall<Marks>("scroll") ?? {}).filter(([key]) => key !== step.key);
  remember("scroll", Object.fromEntries([...others.slice(-40), [step.key, Math.round(scrollY)]]));
}

function scrolled(): void {
  clearTimeout(timer);
  timer = window.setTimeout(saveScroll, 150);
}

// Tries until the page has loaded what it needs, unless the guest scrolls first.
function whenReady(scroll: () => boolean): void {
  const { key } = step;
  const until = Date.now() + 5000;
  let theirs = false;
  for (const event of ["wheel", "touchstart", "keydown"]) addEventListener(event, () => (theirs = true), { once: true, passive: true });
  const look = () => {
    if (!theirs && step.key === key && !scroll() && Date.now() < until) requestAnimationFrame(look);
  };
  look();
}

export function restoreScroll(): void {
  const wanted = recall<Marks>("scroll")?.[step.key];
  if (wanted === undefined) return;
  let times = 0;
  whenReady(() => {
    const most = document.documentElement.scrollHeight - innerHeight;
    scrollTo(0, Math.min(wanted, most));
    times += 1;
    return most >= wanted && times > 1; // twice: a page that was still gliding moves on once more
  });
}

// To a part of the page, such as "#standard".
export function scrollToPart(hash: string, smooth: boolean): void {
  whenReady(() => {
    const part = document.getElementById(hash.slice(1));
    part?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    return part !== null;
  });
}
