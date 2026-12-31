"use client";
import React from "react";
import { Phone } from "@mui/icons-material";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { counted, phoneOf, priceOf, whenOf } from "@/app/lib/orders/requests";
import { ringsAt, wantedAt } from "@/app/lib/orders/rules";
import ServiceIcon from "./ServiceIcon";

// A coloured line with something on each side: blue for what is planned, amber for what somebody has to do now.
export const Line = ({ amber = false, left, right, className = "" }: { amber?: boolean; left: string; right: string; className?: string }) => (
  <div className={`flex flex-wrap items-center justify-between gap-x-3 px-3.5 py-2 ${amber ? "bg-tint-new text-when-now" : "bg-tint-when text-when"} ${className}`}>
    <span className="font-semibold">{left}</span>
    <span className="text-sm font-medium">{right}</span>
  </div>
);

// When the guest wants it, or by when it was promised.
export function When({ order, now, className }: { order: OrderType; now: number; className?: string }) {
  const when = whenOf(order, now);
  if (!when) return null;
  const amber = order.status === "Accepted" ? now >= ringsAt(order) : now >= (wantedAt(order) ?? Infinity);
  return <Line amber={amber} left={when[0]} right={when[1]} className={className} />;
}

export const Note = ({ order }: { order: OrderType }) =>
  order.remarks ? <div className="w-fit break-words border rounded-md bg-slate-100 px-2 py-1 text-sm text-order-text [overflow-wrap:anywhere]">Note: {order.remarks}</div> : null;

// Inside the popup: who, where, what, when.
export function RequestDetails({ order, now }: { order: OrderType; now: number }) {
  const phone = phoneOf(order);
  const price = priceOf(order);
  return (
    <div className="px-6 pt-1.5 pb-5 max-sm:px-3.5 max-sm:pb-3.5 border rounded-md font-medium text-order-quiet">
      <div className="my-2 flex flex-wrap items-center justify-between gap-x-3">
        <div className="flex items-center gap-x-2">
          {order.guest_name}
          <div className="text-green-600 border w-fit px-2 py-1 rounded-xl">{order.room}</div>
        </div>
        {phone && (
          <a href={`tel:${phone.link}`} className="flex min-h-11 items-center gap-1.5 text-base text-blue-600">
            <Phone fontSize="small" /> {phone.text}
          </a>
        )}
      </div>
      <div className="space-y-3.5 border-t pt-3.5">
        {order.items.map((item, index) => (
          <div key={index} className="flex items-center gap-3.5 text-slate-800">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100">
              <ServiceIcon name={item.icon ?? null} size={26} />
            </span>
            <span className="min-w-0 flex-1 text-[22px] leading-[30px] font-semibold max-sm:text-xl [overflow-wrap:anywhere]">{counted(item)}</span>
            {index === 0 && price && <span className="shrink-0 text-xl font-semibold">{price}</span>}
          </div>
        ))}
        <When order={order} now={now} className="rounded-lg text-lg" />
        <Note order={order} />
      </div>
    </div>
  );
}
