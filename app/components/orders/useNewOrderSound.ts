"use client";
import { useEffect, useRef, useState } from "react";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";

// Two notes, twice. Made here, so there is no sound file to download.
const NOTES = [
  { pitch: 880, at: 0 },
  { pitch: 1175, at: 0.18 },
  { pitch: 880, at: 0.7 },
  { pitch: 1175, at: 0.88 },
];
const VOLUME = 0.85; // of what the computer is set to. The front desk is not always next to it.
const NOTE_LASTS = 0.5;

// After a refresh, most people click on something within a few seconds, and that is enough.
const ASK_FOR_A_CLICK_AFTER = 5 * 1000;

function chime(audio: AudioContext) {
  for (const { pitch, at } of NOTES) {
    const start = audio.currentTime + at;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.type = "triangle"; // carries further than a pure tone on small speakers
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
//
// Browsers keep a page silent until someone has clicked or typed on it. Returns true while
// that click is still missing, so that the screen can ask for it.
export function useNewOrderSound(asking: OrderType[]) {
  const audio = useRef<AudioContext | null>(null);
  const before = useRef(new Set<string>());
  const [needsClick, setNeedsClick] = useState(false);

  useEffect(() => {
    if (!window.AudioContext) return;
    const context = (audio.current = new AudioContext());
    const isOn = () => context.state === "running";
    let asked = false;
    let timer: ReturnType<typeof setTimeout>;

    const check = () => {
      clearTimeout(timer);
      if (isOn()) {
        asked = false;
        setNeedsClick(false);
      } else {
        timer = setTimeout(() => {
          asked = true;
          setNeedsClick(true);
        }, ASK_FOR_A_CLICK_AFTER);
      }
    };

    const wake = async () => {
      if (isOn()) return;
      await context.resume().catch(() => {});
      if (!asked || !isOn()) return;
      // They clicked because the screen asked them to. Let them hear that it works.
      asked = false;
      chime(context);
    };

    check();
    context.addEventListener("statechange", check);
    // Safari only counts the click itself.
    const signs = ["pointerup", "click", "keydown"];
    signs.forEach((sign) => window.addEventListener(sign, wake, true));
    return () => {
      clearTimeout(timer);
      context.removeEventListener("statechange", check);
      signs.forEach((sign) => window.removeEventListener(sign, wake, true));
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

  return needsClick;
}
