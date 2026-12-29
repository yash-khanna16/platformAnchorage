// The daily meal list for the staff screens. An address and not a server action, for the same
// reasons as ../live-orders/route.ts.
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { tokenIn } from "@/app/lib/staff/session";
import loadConfig from "@/config/config";

export const dynamic = "force-dynamic";

const say = (code: number, message: string) => NextResponse.json({ message }, { status: code });

async function askServer(path: string, headers: Record<string, string> = {}, body?: object) {
  const token = tokenIn(cookies());
  if (!token) return say(401, "Please sign in.");
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/admin/meals/${path}`, {
      method: body ? "POST" : "GET",
      headers: { token, "Content-Type": "application/json", ...headers },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10 * 1000),
    });
    return NextResponse.json(await response.json().catch(() => ({})), { status: response.status });
  } catch (error) {
    console.error(`meals/${path} failed: `, error);
    return say(504, "The server did not answer.");
  }
}

// ?day=2026-12-29: the list of that day. Without a day: what shows on every page.
export async function GET(request: NextRequest) {
  const day = request.nextUrl.searchParams.get("day");
  if (day === null) return askServer("fetchNews");
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? askServer("fetchDay", { day }) : say(400, "Which day?");
}

const STEPS = ["plates", "informed", "came", "answer"];

// { step, ... }: the rest goes to the server as it is, which checks it.
export async function POST(request: NextRequest) {
  const { step, ...body } = await request.json().catch(() => ({}));
  return STEPS.includes(step) ? askServer(step, {}, body) : say(400, "That is not something the meal list can do.");
}
