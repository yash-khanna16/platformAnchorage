// The settings of the Ordering page. An address and not a server action, for the same reasons as
// ../live-orders/route.ts: a change still arrives when somebody opens another page right after it.
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { tokenIn } from "@/app/lib/staff/session";
import loadConfig from "@/config/config";

export const dynamic = "force-dynamic";

const say = (code: number, message: string) => NextResponse.json({ message }, { status: code });

async function askServer(path: string, body?: object) {
  const token = tokenIn(cookies());
  if (!token) return say(401, "Please sign in again.");
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/admin/cos/${path}`, {
      method: body ? "POST" : "GET",
      headers: { token, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10 * 1000),
    });
    return NextResponse.json(await response.json().catch(() => ({})), { status: response.status });
  } catch (error) {
    console.error(`${path} failed: `, error);
    return say(504, "The server did not answer.");
  }
}

export async function GET() {
  return askServer("fetchOrderingSettings");
}

// { part, name, was, now }: goes to the server as it is, which checks it.
export async function POST(request: NextRequest) {
  return askServer("changeOrderingSettings", await request.json().catch(() => ({})));
}
