// What the Website page asks and changes. An address and not a server action, because the page sends
// the same once more when a try hangs, and actions wait for each other.
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { passwordHeaders, tokenIn } from "@/app/lib/staff/session";
import loadConfig from "@/config/config";

export const dynamic = "force-dynamic";

const say = (code: number, message: string, headers?: HeadersInit) => NextResponse.json({ message }, { status: code, headers });

const READ = { bookings: "fetchWebsiteBookings", settings: "fetchWebsiteSettings", companies: "fetchCompanies" } as const;
const CHANGE = { save: "saveWebsiteSettings", switch: "switchWebsite", company: "saveCompany", remove: "removeCompany", cancel: "cancelWebsiteBooking" } as const;

async function askServer(path: string, headers: Record<string, string> = {}, body?: object) {
  const token = tokenIn(cookies());
  if (!token) return say(401, "Please sign in again.", { "staff-access": "signed-out" });
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/admin/website/${path}`, {
      method: body ? "POST" : "GET",
      headers: { token, "Content-Type": "application/json", ...headers },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10 * 1000),
    });
    const access = response.headers.get("staff-access"); // why somebody was refused
    return NextResponse.json(await response.json().catch(() => ({})), { status: response.status, headers: access ? { "staff-access": access } : {} });
  } catch (error) {
    console.error(`${path} failed: `, error);
    return say(504, "The server did not answer.");
  }
}

// ?what=bookings
export async function GET(request: NextRequest) {
  const what = request.nextUrl.searchParams.get("what") as keyof typeof READ;
  return Object.hasOwn(READ, what) ? askServer(READ[what]) : say(400, "What do you want to see?");
}

// { step, ... }: the rest goes to the server as it is, which checks it.
export async function POST(request: NextRequest) {
  const { step, code, password, ...body } = await request.json().catch(() => ({}));
  if (!Object.hasOwn(CHANGE, step)) return say(400, "That is not something the Website page can do.");
  const headers = step === "cancel" ? { bookingcode: String(code), ...passwordHeaders(String(password)) } : {};
  return askServer(CHANGE[step as keyof typeof CHANGE], headers, body);
}
