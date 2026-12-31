"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { insist } from "@/app/lib/insist";
import { Link, Snapshot, startOrderFeed } from "@/app/lib/orders/feed";
import { MealIds, NO_MEAL_IDS, oldestFirst } from "@/app/lib/orders/rules";
import { refreshAccess, useAccess } from "@/app/lib/staff/useAccess";

export type Step = "accept" | "deliver" | "delay" | "reject" | "remove";
export type StepResult = { ok: boolean; message: string };

type LiveOrders = {
  orders: OrderType[]; // everything still open, oldest first
  loaded: boolean;
  link: Link;
  mealIds: MealIds;
  closed: number; // goes up whenever an open order is finished or removed
  now: () => number; // the server's clock, in case this computer's is wrong
  refresh: () => void;
  changedHere: (order_id: string) => boolean; // did this screen just change it?
  takeStep: (step: Step, order: OrderType, details?: { delay?: number; reason?: string; tellGuest?: boolean }) => Promise<StepResult>;
};

const LiveOrdersContext = createContext<LiveOrders | null>(null);

export function useLiveOrders() {
  const value = useContext(LiveOrdersContext);
  if (!value) throw new Error("useLiveOrders needs a LiveOrdersProvider above it");
  return value;
}

// The server's time, refreshed as often as asked.
export function useServerTime(every = 1000) {
  const { now } = useLiveOrders();
  const [time, setTime] = useState(now);
  useEffect(() => {
    setTime(now());
    const timer = setInterval(() => setTime(now()), every);
    return () => clearInterval(timer);
  }, [now, every]);
  return time;
}

// A list that was already on its way when this screen changed an order does not know
// about the change yet. For these few seconds, what was done here wins.
const TRUST_THIS_SCREEN_FOR = 10 * 1000;
type Change = { until: number; apply: (order: OrderType) => OrderType | null };

const effectOf: Record<Step, (now: number, delay?: number) => Change["apply"]> = {
  accept: (now) => (order) => (order.status === "Placed" ? { ...order, status: "Accepted", accepted_at: new Date(now).toISOString() } : order),
  delay: (_, delay) => (order) => ({ ...order, delay: delay ?? order.delay }),
  deliver: () => () => null,
  reject: () => () => null,
  remove: () => () => null,
};

export function LiveOrdersProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<OrderType[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [link, setLink] = useState<Link>("connecting");
  const [mealIds, setMealIds] = useState(NO_MEAL_IDS);
  const [closed, setClosed] = useState(0);
  const feed = useRef<ReturnType<typeof startOrderFeed> | null>(null);
  const clockOffset = useRef(0);
  const changes = useRef(new Map<string, Change>());
  const known = useRef<OrderType[]>([]);
  const askedAway = useRef(new Map<string, number>()); // how often this page asked to take an order away
  const allowed = useAccess()("orders");

  const show = useCallback((list: OrderType[]) => {
    const next = list
      .map((order) => {
        const change = changes.current.get(order.order_id);
        return change && change.until > Date.now() ? change.apply(order) : order;
      })
      .filter((order): order is OrderType => order !== null)
      .sort(oldestFirst);
    if (known.current.some((before) => !next.some((order) => order.order_id === before.order_id))) {
      setClosed((count) => count + 1);
    }
    known.current = next;
    setOrders(next);
  }, []);

  // For when nobody is signed in any more, or not somebody who may see the orders.
  const clear = useCallback(() => {
    known.current = [];
    setOrders([]);
    setLoaded(false);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    const running = startOrderFeed({
      link: (next) => {
        setLink(next);
        if (next === "signed-out") clear();
      },
      closed: refreshAccess,
      orders: (snapshot: Snapshot) => {
        clockOffset.current = snapshot.now - Date.now();
        setMealIds(snapshot.mealIds);
        setLoaded(true);
        show(snapshot.orders);
      },
    });
    feed.current = running;
    return () => {
      running.stop();
      feed.current = null;
      setLink("connecting"); // nobody waits for orders any more, so no warning may stay
      clear();
    };
  }, [allowed, show, clear]);

  const now = useCallback(() => Date.now() + clockOffset.current, []);
  const refresh = useCallback(() => void feed.current?.ask(), []);
  const changedHere = useCallback((id: string) => (changes.current.get(id)?.until ?? 0) > Date.now(), []);

  const takeStep = useCallback<LiveOrders["takeStep"]>(
    async (step, order, details = {}) => {
      let result: StepResult;
      const away = step === "reject" || step === "remove";
      const asked = () => askedAway.current.get(order.order_id) ?? 0;
      try {
        // The server takes a step only once, however often it arrives.
        const { ok, message } = await insist(async (signal) => {
          if (away) askedAway.current.set(order.order_id, asked() + 1);
          const response = await fetch("/admin/live-orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ step, order_id: order.order_id, ...details }),
            signal,
          });
          const answer = await response.json().catch(() => ({}));
          // Asked more than once and it is gone: one of them got through, only its answer got stuck.
          const gone = away && response.status === 404 && asked() > 1;
          return { ok: response.ok || gone, message: answer.message };
        });
        result = { ok, message: message ?? "Something went wrong. Please try again." };
        if (ok) {
          changes.current.set(order.order_id, {
            until: Date.now() + TRUST_THIS_SCREEN_FOR,
            apply: effectOf[step](now(), details.delay),
          });
          show(known.current);
        }
      } catch {
        result = { ok: false, message: "No connection. Please try again." };
      }
      feed.current?.ask();
      return result;
    },
    [show, now]
  );

  const value = useMemo(
    () => ({ orders, loaded, link, mealIds, closed, now, refresh, changedHere, takeStep }),
    [orders, loaded, link, mealIds, closed, now, refresh, changedHere, takeStep]
  );
  return <LiveOrdersContext.Provider value={value}>{children}</LiveOrdersContext.Provider>;
}
