"use client";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import { Season, seasonOf } from "./seasons";
import Weather from "./Weather";

const SWITCHED = "weather-switched";
export const weatherSwitched = () => window.dispatchEvent(new Event(SWITCHED));

// Over the page and the menu, below the windows and the messages. It is asked again with
// every page and whenever somebody comes back to the screen, so the switch reaches every computer.
//
// `menu`: the menu of a phone opens on top of everything, so it gets weather of its own.
// `spacer`: some pages end at the very bottom, so they get a little room for what lies there.
export default function StaffWeather({ spacer, menu }: { spacer?: boolean; menu?: boolean }) {
  const path = usePathname();
  const [season, setSeason] = useState<Season | null>(null);

  useEffect(() => {
    let old = false;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/admin/snow", { cache: "no-store" });
        const answer = await response.json();
        if (!old) setSeason(seasonOf(answer));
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

  if (menu) return <Weather season={season} page="menu" highest={18} layer="z-10" className="inset-0" inside soon />;
  return (
    <>
      {season && spacer && <div aria-hidden="true" className="h-6 print:hidden" />}
      <Weather season={season} page={path} highest={22} layer="z-[55]" className="inset-x-0 bottom-0 top-[20%]" toTheEdge />
    </>
  );
}
