"use client";
import { useSyncExternalStore } from "react";

// What is open for this person, from data-access on <html>. For showing or hiding something,
// `data-needs="..."` on the element is enough.

function listen(changed: () => void) {
  const watch = new MutationObserver(changed);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-access"] });
  return () => watch.disconnect();
}

const read = () => document.documentElement.getAttribute("data-access") ?? "";

export function useAccess() {
  const open = useSyncExternalStore(listen, read, () => "").split(" ");
  return (need: string) => open.includes(need);
}

let asking = new AbortController();

// Asks what is open now, and leaves when nobody is signed in any more.
export async function refreshAccess() {
  try {
    const response = await fetch("/admin/access", { cache: "no-store", signal: asking.signal });
    if (response.status === 401) return window.location.assign("/admin/login?out=1");
    if (response.ok) document.documentElement.setAttribute("data-access", (await response.json()).open.join(" "));
  } catch {
    // No connection. It is asked again the next time.
  }
}

// Before logging out: the answer can hold a new token, and would sign the person in again if it came late.
export function stopAsking() {
  asking.abort();
  asking = new AbortController();
}
