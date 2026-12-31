// What the server answers, see service/website in the server's repository.
import type { texts } from "./texts.ts";

export type Plan = keyof typeof texts.rooms.plans;
export type PhotoOf = { photo: string; alt: string };

// `beds`: how many guests sleep in a bed, if the others get an extra mattress.
export type RoomType = { id: string; name: string; facts: string; takes: number; beds?: number; photos: string[] };

export type House = {
  name: string;
  since?: number; // the year it began
  fullName?: string; // as on the map
  phone: string;
  email?: string;
  address: string;
  company?: { name: string; gstin?: string };
  website: string;
  checkIn: string; // "12 noon"
  checkOut: string; // "11 am"
  site: {
    title?: string; // for Google, with what the house is and where
    headline: string;
    line: string;
    about: string;
    cover: PhotoOf;
    has: [icon: string, text: string][];
    meals?: PhotoOf & { title: string; times: [meal: string, time: string][] };
    where?: PhotoOf & { near: [place: string, distance: string][]; map: string };
    companies?: PhotoOf;
    cars?: string; // in one sentence, where the cars go
    numbers?: [what: string, number: string][];
    rules: string[];
    software?: boolean;
  };
};

// A company whose people stay here. Without a logo its name is shown.
export type Company = { name: string; logo: { file: string; width: number; height: number } | null };

// A car with its price, GST included. `pickUp`: guests can order it while they book, under this name.
export type Ride = { price: number; note?: string; pickUp?: string };

export type Start = {
  open: boolean;
  code?: "email"; // before booking, a code shows that this is theirs
  offers?: "ticked" | "unticked"; // the form has a box for offers, and how it is at the start
  google?: string; // visits are counted in this property of Google Analytics
  house: House;
  companies?: Company[];
  cars?: Ride[];
  arrivals: { id: string; text: string }[];
  limits: { rooms: number; nights: number; daysAhead: number; openBookings: number };
  today: string;
  first: string; // the evening before, as long as it is still night
  last: string;
  full: string[];
  // What one room costs for a night: for one guest, for two, and so on. On some days it may differ.
  types: (RoomType & { night: Record<Plan, number[]>; varies: boolean })[];
};

export type Search = { from: string; to: string; guests: number; rooms: number };

export type Quote = { net: number; tax: number; total: number; each: number | null; percent: number | null };
export type Offer = RoomType & { rooms: number; free: number; fits: boolean; rates: Record<Plan, Quote | null> };
export type Found = { open: boolean; offers: Offer[]; near: { from: string; to: string }[] };

export type Booking = {
  code: string;
  key: string;
  state: keyof typeof texts.booking.states;
  type: string;
  typeName: string;
  plan: Plan;
  guests: number;
  rooms: number;
  from: string;
  to: string;
  name: string;
  phone: string;
  email: string;
  total: number;
  pickUp?: { name: string; price: number; note?: string };
};
// "code": it was sent and has to be typed in, is wrong, or doesn't work any more. "email": nobody has this address.
export type Refusal = "closed" | "taken" | "price" | "limit" | "not_found" | "inside" | "wait" | "code" | "email";
export type Answer<T> = ({ ok: true } & T) | { ok: false; reason: Refusal; minutes?: number; quote?: Quote; code?: "sent" | "wrong" | "old" };
