"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { refreshAccess } from "@/app/lib/staff/useAccess";

const HOUR = 60 * 60 * 1000;

// When somebody's access changes, their menu follows with the next page they open, or as soon as
// they look at the screen again. Once an hour is for a screen that nobody touches: asking also
// keeps it signed in.
export default function AccessWatcher() {
  const path = usePathname();
  const last = useRef(path);
  useEffect(() => {
    if (last.current === path) return; // the page has just asked by itself, see middleware.ts
    last.current = path;
    refreshAccess();
  }, [path]);

  useEffect(() => {
    const looked = () => document.visibilityState === "visible" && refreshAccess();
    const cameBack = (event: PageTransitionEvent) => event.persisted && refreshAccess();
    const hourly = setInterval(refreshAccess, HOUR);
    document.addEventListener("visibilitychange", looked);
    window.addEventListener("pageshow", cameBack);
    return () => {
      clearInterval(hourly);
      document.removeEventListener("visibilitychange", looked);
      window.removeEventListener("pageshow", cameBack);
    };
  }, []);
  return null;
}
