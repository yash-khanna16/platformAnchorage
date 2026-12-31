"use client";
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { answerGuest, MealNews, MealTrouble, readMealNews } from "@/app/lib/meals";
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
  // What was answered here. A look from just before can arrive later, and must not ask again.
  const [answered, setAnswered] = useState<string[]>([]);
  const line = useRef<Promise<unknown>>(Promise.resolve()); // one look at a time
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

  // Not in that line: on a bad connection a look can take a while. And while the answer is on its way,
  // a look may find that a colleague was faster.
  const answer = useCallback(async (id: string, add: boolean) => {
    try {
      const after = await answerGuest(id, add);
      setAnswered((before) => [...before, id]);
      setNews(after);
      return true;
    } catch {
      return false;
    }
  }, []);

  const value = useMemo(() => {
    const { requests, reminder } = allowed ? news : NOTHING;
    return { requests: requests.filter(({ id }) => !answered.includes(id)), reminder, answer };
  }, [allowed, news, answered, answer]);
  return <MealNewsContext.Provider value={value}>{children}</MealNewsContext.Provider>;
}
