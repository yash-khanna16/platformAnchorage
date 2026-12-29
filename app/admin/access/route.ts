// What is open for the person who is signed in. The screens ask here while they are in use, see
// AccessWatcher. It also hands out the new token when the old one gets old.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { askWho, remember, tokenIn } from "@/app/lib/staff/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const staff = await askWho(tokenIn(cookies()));
  if (staff.state !== "in") return NextResponse.json({}, { status: staff.state === "out" ? 401 : 503 });
  remember(cookies(), staff);
  return NextResponse.json({ open: staff.open });
}
