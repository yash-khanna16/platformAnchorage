"use server";

// The Website page: the bookings guests made there, and what it sells.
import fetchAsStaff, { isLeaving } from "@/app/lib/staff/fetchAsStaff";
import { passwordHeaders } from "@/app/lib/staff/session";
import type { Company } from "@/app/lib/brand";
import loadConfig from "@/config/config";

// `message` is there when the server says what is not right.
export type Answer<Data> = { ok: true; data: Data } | { ok: false; message?: string };
type Extra = { body?: object; headers?: Record<string, string> };

async function ask<Data>(path: string, { body, headers }: Extra = {}): Promise<Answer<Data>> {
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetchAsStaff(`${BACKEND_URL}/api/admin/website/${path}`, {
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
      headers: { "Content-Type": "application/json", ...headers },
      cache: "no-store",
      signal: AbortSignal.timeout(20 * 1000),
    });
    const data = await response.json();
    if (response.ok) return { ok: true, data };
    return { ok: false, message: response.status < 500 ? data.message : undefined };
  } catch (error) {
    if (isLeaving(error)) throw error;
    console.error(`${path} failed: `, error);
    return { ok: false };
  }
}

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
};

export async function fetchWebsiteBookings() {
  return ask<WebsiteBooking[]>("fetchWebsiteBookings");
}

// Answers with the new list.
export async function cancelWebsiteBooking(code: string, password: string) {
  return ask<WebsiteBooking[]>("cancelWebsiteBooking", { body: {}, headers: { bookingcode: code, ...passwordHeaders(password) } });
}

export type Plan = "room" | "breakfast";
export type Prices = Record<Plan, (number | null)[]>; // for a night, without GST: for one guest, for two, and so on. null: not sold
export type Days = { from: string; to: string }; // both included

export type WebsiteSettings = {
  open: boolean;
  types: Record<string, { rooms: string[]; prices: Prices }>;
  other: (Days & { type: string; change: number | null })[]; // a night costs so much more, or less. null: nothing typed yet
  closed: Days[];
  saved: string | null; // which version this is. The server refuses a change to an older one.
  roomTypes: { id: string; name: string; takes: number }[]; // `takes`: guests in a room
  allRooms: string[];
  links: { website: string; guests: number; nights: number; daysAhead: number }; // what a link can hold
};

export async function fetchWebsiteSettings() {
  return ask<WebsiteSettings>("fetchWebsiteSettings");
}

export async function saveWebsiteSettings(settings: Pick<WebsiteSettings, "types" | "other" | "closed" | "saved">) {
  return ask<WebsiteSettings>("saveWebsiteSettings", { body: settings });
}

export async function switchWebsite(open: boolean) {
  return ask<WebsiteSettings>("switchWebsite", { body: { open } });
}

// The companies on the website and on the login page. Each of these answers with the new list.
export async function fetchCompanies() {
  return ask<Company[]>("fetchCompanies");
}

// `logo`: a new one, null takes it away, without it the old one stays.
export type CompanyChange = { id: string; name: string; logo?: { picture: string; width: number; height: number } | null };

export async function saveCompany(change: CompanyChange) {
  return ask<Company[]>("saveCompany", { body: change });
}

export async function removeCompany(id: string) {
  return ask<Company[]>("removeCompany", { body: { id } });
}
