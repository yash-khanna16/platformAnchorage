"use client";
import React, { useState } from "react";
import { Cancel, CheckCircle, HourglassTop, RemoveCircle, Warning } from "@mui/icons-material";
import { Alert } from "@mui/joy";
import { IconButton } from "@mui/material";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { dayAndTime, dueAt, isMealOrder, placedAt, stageOf } from "@/app/lib/orders/rules";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { useLiveOrders, useServerTime } from "./LiveOrdersProvider";
import OrderItems from "./OrderItems";

export type OpenCardProps = {
  order: OrderType;
  onAsk: (what: "reason" | "delay", order: OrderType) => void;
  onMessage: (text: string) => void;
};

// An order that still needs something: to be accepted, prepared or delivered.
export function OpenOrderCard({ order, onAsk, onMessage }: OpenCardProps) {
  const { takeStep, mealIds } = useLiveOrders();
  const [busy, setBusy] = useState(false);
  const accepted = order.status === "Accepted";

  const run = async (step: "accept" | "deliver", done: string) => {
    if (busy || sayViewOnly()) return;
    setBusy(true);
    const result = await takeStep(step, order);
    setBusy(false);
    onMessage(result.ok ? done : result.message);
  };

  return (
    <Card
      order={order}
      status={accepted ? "Accepted" : "Not accepted yet"}
      note={
        order.delay > 0 &&
        (isMealOrder(order, mealIds) ? `Meal Scheduled for ${dayAndTime(dueAt(order))}` : `Order Delayed for ${order.delay} mins`)
      }
    >
      {accepted ? (
        <>
          <IconButton onClick={() => onAsk("reason", order)} className="!absolute -top-2 -right-3" aria-label="Delete order">
            <Cancel className="text-red-700 text-lg" />
          </IconButton>
          <TimeLeft order={order} />
          <div className="flex space-x-3 lg:ml-6 my-3">
            <button disabled={busy} onClick={() => run("deliver", `Order ${order.order_id} delivered`)} className="w-full py-3 border border-current hover:bg-green-50 text-green-700 rounded-2xl">
              Set as Delivered
            </button>
            <button disabled={busy} onClick={() => onAsk("delay", order)} className="w-full py-3 border text-white hover:bg-red-600 border-red-500 bg-red-500 rounded-2xl">
              Delay Order
            </button>
          </div>
        </>
      ) : (
        <div className="flex space-x-3 lg:ml-6 my-3">
          <button disabled={busy} onClick={() => run("accept", `Order ${order.order_id} accepted`)} className="w-full py-3 border border-current hover:bg-green-50 text-green-700 rounded-2xl">
            Accept
          </button>
          <button disabled={busy} onClick={() => onAsk("reason", order)} className="w-full py-3 border text-white hover:bg-red-600 border-red-500 bg-red-500 rounded-2xl">
            Reject
          </button>
        </div>
      )}
    </Card>
  );
}

// An order in the history. Not every one was delivered: some were never accepted.
export function FinishedOrderCard({ order }: { order: OrderType }) {
  const delivered = order.status === "Delivered";
  return (
    <Card order={order} status={delivered ? "Accepted" : "Never accepted"} grey>
      {delivered && (
        <div className="md:ml-6 my-2 font-medium text-white bg-order-bar rounded-2xl py-4 text-center">Delivered</div>
      )}
    </Card>
  );
}

const ICONS = {
  Accepted: <CheckCircle className="scale-[80%] text-green-600" />,
  "Not accepted yet": <HourglassTop className="scale-[80%] text-yellow-600" />,
  "Never accepted": <RemoveCircle className="scale-[80%] text-red-700" />,
};

type CardProps = { order: OrderType; status: keyof typeof ICONS; note?: React.ReactNode; grey?: boolean; children: React.ReactNode };

function Card({ order, status, note, grey, children }: CardProps) {
  const placed = new Date(placedAt(order));
  return (
    <div
      data-order={order.order_id}
      className={`w-full border bg-white relative max-md:flex-col text-order-text flex shadow-md px-6 py-8 font-medium rounded-3xl ${grey ? "grayscale-[90%] dark:grayscale-0 dark:[&>*]:grayscale-[90%]" : ""}`}
    >
      <div className="w-2/5 max-md:w-full pr-3 md:border-r border-dashed flex flex-col">
        <div className="space-y-2 border-b pb-5">
          <div className="flex gap-x-3">
            <div className="text-green-600 h-fit text-2xl border w-fit px-2 py-1 rounded-lg">{order.room}</div>
            {note && (
              <Alert color="warning">
                <Warning className="text-yellow-600" />
                {note}
              </Alert>
            )}
          </div>
          <div className="text-lg text-order-text">ORDER NO: {order.order_id}</div>
          {order.guest_name && (
            <div className="text-order-title my-2 font-semibold">
              {order.guest_name}
              {"'s"} Order
            </div>
          )}
        </div>
        <div className="text-order-quiet my-2 items-center gap-x-2 flex text-sm">
          {ICONS[status]}
          <div>{status}</div>
        </div>
        {order.remarks && <div className="my-3 border w-fit text-order-quiet text-sm px-2 py-1 bg-slate-100 rounded-md">Instructions: {order.remarks}</div>}
        <div className="text-xs font-semibold mt-auto max-md:my-3">
          {placed.toLocaleDateString()} {placed.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
      <div className="w-3/5 md:mx-6 max-md:w-full">
        <div className="md:pl-6 mb-4">
          <OrderItems order={order} />
        </div>
        {children}
      </div>
    </div>
  );
}

function TimeLeft({ order }: { order: OrderType }) {
  const time = useServerTime();
  const left = Math.max(dueAt(order) - time, 0);
  const share = left / Math.max(dueAt(order) - placedAt(order), 1);
  return (
    <div className="md:ml-6 my-2 h-[56px] relative overflow-hidden rounded-2xl bg-order-bar text-white text-center">
      <div className="absolute inset-y-0 left-0 bg-order-bar-done" style={{ width: `${share * 100}%` }} />
      <div className="relative py-4">{left > 0 ? `Order Ready (${countdown(left)})` : "Order Expired"}</div>
    </div>
  );
}

// 19:47, 01:05:09, 2d:04:10:00
function countdown(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  const two = (value: number) => String(value).padStart(2, "0");
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = `${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}`;
  return `${days > 0 ? `${days}d:` : ""}${days > 0 || hours > 0 ? `${two(hours)}:` : ""}${minutes}`;
}
