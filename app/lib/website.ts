// The Website page: the bookings guests made there, and what it sells. Asked and changed through
// app/admin/website-desk/route.ts.
import { change, read } from "./answers";
import type { Company } from "./brand";

const ADDRESS = "/admin/website-desk";
const see = <Data>(what: "bookings" | "customers" | "settings" | "companies") => read<Data>(`${ADDRESS}?what=${what}`);
// All of these can arrive twice.
const set = <Data>(step: "save" | "switch" | "company" | "remove" | "cancel" | "stop" | "move" | "add", body: object) => change<Data>(ADDRESS, { step, ...body });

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
  pickUp: string | null; // a car should fetch them, for example from the "Airport"
  unchecked: boolean; // the code could not be sent, so nobody knows if the email is theirs
};

export const fetchWebsiteBookings = () => see<WebsiteBooking[]>("bookings");
// Answers with the new list.
export const cancelWebsiteBooking = (code: string, password: string) => set<WebsiteBooking[]>("cancel", { code, password });

// Guests who agreed to offers, companies that asked for a rate and guest houses that asked for a demo.
export type CustomerState = "new" | "called" | "offered" | "won" | "lost";
export type Customer = {
  id: string;
  kind: "offers" | "company" | "demo";
  name: string;
  company: string | null;
  phone: string | null;
  email: string | null;
  since: string; // when they agreed or asked, by India's clock: "2026-12-31T19:52"
  found: string | null; // where they found us, in plain words: "Company email". null: from before we asked
  about: string; // what they wrote
  byDesk?: boolean; // typed in by the front desk, after a call
  stay?: { typeName: string; from: string; to: string; count: number }; // the last one, and how many bookings
  agreed?: { words: string; ticked: boolean }; // the words beside the box. ticked: by the guest, not from the start
  state?: CustomerState; // how far we are. Guests who get offers have none
  reason?: string; // why it is lost
};
export type NewCustomer = Pick<Customer, "id" | "name" | "company" | "phone" | "email" | "found" | "about"> & { kind: "company" | "demo" };

// Each of these answers with the new list. The first one stops the offers for a guest, or takes a request off the list.
export const fetchCustomers = () => see<Customer[]>("customers");
export const stopCustomer = (id: string) => set<Customer[]>("stop", { id });
export const moveCustomer = (id: string, state: CustomerState, reason?: string) => set<Customer[]>("move", { id, state, reason });
export const addCustomer = (customer: NewCustomer) => set<Customer[]>("add", customer);

export type Plan = "room" | "breakfast";
export type Prices = Record<Plan, (number | null)[]>; // for a night, without GST: for one guest, for two, and so on. null: not sold
export type Days = { from: string; to: string }; // both included

export type WebsiteSettings = {
  open: boolean;
  code: "email" | null; // before booking, guests type in a code from their email
  offers: "ticked" | "unticked" | null; // how the box for offers is at the start. null: the form has none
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
export type Switches = Partial<Pick<WebsiteSettings, "open" | "code" | "offers">>;
export const switchWebsite = (switches: Switches) => set<WebsiteSettings>("switch", switches);

// The companies on the website and on the login page. Each of these answers with the new list.
export const fetchCompanies = () => see<Company[]>("companies");
// `logo`: a new one, null takes it away, without it the old one stays.
export type CompanyChange = { id: string; name: string; logo?: { picture: string; width: number; height: number } | null };
export const saveCompany = (company: CompanyChange) => set<Company[]>("company", company);
export const removeCompany = (id: string) => set<Company[]>("remove", { id });
