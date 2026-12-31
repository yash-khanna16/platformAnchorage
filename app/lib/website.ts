// The Website page: the bookings guests made there, and what it sells. Asked and changed through
// app/admin/website-desk/route.ts.
import { change, read } from "./answers";
import type { Company } from "./brand";

const ADDRESS = "/admin/website-desk";
const see = <Data>(what: "bookings" | "settings" | "companies") => read<Data>(`${ADDRESS}?what=${what}`);
// All of these can arrive twice.
const set = <Data>(step: "save" | "switch" | "company" | "remove" | "cancel", body: object) => change<Data>(ADDRESS, { step, ...body });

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

export const fetchWebsiteBookings = () => see<WebsiteBooking[]>("bookings");
// Answers with the new list.
export const cancelWebsiteBooking = (code: string, password: string) => set<WebsiteBooking[]>("cancel", { code, password });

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

export const fetchWebsiteSettings = () => see<WebsiteSettings>("settings");
export const saveWebsiteSettings = (settings: Pick<WebsiteSettings, "types" | "other" | "closed" | "saved">) => set<WebsiteSettings>("save", settings);
export type Switches = Partial<Pick<WebsiteSettings, "open" | "code">>;
export const switchWebsite = (switches: Switches) => set<WebsiteSettings>("switch", switches);

// The companies on the website and on the login page. Each of these answers with the new list.
export const fetchCompanies = () => see<Company[]>("companies");
// `logo`: a new one, null takes it away, without it the old one stays.
export type CompanyChange = { id: string; name: string; logo?: { picture: string; width: number; height: number } | null };
export const saveCompany = (company: CompanyChange) => set<Company[]>("company", company);
export const removeCompany = (id: string) => set<Company[]>("remove", { id });
