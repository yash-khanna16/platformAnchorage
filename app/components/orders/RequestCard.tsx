"use client";
import React, { useState } from "react";
import { Cancel, CheckCircle, RemoveCircle } from "@mui/icons-material";
import { IconButton } from "@mui/material";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { clockTime, counted, dayName, priceOf, whenOf } from "@/app/lib/orders/requests";
import { placedAt, ringsAt, wantedAt } from "@/app/lib/orders/rules";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { useLiveOrders, useServerTime } from "./LiveOrdersProvider";
import type { OpenCardProps } from "./OrderCard";
import { Line, Note, When } from "./RequestParts";

// What a guest asked the front desk for, until it is done.
export function OpenRequestCard({ order, onAsk, onMessage }: OpenCardProps) {
  const { takeStep } = useLiveOrders();
  const now = useServerTime(5 * 1000);
  const [busy, setBusy] = useState(false);
  const accepted = order.status === "Accepted";
  // Done before its time would mean that nobody is reminded of it, so that button comes only then.
  const canBeDone = accepted && (wantedAt(order) === null || now >= ringsAt(order));

  const run = async (step: "accept" | "deliver", done: string) => {
    if (busy || sayViewOnly()) return;
    setBusy(true);
    const result = await takeStep(step, order);
    setBusy(false);
    onMessage(result.ok ? done : result.message);
  };
  const button = (text: string, onClick: () => void) => (
    <button disabled={busy} onClick={onClick} className="min-h-[50px] w-full rounded-2xl border border-current text-green-700 hover:bg-green-50">
      {text}
    </button>
  );

  return (
    <Card order={order}>
      <IconButton onClick={() => onAsk("reason", order)} className="!absolute right-1 top-1 !m-0" aria-label="Can't do it">
        <Cancel className="text-red-700" />
      </IconButton>
      <Note order={order} />
      <When order={order} now={now} className="rounded-xl" />
      {!accepted && <Line amber left="Not accepted yet" right={`sent ${clockTime(placedAt(order))}`} className="rounded-xl" />}
      {!accepted && button("Accept", () => run("accept", `Request from room ${order.room} accepted`))}
      {canBeDone && button("Done", () => run("deliver", `Request from room ${order.room} done`))}
    </Card>
  );
}

// One in the history. Not every one was done: some were never accepted.
export function FinishedRequestCard({ order }: { order: OrderType }) {
  const done = order.status === "Delivered";
  const wanted = whenOf(order, 0);
  return (
    <Card order={order} grey>
      <Note order={order} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5">
          {done ? <CheckCircle fontSize="small" className="text-green-600" /> : <RemoveCircle fontSize="small" className="text-red-700" />}
          {done ? "Done" : "Never accepted"}
        </span>
        <span>
          Sent {dayName(placedAt(order))}, {clockTime(placedAt(order))}
        </span>
        {wanted && <span>For {wanted[0]}</span>}
      </div>
    </Card>
  );
}

function Card({ order, grey = false, children }: { order: OrderType; grey?: boolean; children: React.ReactNode }) {
  return (
    <div
      data-order={order.order_id}
      className={`relative w-full space-y-3.5 rounded-3xl border bg-white p-5 font-medium text-order-text shadow-md ${grey ? "grayscale-[90%] dark:grayscale-0 dark:[&>*]:grayscale-[90%]" : ""}`}
    >
      <div className={`flex items-center gap-x-3.5 ${grey ? "" : "pr-8"}`}>
        <div className="shrink-0 rounded-lg border px-2 py-1 text-2xl text-green-600">{order.room}</div>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold leading-6 text-slate-800 [overflow-wrap:anywhere]">{order.items.map(counted).join(", ")}</div>
          <div className="text-sm">{[order.guest_name, priceOf(order)].filter(Boolean).join(" · ")}</div>
        </div>
      </div>
      {children}
    </div>
  );
}
