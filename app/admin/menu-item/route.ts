// Saves changes of a dish on Manage Items. An address and not a server action, because the page sends
// the same change again when a try hangs, and actions wait for each other.
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { tokenIn } from "@/app/lib/staff/session";
import loadConfig from "@/config/config";

export const dynamic = "force-dynamic";

const say = (code: number, message: string) => NextResponse.json({ message }, { status: code });

// { item_id, was, now }: goes to the server as it is, which checks it.
export async function POST(request: NextRequest) {
  const token = tokenIn(cookies());
  if (!token) return say(401, "Please sign in again.");
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/admin/cos/changeItem`, {
      method: "POST",
      headers: { token, "Content-Type": "application/json" },
      body: JSON.stringify(await request.json().catch(() => ({}))),
      cache: "no-store",
      signal: AbortSignal.timeout(10 * 1000),
    });
    return NextResponse.json(await response.json().catch(() => ({})), { status: response.status });
  } catch (error) {
    console.error("changeItem failed: ", error);
    return say(504, "The server did not answer.");
  }
}
