"use client";
import { useEffect } from "react";
import { useLiveOrders } from "@/app/components/orders/LiveOrdersProvider";
import { MEALS_CHANGED } from "@/app/lib/meals";

const WHILE_LIVE = 60 * 1000; // a meal begins without anybody doing something
const WHILE_NOT = 20 * 1000;

// Calls `look` at once, whenever something about the meals changed, and now and then.
export function useMealsChanged(look: () => void) {
  const { link } = useLiveOrders();
  const every = link === "live" ? WHILE_LIVE : WHILE_NOT;

  useEffect(() => {
    look();
    const lookedAtAgain = () => document.visibilityState === "visible" && look();
    window.addEventListener(MEALS_CHANGED, look);
    window.addEventListener("online", look);
    document.addEventListener("visibilitychange", lookedAtAgain);
    return () => {
      window.removeEventListener(MEALS_CHANGED, look);
      window.removeEventListener("online", look);
      document.removeEventListener("visibilitychange", lookedAtAgain);
    };
  }, [look]);

  useEffect(() => {
    const timer = setInterval(look, every);
    return () => clearInterval(timer);
  }, [look, every]);
}
