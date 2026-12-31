// Orders for the staff screens.
//
// The browser asks here instead of asking the server itself. The server's address and the
// ids of the included meals are read while the app is running: the live app is built
// without its settings, so anything the browser reads from them comes out empty.
//
// It is an address and not a server action because Next.js runs server actions one at a
// time and drops the waiting ones when someone opens another page.
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import loadConfig from "@/config/config";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { whenOf } from "@/app/lib/orders/requests";
import { isOpen, MealIds } from "@/app/lib/orders/rules";
import { tokenIn } from "@/app/lib/staff/session";

export const dynamic = "force-dynamic";

const NOT_SIGNED_IN = [400, 401, 403]; // how the server answers a login it does not accept
const isClosed = (response: Response) => response.headers.get("staff-access") === "closed";

const say = (code: number, message: string) => NextResponse.json({ message }, { status: code });

async function askServer(path: string, headers: Record<string, string>) {
  const { BACKEND_URL } = await loadConfig();
  return fetch(`${BACKEND_URL}/api/admin/cos/${path}`, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(10 * 1000),
  });
}

const mealIds = (): MealIds => ({
  breakfast: {
    veg: process.env.NEXT_PUBLIC_BREAKFAST_VEG_ID ?? "",
    nonVeg: process.env.NEXT_PUBLIC_BREAKFAST_NON_VEG_ID ?? "",
  },
  lunch: {
    veg: process.env.NEXT_PUBLIC_LUNCH_VEG_ID ?? "",
    nonVeg: process.env.NEXT_PUBLIC_LUNCH_NON_VEG_ID ?? "",
  },
  dinner: {
    veg: process.env.NEXT_PUBLIC_DINNER_VEG_ID ?? "",
    nonVeg: process.env.NEXT_PUBLIC_DINNER_NON_VEG_ID ?? "",
  },
  tea: process.env.NEXT_PUBLIC_TEA_ID ?? "",
});

// A page that was opened before guests could choose a time has no place for it, so there it stands in the note.
// The pages of today say ?times=1. This can go once nobody has such an old page open any more.
const forOldPage = (order: OrderType, now: number): OrderType =>
  order.wanted_at ? { ...order, remarks: [`For ${whenOf(order, now)?.[0]}`, order.remarks].filter(Boolean).join(". ") } : order;

// The open orders, or with ?finished=1 the history.
export async function GET(request: NextRequest) {
  const token = tokenIn(cookies());
  if (!token) return say(401, "Please sign in.");
  try {
    const response = await askServer("fetchAllOrders", { token });
    if (isClosed(response)) return say(403, "You don't have access to the orders.");
    if (NOT_SIGNED_IN.includes(response.status)) return say(401, "Please sign in.");
    if (!response.ok) return say(502, "The server could not load the orders.");

    const all: OrderType[] = await response.json();
    const now = Date.now();
    const finished = request.nextUrl.searchParams.has("finished");
    const orders = all.filter((order) => isOpen(order, now) !== finished);
    const { BACKEND_URL } = await loadConfig();
    return NextResponse.json({
      orders: request.nextUrl.searchParams.has("times") ? orders : orders.map((order) => forOldPage(order, now)),
      now,
      mealIds: mealIds(),
      server: { url: BACKEND_URL, token },
    });
  } catch (error) {
    console.error("Could not load the orders: ", error);
    return say(504, "The server did not answer.");
  }
}

// One step for one order.
//   { step: "accept" | "deliver", order_id }
//   { step: "delay", order_id, delay }     total minutes on top of the preparation time
//   { step: "reject", order_id, reason }   only works while the order waits to be accepted
//   { step: "remove", order_id, reason }   works at any time
// With `tellGuest` the guest reads the reason, so the form has to say so. The server does it for requests only.
export async function POST(request: NextRequest) {
  const token = tokenIn(cookies());
  if (!token) return say(401, "Please sign in again.");

  const { step, order_id, delay, reason, tellGuest } = await request.json().catch(() => ({}));
  if (!/^\d+$/.test(String(order_id))) return say(400, "Which order?");
  const orderid = String(order_id);
  // Headers can only carry plain letters, and phones type curly quotes.
  const why = { reason: encodeURIComponent(String(reason ?? "").slice(0, 500)), ...(tellGuest === true ? { reasonforguest: "true" } : {}) };

  const steps: Record<string, [path: string, headers: Record<string, string>]> = {
    accept: ["updateOrderStatus", { orderid, status: "Accepted" }],
    deliver: ["updateOrderStatus", { orderid, status: "Delivered" }],
    delay: ["updateDelay", { orderid, delay: String(delay) }],
    reject: ["deleteOrder", { orderid, ...why, reject: "true", onlyifwaiting: "true" }],
    remove: ["deleteOrder", { orderid, ...why, reject: "true" }],
  };
  const chosen = steps[step];
  if (!chosen) return say(400, "That is not something an order can do.");
  if (step === "delay" && !(Number.isInteger(delay) && delay >= 0 && delay <= 7 * 24 * 60)) {
    return say(400, "Please enter the minutes as a whole number.");
  }

  try {
    const response = await askServer(chosen[0], { token, ...chosen[1] });
    if (isClosed(response)) return say(403, "You don't have access to the orders.");
    if ([401, 403].includes(response.status) && response.headers.get("staff-access") !== "view-only") return say(401, "Please sign in again.");
    const { message, status, changed } = await response.json().catch(() => ({}));
    return NextResponse.json({ message, status, changed }, { status: response.status });
  } catch (error) {
    console.error(`Could not ${step} order ${orderid}: `, error);
    return say(504, "The server did not answer. Please check the order before trying again.");
  }
}
