// The messages to guests: what waits for a tap, who arrives, what one guest got and still gets. The
// server decides what goes out and when. Asked and changed through app/admin/live-messages/route.ts.
import { Answer, change, read, tell } from "./answers";

export const ADDRESS = "/admin/live-messages";
export const see = <Data>(what: string, more: Record<string, string> = {}) => read<Data>(`${ADDRESS}?${new URLSearchParams({ what, ...more })}`);

// The window hears this whenever something was changed that messages belong to.
export const MESSAGES_CHANGED = "messages-changed";
export function sayChanged() {
  window.dispatchEvent(new Event(MESSAGES_CHANGED));
}
export async function set<Data>(step: string, body: object, how: typeof tell = tell): Promise<Answer<Data>> {
  const answer = await how<Data>(ADDRESS, { step, ...body });
  if (answer.ok) sayChanged();
  return answer;
}

type Time = number | string | Date;

// ---- On every page

export type Waiting = {
  what: "message" | "driver"; // one that can go out, or a pick-up that is soon and has no driver
  booking_id: string;
  names: string[];
  kind: string | null;
  message: string | null;
  at: string | null; // the message's moment
  failed: boolean;
  trip: string | null;
  pick_up: number | null;
};
export const fetchWaiting = () => see<Waiting[]>("waiting");

export type NumberProblem = "company" | "short" | "long" | "unclear";
export const checkNumber = (phone: string) => see<{ problem: NumberProblem | null }>("number", { phone });

// ---- One message to one guest

export type To = { number: string } | { problem: "none" | "unclear" | "company" };
export type Plan = {
  from: number;
  until: number;
  due?: boolean; // by the server's clock. This computer's own is often some seconds behind
  waits: boolean; // for the driver
  failed: boolean; // it did not go out, or nobody knows
  by_itself: boolean;
};
export const isDue = ({ due, from }: Pick<Plan, "due" | "from">) => Boolean(due) || from <= Date.now();
type Head = { kind: string; name: string; at: string; when: string; guest: string; plan: Plan | null };
export type Ready = Head & {
  text: string;
  button: { words: string; link: string } | null;
  by_hand: string; // for the front desk's own WhatsApp, where the link stands in the text
  to: To;
  shown: string | null; // the number, to read
  email: string | null; // goes there, and not to WhatsApp
  seen: string | null; // the last one of its kind. If there is a newer one by now, it was sent already
  connected: boolean;
  by_itself: boolean;
};
export type WaitsForDriver = Head & { remind_at: number };
export type Next = Ready | WaitsForDriver | { kind: null };
export const isReady = (message: Next): message is Ready => "text" in message;
export const isWaiting = (message: Next): message is WaitsForDriver => "remind_at" in message;

// Without a kind the one that is next, with `car` the next one about the car.
export const fetchMessage = (booking_id: string, { kind, car }: { kind?: string; car?: boolean } = {}) =>
  see<Next>("message", { booking_id, ...(kind && { kind }), ...(car && { car: "1" }) });

type One = { booking_id: string; kind: string; seen: string | null };
export type Outcome = { ok: true } | { ok: false; reason: "none" | "unclear" | "company" | "stopped" | "waiting" | "later" | "failed" };
export const sendMessage = (one: One) => set<Outcome>("send", one);
export const noteByHand = (one: One & { skipped: boolean }) => set<object>("by_hand", one);

// ---- Arrivals

export type Trip = { id: string; at: string; driver: string | null; place: string; car: string | null };
export type State = "sending" | "sent" | "delivered" | "read" | "by_hand" | "by_email" | "skipped" | "failed" | "no_whatsapp";
export type Guest = {
  booking_id: string;
  name: string;
  company: string;
  room: string;
  arrives: number; // an hour after the pick-up, when there is one
  checkout: string;
  front: string | null; // the ID
  back: string | null;
  arrived_at: string | null;
  trip: Trip | null;
  ordered?: string | null; // on the website: from where the guest wants to be fetched. Until the trip is entered
  has_email: boolean;
  to: To;
  next: (Plan & { kind: string; name: string; tap: boolean }) | null; // tap: somebody has to
  last: { kind: string; name: string; state: State; at: string } | null;
  quiet_until: string | null; // somebody writes in this chat
  off: boolean; // nothing goes out until the check-out
  stopped: boolean; // the guest doesn't want any
};
export type ArrivalsDay = {
  connected: boolean;
  trouble: "balance" | "connection" | null;
  by_itself: boolean;
  guests: Guest[];
  here: Guest[]; // and get something this day
  later: Guest[]; // come another day and get something now
};
export const fetchArrivals = (day: string) => see<ArrivalsDay>("arrivals", { day });

export type Arrived = { ok: true } | { ok: false; reason: "gone" | "no_id" | "another_day" };
export const noteArrived = (booking_id: string) => set<Arrived>("arrived", { booking_id });
export const askForPhoto = (booking_id: string) => set<object>("photo", { booking_id });
export const saveNumber = (booking_id: string, phone: string) => set<object>("number", { booking_id, phone });
// The software stays out of this chat until the check-out, or writes in it again.
export const keepQuiet = (booking_id: string, quiet: boolean) => set<object>("quiet", { booking_id, quiet }, change);

// ---- Everything one guest got and still gets

export type GuestMessage = {
  kind: string;
  name: string;
  email: boolean;
  when: string; // "1 hour before the pick-up"
  sent: { state: State; at: number } | null;
  plan: (Plan & { tap: boolean }) | null;
  waiting: { needs: "car" | "email" | "arrival" | null; from: number | null } | null;
  can: boolean; // go out now
};
export type OneGuest = Pick<Guest, "booking_id" | "name" | "room" | "to" | "trip" | "quiet_until" | "off" | "stopped"> & {
  arrived: boolean;
  shown: string; // the number, to read
  connected: boolean;
  by_itself: boolean;
  messages: GuestMessage[];
};
export const fetchGuest = (booking_id: string) => see<OneGuest>("guest", { booking_id });

// ---- Around a trip

export type Choices = {
  place: string;
  at: string;
  driver: string | null;
  car: string | null;
  drivers: { name: string; number: string | null }[]; // who is free then
  cars: { name: string; number: string }[];
  guests: { booking_id: string; name: string }[];
};
export const fetchChoices = (trip: string) => see<Choices>("choices", { movement_id: trip });
export const chooseDriver = (trip: string, { driver, car, phone }: { driver: string; car: string | null; phone: string | null }) =>
  set<{ ok: true } | { ok: false; busy: "driver" | "car" }>("driver", { movement_id: trip, driver, car, phone });
// An empty one takes the number away.
export const saveDriverPhone = (name: string, phone: string) => set<object>("driver_phone", { name, phone });
export const fetchPlaces = () => see<{ ours: string[]; others: string[] }>("places");

// ---- The rules

export const changeSetting = (name: string, value: unknown) => set<object>("setting", { name, value }, change);

// ---- In words

// Read with getUTC..., it gives the clock in India, also on a computer that is set to another country.
const inIndia = (at: Time) => new Date(new Date(at).getTime() + 5.5 * 60 * 60 * 1000);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2026-12-31"
export const dayOf = (at: Time) => inIndia(at).toISOString().slice(0, 10);
// For the date fields of new entries. They may come late, but in January people type last year's date.
export const notLastYear = () => ({ input: { min: dayOf(Date.now() - 180 * 24 * 60 * 60 * 1000) } });
// "4:00 pm", and `short` "4 pm"
export function clock(at: Time, short = false) {
  const [hours, minutes] = [inIndia(at).getUTCHours(), inIndia(at).getUTCMinutes()];
  return `${hours % 12 || 12}${short && !minutes ? "" : `:${String(minutes).padStart(2, "0")}`} ${hours < 12 ? "am" : "pm"}`;
}
// "31 December"
export const date = (at: Time) => `${inIndia(at).getUTCDate()} ${MONTHS[inIndia(at).getUTCMonth()]}`;
// "Today", "Tomorrow" or "2 January"
export function dayWord(at: Time) {
  const away = Math.round((Date.parse(dayOf(at)) - Date.parse(dayOf(Date.now()))) / (24 * 60 * 60 * 1000));
  return away === 0 ? "Today" : away === 1 ? "Tomorrow" : date(at);
}
// "2:31 pm", on another day "28 December, 5:10 pm"
export const time = (at: Time, short = false) => (dayOf(at) === dayOf(Date.now()) ? "" : `${date(at)}, `) + clock(at, short);

// "Planned for 2:30 pm, 1 hour before the pick-up". Null: it can go out now.
export function plannedFor({ plan, when, by_itself }: Pick<Ready, "plan" | "when" | "by_itself">) {
  if (!plan || isDue(plan)) return null;
  const why = by_itself ? "goes out by itself" : /^\d/.test(when) && when;
  return `Planned for ${time(plan.from, true)}${why ? `, ${why}` : ""}`;
}

const TROUBLE = {
  company: "This is the company's number. Nothing is sent to it.",
  unclear: "WhatsApp can't use this phone number. Nothing is sent to it.",
  none: "There is no phone number yet, so nothing can be sent.",
};
export const troubleWith = (to: To) => ("problem" in to ? TROUBLE[to.problem] : null);

// ---- WhatsApp itself

// On a phone its app, on a computer WhatsApp Web, always in the same tab.
export const WHATSAPP_TAB = "whatsapp";
export function whatsAppLink(number: string, text = "") {
  const words = text && `text=${encodeURIComponent(text)}`;
  if (window.matchMedia("(pointer: coarse)").matches) return `https://wa.me/${number}${words && `?${words}`}`;
  return `https://web.whatsapp.com/send?phone=${number}${words && `&${words}`}`;
}
