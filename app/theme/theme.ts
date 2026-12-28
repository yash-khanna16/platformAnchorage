"use client";
import { useSyncExternalStore } from "react";
import { KEY } from "./startTheme";

// Dark is data-theme="dark" on <html>, and every colour follows from that. startTheme.ts sets it
// when a page opens; this is for the switch and for the charts.

export function setDark(dark: boolean) {
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  try {
    // Back to what the device shows: forget the choice, so that the app follows the device again.
    if (dark === matchMedia("(prefers-color-scheme: dark)").matches) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    // Private windows may refuse to store it. The look still changes for this visit.
  }
}

function listen(changed: () => void) {
  const watch = new MutationObserver(changed);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watch.disconnect();
}

const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";

export const useDark = () => useSyncExternalStore(listen, isDark, () => false);
