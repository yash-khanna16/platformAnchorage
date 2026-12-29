"use client";
import React, { useEffect, useState } from "react";
import { useAccess } from "@/app/lib/staff/useAccess";

const CHANGED = "low-ratings-changed";
export const lowRatingsChanged = () => window.dispatchEvent(new Event(CHANGED));

// The number of low ratings nobody has followed up yet, beside "Feedbacks" in the menu.
export default function LowRatingsBadge() {
  const [open, setOpen] = useState(0);
  const allowed = useAccess()("reports");

  useEffect(() => {
    if (!allowed) return;
    const look = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/admin/low-ratings", { cache: "no-store" });
        if (response.ok) setOpen(Number((await response.json()).open) || 0);
      } catch {
        // keep the last number and try again in a minute
      }
    };
    look();
    const timer = setInterval(look, 60 * 1000);
    window.addEventListener(CHANGED, look);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      window.removeEventListener(CHANGED, look);
      document.removeEventListener("visibilitychange", look);
    };
  }, [allowed]);

  if (open === 0) return null;
  return <div className="bg-red-600 text-white px-2 rounded-full">{open}</div>;
}
