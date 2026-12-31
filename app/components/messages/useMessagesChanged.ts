"use client";
import { useEffect } from "react";
import { MESSAGES_CHANGED } from "@/app/lib/messages";

const EVERY = 60 * 1000; // something can become due without anybody doing anything

// Looks again after every change, every minute, and when the page or the internet is back.
export function useMessagesChanged(look: () => void, isOn = true) {
  useEffect(() => {
    if (!isOn) return;
    const again = () => {
      if (document.visibilityState === "visible") look();
    };
    const timer = setInterval(again, EVERY);
    window.addEventListener(MESSAGES_CHANGED, look);
    window.addEventListener("online", look);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer);
      window.removeEventListener(MESSAGES_CHANGED, look);
      window.removeEventListener("online", look);
      document.removeEventListener("visibilitychange", again);
    };
  }, [look, isOn]);
}
