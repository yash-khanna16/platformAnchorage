"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { fetchWaiting, Waiting } from "@/app/lib/messages";
import { useAccess } from "@/app/lib/staff/useAccess";
import { useMessagesChanged } from "./useMessagesChanged";

type Messages = {
  waiting: Waiting[]; // what the front desk has to do now, the next pick-up first
  show: (window: React.ReactElement) => void; // on top of the one that is open
};
const MessagesContext = createContext<Messages | null>(null);

export function useMessages() {
  const value = useContext(MessagesContext);
  if (!value) throw new Error("useMessages needs a MessagesProvider above it");
  return value;
}

type Own = { close: () => void; turnInto: (window: React.ReactElement) => void };
const OwnContext = createContext<Own>({ close: () => {}, turnInto: () => {} });
// For a window that was opened with `show`.
export const useOwnWindow = () => useContext(OwnContext);

// Knows on every page what waits now, and holds the windows about messages. They lie above the pages, so
// that one stays open while the page below it changes.
export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [windows, setWindows] = useState<{ id: number; window: React.ReactElement }[]>([]);
  const looks = useRef(0);
  const opened = useRef(0);
  const has = useAccess();
  const allowed = has("bookings") || has("transport");

  const look = useCallback(async () => {
    const own = ++looks.current;
    const answer = await fetchWaiting();
    if (answer.ok && own === looks.current) setWaiting(answer.data); // else a later look knows better
  }, []);
  useEffect(() => {
    if (allowed) look();
  }, [look, allowed]);
  useMessagesChanged(look, allowed);

  const show = useCallback((window: React.ReactElement) => setWindows((all) => [...all, { id: ++opened.current, window }]), []);
  const value = useMemo(() => ({ waiting: allowed ? waiting : [], show }), [allowed, waiting, show]);
  // Only the top one is there. The one below it opens afresh, and so it knows what was changed meanwhile.
  const top = windows[windows.length - 1];
  const own = useMemo<Own>(
    () => ({
      close: () => setWindows((all) => all.filter((one) => one.id !== top?.id)),
      turnInto: (window) => setWindows((all) => all.map((one) => (one.id === top?.id ? { id: ++opened.current, window } : one))),
    }),
    [top?.id]
  );

  return (
    <MessagesContext.Provider value={value}>
      {children}
      {top && (
        <OwnContext.Provider key={top.id} value={own}>
          {top.window}
        </OwnContext.Provider>
      )}
    </MessagesContext.Provider>
  );
}
