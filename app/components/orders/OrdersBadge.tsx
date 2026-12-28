"use client";
import React from "react";
import { useLiveOrders } from "./LiveOrdersProvider";

// The number of open orders beside "Orders" in the menu. Red while one waits to be accepted.
export default function OrdersBadge() {
  const { orders } = useLiveOrders();
  if (orders.length === 0) return null;
  const allAccepted = orders.every((order) => order.status === "Accepted");
  return <div className={`${allAccepted ? "bg-blue-600" : "bg-red-600"} text-white px-2 rounded-full`}>{orders.length}</div>;
}
