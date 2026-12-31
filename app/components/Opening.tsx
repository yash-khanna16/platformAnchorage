"use client";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircularProgress } from "@mui/joy";

type Opening = {
  open: (address: string, name: string) => void;
  address: string | null; // the page that is on its way
};

const OpeningContext = createContext<Opening | null>(null);

export function useOpening() {
  const value = useContext(OpeningContext);
  if (!value) throw new Error("useOpening needs an OpeningProvider above it");
  return value;
}

// Opens portal pages and says so until the page is there. On a weak line that takes
// seconds, and without a sign people tap again and again.
export function OpeningProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [waiting, startWaiting] = useTransition();
  const [page, setPage] = useState({ address: "", name: "" });
  const onItsWay = useRef("");

  useEffect(() => {
    if (!waiting) onItsWay.current = "";
  }, [waiting]);

  const open = useCallback<Opening["open"]>(
    (address, name) => {
      // A second tap on the same page changes nothing. A tap on another page wins. From one message or
      // one day, the page itself is another one.
      if (address === (onItsWay.current || window.location.pathname + window.location.search)) return;
      onItsWay.current = address;
      setPage({ address, name });
      startWaiting(() => router.push(address));
    },
    [router]
  );

  return (
    <OpeningContext.Provider value={{ open, address: waiting ? page.address : null }}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed z-[60] top-[86px] lg:top-5 inset-x-0 lg:left-60 xl:left-80 flex justify-center"
      >
        {waiting && (
          // Quick pages open without a flash of this.
          <div className="opening flex items-center gap-x-3 rounded-full border bg-white shadow-lg px-4 py-2 text-sm font-medium">
            <CircularProgress size="sm" sx={{ "--CircularProgress-size": "20px" }} />
            Opening {page.name}
          </div>
        )}
      </div>
    </OpeningContext.Provider>
  );
}
