// For the addresses under app/admin that pass on what a page asks and changes.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import loadConfig from "@/config/config";
import { tokenIn } from "./session";

export const say = (code: number, message: string, headers?: HeadersInit) => NextResponse.json({ message }, { status: code, headers });

// With a body it is a change. `path` begins after /api/.
export async function askServer(path: string, body?: object, headers: Record<string, string> = {}) {
  const token = tokenIn(cookies());
  if (!token) return say(401, "Please sign in again.", { "staff-access": "signed-out" });
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/${path}`, {
      method: body ? "POST" : "GET",
      headers: { token, "Content-Type": "application/json", ...headers },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10 * 1000),
    });
    const access = response.headers.get("staff-access"); // why somebody was refused
    return NextResponse.json(await response.json().catch(() => ({})), { status: response.status, headers: access ? { "staff-access": access } : {} });
  } catch (error) {
    console.error(`${path.split("?")[0]} failed: `, error);
    return say(504, "The server did not answer.");
  }
}
