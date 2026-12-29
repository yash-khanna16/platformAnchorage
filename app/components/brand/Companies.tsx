"use client";
import React, { useEffect, useRef, useState } from "react";
import type { Company } from "@/app/lib/brand";

const SPEED = 24; // px a second
const REST = 4000; // ms, after somebody touched it

// Every logo gets the same area, so that a wide one doesn't look bigger than a square one.
const heightOf = ({ width, height }: { width: number; height: number }) =>
  Math.round(Math.min(52, Math.max(22, Math.sqrt(3600 / (width / height)))) * 0.85);

// `src`: a picture that isn't saved yet.
export function Mark({ name, logo, src }: Pick<Company, "name" | "logo"> & { src?: string }) {
  const [picture, setPicture] = useState<"waits" | "loads" | "broken">("waits");
  // The logos wait until the form works. On a bad line they would hold up the login.
  useEffect(() => setPicture("loads"), []);
  if (!logo || picture === "broken") return <span className="whitespace-nowrap font-semibold text-slate-600">{name}</span>;
  const height = heightOf(logo);
  const width = Math.round((height * logo.width) / logo.height);
  if (picture === "waits") return <span style={{ width, height }} />;
  return (
    <img
      src={src ?? `/admin/brand-logo/${logo.file}`}
      alt={name}
      width={width}
      height={height}
      draggable={false}
      onError={() => setPicture("broken")}
      className="max-w-none opacity-60 dark:invert dark:opacity-70"
    />
  );
}

// The logos move slowly by, and a finger or the mouse can push them. They stand still when they all
// fit. For people who asked for less motion they stand in lines.
export default function Companies({ companies }: { companies: Company[] }) {
  const row = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(1);

  useEffect(() => {
    const [view, all] = [row.current!, track.current!];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const measure = () => {
      const one = (all.firstElementChild as HTMLElement).offsetWidth;
      setCopies(calm.matches || !one || one <= view.clientWidth ? 1 : Math.ceil(view.clientWidth / one) + 1);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(view);
    watch.observe(all.firstElementChild!);
    calm.addEventListener("change", measure);
    return () => {
      watch.disconnect();
      calm.removeEventListener("change", measure);
    };
  }, []);

  const moves = copies > 1;
  useEffect(() => {
    if (!moves) return;
    const [view, all] = [row.current!, track.current!];
    let [at, push, last, restUntil, over] = [0, 0, performance.now(), 0, false];
    let finger: { id: number; x: number; time: number } | null = null;
    let frame = requestAnimationFrame(function step(now) {
      const seconds = Math.min(0.1, Math.max(0, now - last) / 1000); // nothing jumps after the tab was hidden
      last = now;
      if (!finger) {
        at += push * seconds;
        push *= Math.exp(-4 * seconds); // a swipe rolls out
        if (!over && now > restUntil) at += SPEED * seconds;
      }
      const one = (all.firstElementChild as HTMLElement).offsetWidth;
      if (one) at = ((at % one) + one) % one;
      all.style.transform = `translate3d(${-at}px, 0, 0)`;
      frame = requestAnimationFrame(step);
    });
    const down = (event: PointerEvent) => {
      if (event.button || event.ctrlKey) return; // the browser opens its own menu and never tells when it's let go
      finger = { id: event.pointerId, x: event.clientX, time: event.timeStamp };
      push = 0;
      view.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (finger?.id !== event.pointerId) return;
      const by = finger.x - event.clientX;
      at += by;
      push = (by / Math.max(8, event.timeStamp - finger.time)) * 1000;
      finger = { id: event.pointerId, x: event.clientX, time: event.timeStamp };
    };
    const up = (event: PointerEvent) => {
      if (finger?.id !== event.pointerId) return;
      if (event.timeStamp - finger.time > 80) push = 0; // held still before letting go
      finger = null;
      restUntil = performance.now() + REST;
    };
    const enter = (event: PointerEvent) => event.pointerType === "mouse" && (over = true);
    const leave = () => (over = false);
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerenter: enter, pointerleave: leave };
    for (const [name, listen] of Object.entries(events)) view.addEventListener(name, listen as EventListener);
    return () => {
      cancelAnimationFrame(frame);
      for (const [name, listen] of Object.entries(events)) view.removeEventListener(name, listen as EventListener);
      all.style.transform = "";
    };
  }, [moves]);

  return (
    <div ref={row} className={`overflow-hidden touch-pan-y select-none ${moves ? "soft-edges cursor-grab active:cursor-grabbing" : ""}`}>
      <div ref={track} className="flex w-max min-w-full motion-reduce:w-auto">
        {Array.from({ length: copies }, (_, copy) => (
          <ul
            key={copy}
            aria-hidden={copy > 0 || undefined}
            className={`flex shrink-0 items-center motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center ${moves ? "" : "mx-auto"}`}
          >
            {companies.map((company) => (
              <li key={company.id} className="flex h-11 items-center px-5 motion-reduce:h-12">
                <Mark {...company} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
