// What opens over a page. The page behind it can't be reached until it is closed.
import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { closeLayer, openLayer } from "../router.ts";
import { texts } from "../texts.ts";

let opener: Element | null = null;

export function open(layer: string): void {
  opener = document.activeElement;
  openLayer(layer);
}

// Whoever uses the keyboard goes on where they were.
export function focusOpener(): void {
  if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

type Props = { label: string; kind?: string; children: ComponentChildren };

export function Layer({ label, kind, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = document.documentElement;
    // Without the page's scroll bar everything would move a little to the right.
    page.style.setProperty("--bar", `${innerWidth - page.clientWidth}px`);
    page.classList.add("held");
    (box.current?.querySelector<HTMLElement>("[data-first]") ?? box.current)?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => event.key === "Escape" && closeLayer();
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      page.classList.remove("held");
    };
  }, []);
  return (
    <div class="layer">
      {kind !== "menu" && <button class="dim" type="button" tabIndex={-1} aria-label={texts.calendar.close} onClick={closeLayer} />}
      <div class={kind} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={box}>
        {children}
      </div>
    </div>
  );
}
