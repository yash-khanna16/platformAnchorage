"use client";
import React from "react";
import { useLiveOrders } from "./LiveOrdersProvider";

// Shown on every page, but only while new orders cannot reach this screen.
export default function LinkTrouble() {
  const { link } = useLiveOrders();
  // Hidden, but there to look up when someone says that orders do not come through.
  if (link !== "offline" && link !== "signed-out") return <div hidden data-order-alerts={link} />;
  return (
    <div role="status" className="px-10 max-md:px-4 py-2 text-sm bg-red-50 text-red-800 border-b border-red-300">
      {link === "offline" ? "No internet connection" : <a href="/admin/login?out=1" className="underline">Please log in again</a>}
    </div>
  );
}
