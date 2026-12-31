import { hydrate } from "preact";
import { App, Given } from "./app.tsx";
import { noteSource } from "./found.ts";
import { startCounting } from "./track.ts";

const root = document.getElementById("app") as HTMLElement;
const given: Given = JSON.parse((document.getElementById("given") as HTMLElement).textContent as string);

// Mistakes on guests' phones would otherwise never be seen. Only the mistake and the page are sent,
// nothing of what is typed.
let told = 0;
function tell(error: unknown): void {
  if (++told > 3) return;
  const { message = String(error), stack = "" } = (error ?? {}) as Error;
  navigator.sendBeacon?.("/_site/trouble", JSON.stringify({ page: location.pathname, message: String(message).slice(0, 200), stack: String(stack).slice(0, 600) }));
}
addEventListener("error", (event) => {
  if (event.message !== "Script error.") tell(event.error ?? event.message); // that is all we are told about a script of others
});
addEventListener("unhandledrejection", (event) => tell(event.reason));

noteSource();
startCounting(given.start);
hydrate(<App {...given} place={{ ...given.place, hash: "", layer: null, before: null }} />, root);
