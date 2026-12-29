// Whether it snows, a switch on the Ordering page. The login page asks too, so it needs no login.
// Without an answer it doesn't snow.
import { NextResponse } from "next/server";
import loadConfig from "@/config/config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/ordering/snow`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const { snow } = response.ok ? await response.json() : { snow: false };
    return NextResponse.json({ snow: snow === true });
  } catch {
    return NextResponse.json({ snow: false });
  }
}
