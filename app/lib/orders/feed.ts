// Keeps the open orders on a staff screen up to date.
//
// The server rings whenever an order changes, and this then asks for the orders again.
// While the server cannot ring (no internet, a restart), this asks by itself every 20
// seconds. It also asks as soon as the connection is back or the screen is looked at
// again, so an order that came in meanwhile still shows.
import { io, Socket } from "socket.io-client";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { insist } from "@/app/lib/insist";
import { MEALS_CHANGED } from "@/app/lib/meals";
import { MealIds } from "./rules";

export type Snapshot = {
  orders: OrderType[];
  now: number; // the server's clock
  mealIds: MealIds;
  server: { url: string; token: string };
};

// connecting: starting up, or reconnecting after a short drop
// live:       the server rings for every change
// checking:   the server cannot ring, so this asks every 20 seconds
// offline:    nothing gets through
export type Link = "connecting" | "live" | "checking" | "offline" | "signed-out";

const WHILE_LIVE = 2 * 60 * 1000; // only a safety net
const WHILE_NOT = 20 * 1000;
const SAY_NOTHING_FOR = 10 * 1000; // most drops are over before anyone needs to know

async function readOrders(signal: AbortSignal): Promise<{ status: number; snapshot: Snapshot | null }> {
  const response = await fetch("/admin/live-orders?times=1", { cache: "no-store", signal });
  return { status: response.status, snapshot: response.ok ? await response.json() : null };
}

type Listener = { orders: (snapshot: Snapshot) => void; link: (link: Link) => void; closed: () => void };

export function startOrderFeed(tell: Listener) {
  let socket: Socket | null = null;
  let token = "";
  let rings = false; // the server has promised to ring
  let reachable = true;
  let signedOut = false;
  let quiet = true;
  let asking: AbortController | null = null;
  let askAgain = false;
  let stopped = false;
  let nextAsk: ReturnType<typeof setTimeout>;
  let quietEnds: ReturnType<typeof setTimeout>;

  function report() {
    if (stopped) return;
    if (signedOut) tell.link("signed-out");
    else if (rings && reachable) tell.link("live");
    else if (quiet) tell.link("connecting");
    else tell.link(reachable ? "checking" : "offline");
  }

  function sayNothingForNow() {
    quiet = true;
    clearTimeout(quietEnds);
    quietEnds = setTimeout(() => {
      quiet = false;
      report();
    }, SAY_NOTHING_FOR);
  }

  async function ask() {
    if (stopped) return;
    if (asking) {
      askAgain = true; // something changed while we were asking
      return;
    }
    clearTimeout(nextAsk);
    asking = new AbortController();
    try {
      const { status, snapshot } = await insist(readOrders, asking);
      if (status === 403 && !stopped) tell.closed(); // no access to the orders any more
      signedOut = status === 401;
      reachable = !!snapshot || [401, 403].includes(status);
      if (snapshot) {
        if (stopped) return;
        tell.orders(snapshot);
        connect(snapshot.server);
      }
    } catch {
      reachable = false;
    } finally {
      asking = null;
      if (!stopped) {
        report();
        if (askAgain) {
          askAgain = false;
          ask();
        } else {
          nextAsk = setTimeout(ask, rings && reachable ? WHILE_LIVE : WHILE_NOT);
        }
      }
    }
  }

  function connect(server: Snapshot["server"]) {
    token = server.token;
    if (socket || !server.url) return;
    socket = io(server.url, { auth: (give) => give({ token }), reconnectionDelayMax: 10 * 1000 });
    socket.on("staff_ready", () => {
      rings = true;
      report();
      ask();
      mealsChanged(); // perhaps, while it could not ring
    });
    socket.on("orders_changed", ask);
    socket.on("meals_changed", mealsChanged);
    socket.on("disconnect", (reason) => {
      lost();
      if (reason === "io server disconnect") socket?.connect();
    });
    socket.on("connect_error", () => {
      lost();
      if (!socket?.active) {
        // Refused, not dropped. Start afresh the next time we ask, perhaps with a new login.
        socket?.close();
        socket = null;
      }
    });
  }

  // The meal list hangs on the same bell, see app/lib/meals.ts.
  const mealsChanged = () => window.dispatchEvent(new Event(MEALS_CHANGED));

  function lost() {
    if (!rings) return;
    rings = false;
    sayNothingForNow();
    report();
    ask();
  }

  function lookedAtAgain() {
    if (document.visibilityState !== "visible") return;
    if (socket && !socket.connected) socket.connect();
    ask();
  }

  sayNothingForNow();
  report();
  ask();
  document.addEventListener("visibilitychange", lookedAtAgain);
  window.addEventListener("online", lookedAtAgain);

  return {
    ask,
    stop() {
      stopped = true;
      clearTimeout(nextAsk);
      clearTimeout(quietEnds);
      asking?.abort();
      socket?.close();
      document.removeEventListener("visibilitychange", lookedAtAgain);
      window.removeEventListener("online", lookedAtAgain);
    },
  };
}
