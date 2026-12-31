// Everything the website asks the server.
import { source } from "./found.ts";
import type { Answer, Booking, Found, Search, Start } from "./types.ts";

// `net`: the server could not be reached. `down`: it could not answer. `said`: it says what is wrong.
export class Trouble extends Error {
  constructor(readonly kind: "net" | "down" | "said", message = "") {
    super(message);
  }
}

async function ask<T>(path: string, body?: object, seconds = 20): Promise<T> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), seconds * 1000);
  try {
    const options = body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {};
    const response = await fetch(`/api/site/${path}`, { ...options, cache: "no-store", signal: stop.signal });
    const answer = await response.json();
    if (response.ok) return answer;
    throw response.status === 400 && answer.message ? new Trouble("said", answer.message) : new Trouble("down");
  } catch (error) {
    if (error instanceof Trouble) throw error;
    // An answer that is no JSON comes from something in between, such as a login page of a hotel's Wi-Fi.
    throw new Trouble(stop.signal.aborted || error instanceof SyntaxError ? "down" : "net");
  } finally {
    clearTimeout(timer);
  }
}

export type NewBooking = {
  id: string;
  type: string;
  plan: string;
  from: string;
  to: string;
  guests: number;
  rooms: number;
  name: string;
  phone: string;
  email: string;
  arrival: string;
  company: string;
  gstin: string;
  expect: number;
  pickUp: string; // where from, empty: none
  offers: "" | "left" | "yes" | "no"; // ticked from the start and left so, ticked by the guest, or the tick taken away
  offersText: string; // the words beside the box
  visit: string; // this tab: an email that was confirmed here needs no second code
  code: string; // from the email, "" to be sent one
};
export type NewRequest = { id: string; topic: "company" | "software"; name: string; company: string; phone: string; rooms?: string; message?: string };

export const api = {
  start: () => ask<Start>("start"),
  rooms: ({ from, to, guests, rooms }: Search) => ask<Found>(`rooms?from=${from}&to=${to}&guests=${guests}&rooms=${rooms}`),
  book: (booking: NewBooking) => ask<Answer<{ booking: Booking }>>("book", { ...booking, source: source() }, 30),
  open: (code: string, key: string) => ask<Answer<{ booking: Booking }>>("booking", { code, key }),
  find: (code: string, phone: string) => ask<Answer<{ booking: Booking }>>("find", { code, phone }),
  cancel: (code: string, key: string) => ask<Answer<{ booking: Booking }>>("cancel", { code, key }, 30),
  request: (request: NewRequest) => ask<Answer<{}>>("request", { ...request, source: source() }),
};

// A number of its own for everything that is sent, so that sending it again can't count twice.
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const text = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return text.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}
