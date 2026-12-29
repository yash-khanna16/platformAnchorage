"use client";
import { useSyncExternalStore } from "react";
import { PAGES } from "./access";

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

// Asks what is open now. Leaves when nobody is signed in any more, or when the page that is open
// on this screen is closed for this person now.
export async function refreshAccess() {
  try {
    const response = await fetch("/admin/access", { cache: "no-store", signal: asking.signal });
    if (response.status === 401) return window.location.assign("/admin/login?out=1");
    if (!response.ok) return;
    const { open } = await response.json();
    document.documentElement.setAttribute("data-access", open.join(" "));
    const page = PAGES.find(({ route }) => route === window.location.pathname.split("/")[2]);
    if (page && !open.includes(page.needs)) window.location.assign("/admin/no-access");
  } catch {
    // No connection. It is asked again the next time.
  }
}

// Before logging out: the answer can hold a new token, and would sign the person in again if it came late.
export function stopAsking() {
  asking.abort();
  asking = new AbortController();
}
