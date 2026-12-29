"use client";
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { MealNews, MealTrouble, readMealNews, sendMeals } from "@/app/lib/meals";
import { refreshAccess, useAccess } from "@/app/lib/staff/useAccess";
import { useMealsChanged } from "./useMealsChanged";

const NOTHING: MealNews = { requests: [], reminder: null };

type LiveMealNews = MealNews & { answer: (id: string, add: boolean) => Promise<boolean> };
const MealNewsContext = createContext<LiveMealNews | null>(null);

// What the meals want from the front desk, whatever page is open.
export function useMealNews() {
  const value = useContext(MealNewsContext);
  if (!value) throw new Error("useMealNews needs a MealNewsProvider above it");
  return value;
}

export function MealNewsProvider({ children }: { children: React.ReactNode }) {
  const [news, setNews] = useState(NOTHING);
  // One request at a time, so an older answer never brings back a question that is answered.
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const willLook = useRef(false);
  const allowed = useAccess()("meals");

  const look = useCallback(() => {
    if (willLook.current) return;
    willLook.current = true;
    line.current = line.current.then(async () => {
      willLook.current = false;
      try {
        setNews(await readMealNews());
      } catch (trouble) {
        if (trouble instanceof MealTrouble && trouble.isRefused) refreshAccess();
      }
    });
  }, []);
  useMealsChanged(look, allowed);

  const answer = useCallback((id: string, add: boolean) => {
    const sent = line.current.then(async () => {
      try {
        setNews(await sendMeals<MealNews>("answer", { id, add }));
        return true;
      } catch {
        return false;
      }
    });
    line.current = sent;
    return sent;
  }, []);

  const value = useMemo(() => ({ ...(allowed ? news : NOTHING), answer }), [allowed, news, answer]);
  return <MealNewsContext.Provider value={value}>{children}</MealNewsContext.Provider>;
}
