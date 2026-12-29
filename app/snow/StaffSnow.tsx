"use client";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import Snow from "./Snow";

const SWITCHED = "snow-switched";
export const snowSwitched = () => window.dispatchEvent(new Event(SWITCHED));

// Below the menu, the windows and the messages, see the z-index there. It is asked again with
// every page and whenever somebody comes back to the screen, so the switch reaches every computer.
//
// `spacer`: on a phone some pages end with a button at the very bottom. They get a little room there.
export default function StaffSnow({ className, spacer }: { className: string; spacer?: boolean }) {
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

  return (
    <>
      {on && spacer && <div aria-hidden="true" className="h-3 lg:hidden print:hidden" />}
      <Snow on={on} page={path} highest={12} className={`z-30 ${className}`} />
    </>
  );
}
