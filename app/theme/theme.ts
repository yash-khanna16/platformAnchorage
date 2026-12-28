"use client";
import { useSyncExternalStore } from "react";
import { KEY } from "./applySavedTheme";

// Which look this browser uses. The choice is kept in the browser and shown as data-theme on
// <html>; every colour follows from that. Nobody who never touched the switch sees a change.

const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";

function show(dark: boolean) {
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
}

export function setDark(dark: boolean) {
  show(dark);
  try {
    localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    // Private windows may refuse to store it. The look still changes for this visit.
  }
}

function listen(changed: () => void) {
  const watch = new MutationObserver(changed);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // Another tab of the app changed it.
  const other = (event: StorageEvent) => event.key === KEY && show(event.newValue === "dark");
  window.addEventListener("storage", other);
  return () => {
    watch.disconnect();
    window.removeEventListener("storage", other);
  };
}

export const useDark = () => useSyncExternalStore(listen, isDark, () => false);
