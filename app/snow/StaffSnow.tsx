"use client";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import Snow from "./Snow";

const SWITCHED = "snow-switched";
export const snowSwitched = () => window.dispatchEvent(new Event(SWITCHED));

// Over the page and the menu, below the windows and the messages. It is asked again with
// every page and whenever somebody comes back to the screen, so the switch reaches every computer.
//
// `menu`: the menu of a phone opens on top of everything, so it gets snow of its own.
// `spacer`: some pages end at the very bottom, so they get a little room for the pile.
export default function StaffSnow({ spacer, menu }: { spacer?: boolean; menu?: boolean }) {
  const path = usePathname();
  const [on, setOn] = useState(false);

  useEffect(() => {
    let old = false;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/admin/snow", { cache: "no-store" });
        const { snow } = await response.json();
        if (!old) setOn(snow === true);
      } catch {
        // No connection. It stays as it is.
      }
    };
    look();
    document.addEventListener("visibilitychange", look);
    window.addEventListener(SWITCHED, look);
    return () => {
      old = true;
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener(SWITCHED, look);
    };
  }, [path]);

  if (menu) return <Snow on={on} page="menu" highest={18} layer="z-10" className="inset-0" inside soon />;
  return (
    <>
      {on && spacer && <div aria-hidden="true" className="h-6 print:hidden" />}
      <Snow on={on} page={path} highest={22} layer="z-[55]" className="inset-x-0 bottom-0 top-[20%]" toTheEdge />
    </>
  );
}
