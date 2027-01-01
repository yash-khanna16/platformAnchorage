// Which weather it is, chosen on the Ordering page. The login page asks too, so it needs no login.
// Without an answer there is none. Pages that are still open from before know only `snow`.
import { NextResponse } from "next/server";
import loadConfig from "@/config/config";
import { seasonOf } from "@/app/weather/seasons";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/ordering/snow`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const season = seasonOf(response.ok ? await response.json() : null);
    return NextResponse.json({ snow: season === "snow", weather: season });
  } catch {
    return NextResponse.json({ snow: false, weather: null });
  }
}
