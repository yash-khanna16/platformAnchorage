"use client";
import { useEffect, useRef } from "react";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";

// Two notes, twice. Made here, so there is no sound file to download.
const NOTES = [
  { pitch: 880, at: 0 },
  { pitch: 1175, at: 0.18 },
  { pitch: 880, at: 0.7 },
  { pitch: 1175, at: 0.88 },
];
const VOLUME = 0.4;
const NOTE_LASTS = 0.45;

function chime(audio: AudioContext) {
  for (const { pitch, at } of NOTES) {
    const start = audio.currentTime + at;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(VOLUME, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, start + NOTE_LASTS);
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(start + NOTE_LASTS);
  }
}

// Plays when an order starts asking to be accepted: when it comes in, and when it comes
// back after someone closed its popup.
export function useNewOrderSound(asking: OrderType[]) {
  const audio = useRef<AudioContext | null>(null);
  const before = useRef(new Set<string>());

  // Browsers keep a page silent until someone has clicked or typed on it.
  useEffect(() => {
    if (!window.AudioContext) return;
    const context = (audio.current = new AudioContext());
    const wake = () => {
      if (context.state !== "running") context.resume().catch(() => {});
    };
    window.addEventListener("pointerup", wake, true);
    window.addEventListener("keydown", wake, true);
    return () => {
      window.removeEventListener("pointerup", wake, true);
      window.removeEventListener("keydown", wake, true);
      audio.current = null;
      context.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const isNew = asking.some((order) => !before.current.has(order.order_id));
    before.current = new Set(asking.map((order) => order.order_id));
    // While silent, notes would wait and all play at the next click. Skip them instead.
    if (isNew && audio.current?.state === "running") chime(audio.current);
  }, [asking]);
}
