// What the Website page asks and changes.
import { NextRequest } from "next/server";
import { askServer, say } from "@/app/lib/staff/askServer";
import { passwordHeaders } from "@/app/lib/staff/session";

export const dynamic = "force-dynamic";

const READ = { bookings: "fetchWebsiteBookings", customers: "fetchCustomers", settings: "fetchWebsiteSettings", companies: "fetchCompanies" } as const;
const CHANGE = { save: "saveWebsiteSettings", switch: "switchWebsite", company: "saveCompany", remove: "removeCompany", cancel: "cancelWebsiteBooking", stop: "stopCustomer", move: "moveCustomer", add: "addCustomer" } as const;

// ?what=bookings
export async function GET(request: NextRequest) {
  const what = request.nextUrl.searchParams.get("what") as keyof typeof READ;
  return Object.hasOwn(READ, what) ? askServer(`admin/website/${READ[what]}`) : say(400, "What do you want to see?");
}

// { step, ... }: the rest goes to the server as it is, which checks it.
export async function POST(request: NextRequest) {
  const { step, password, ...body } = await request.json().catch(() => ({}));
  if (!Object.hasOwn(CHANGE, step)) return say(400, "That is not something the Website page can do.");
  const headers = step === "cancel" ? { bookingcode: String(body.code), ...passwordHeaders(String(password)) } : {};
  return askServer(`admin/website/${CHANGE[step as keyof typeof CHANGE]}`, body, headers);
}
