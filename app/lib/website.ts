// The Website page: the bookings guests made there, and what it sells. Asked and changed through
// app/admin/website-desk/route.ts.
import type { Company } from "./brand";
import { checkOrder, stamp } from "./inOrder";
import { insist } from "./insist";
import { refreshAccess } from "./staff/useAccess";

// `message` is there when the server says what is not right.
export type Answer<Data> = { ok: true; data: Data } | { ok: false; message?: string };

const ADDRESS = "/admin/website-desk";
const pause = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

async function send<Data>(ask: (signal: AbortSignal) => Promise<Response>): Promise<Answer<Data>> {
  try {
    const { response, answer } = await insist(async (signal) => {
      const response = await ask(signal);
      if (response.status === 504) throw new Error("The server did not answer");
      return { response, answer: await response.json() };
    });
    if (response.ok) return { ok: true, data: answer };
    if (["signed-out", "closed"].includes(response.headers.get("staff-access") ?? "")) {
      // This leaves for the page that says so. Until then nobody has to read anything here.
      await refreshAccess();
      await pause(5);
    }
    return { ok: false, message: response.status < 500 ? answer.message : undefined };
  } catch {
    return { ok: false };
  }
}

const read = <Data>(what: "bookings" | "settings" | "companies") =>
  send<Data>((signal) => fetch(`${ADDRESS}?what=${what}`, { cache: "no-store", signal }));

// All of these can arrive twice. Numbered, because a switch that was stuck must not turn back a later one.
const change = <Data>(step: "save" | "switch" | "company" | "remove" | "cancel", body: object) =>
  send<Data>(async (signal) => {
    const order = stamp();
    const response = await fetch(ADDRESS, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ step, ...body, ...order }),
      cache: "no-store",
      signal,
    });
    checkOrder(response, order.turn);
    return response;
  });

export type WebsiteBooking = {
  code: string;
  name: string;
  phone: string;
  rooms: string[];
  typeName: string;
  plan: Plan;
  from: string; // "2027-01-07"
  to: string;
  guests: number;
  total: number; // with GST, for the whole stay
  state: "confirmed" | "inside" | "over" | "cancelled";
  arrived: boolean; // has checked in
  unchecked: boolean; // the code could not be sent, so nobody knows if the email is theirs
};

export const fetchWebsiteBookings = () => read<WebsiteBooking[]>("bookings");
// Answers with the new list.
export const cancelWebsiteBooking = (code: string, password: string) => change<WebsiteBooking[]>("cancel", { code, password });

export type Plan = "room" | "breakfast";
export type Prices = Record<Plan, (number | null)[]>; // for a night, without GST: for one guest, for two, and so on. null: not sold
export type Days = { from: string; to: string }; // both included

export type WebsiteSettings = {
  open: boolean;
  code: "email" | null; // before booking, guests type in a code from their email
  types: Record<string, { rooms: string[]; prices: Prices }>;
  other: (Days & { type: string; change: number | null })[]; // a night costs so much more, or less. null: nothing typed yet
  closed: Days[];
  saved: string | null; // which version this is. The server refuses a change to an older one.
  roomTypes: { id: string; name: string; takes: number }[]; // `takes`: guests in a room
  allRooms: string[];
  links: { website: string; guests: number; nights: number; daysAhead: number }; // what a link can hold
};

export const fetchWebsiteSettings = () => read<WebsiteSettings>("settings");
export const saveWebsiteSettings = (settings: Pick<WebsiteSettings, "types" | "other" | "closed" | "saved">) => change<WebsiteSettings>("save", settings);
export type Switches = Partial<Pick<WebsiteSettings, "open" | "code">>;
export const switchWebsite = (switches: Switches) => change<WebsiteSettings>("switch", switches);

// The companies on the website and on the login page. Each of these answers with the new list.
export const fetchCompanies = () => read<Company[]>("companies");
// `logo`: a new one, null takes it away, without it the old one stays.
export type CompanyChange = { id: string; name: string; logo?: { picture: string; width: number; height: number } | null };
export const saveCompany = (company: CompanyChange) => change<Company[]>("company", company);
export const removeCompany = (id: string) => change<Company[]>("remove", { id });
