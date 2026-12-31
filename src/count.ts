// Whether visits from this browser are counted. Unlike everything in memory.ts it stays until it is changed.
const KEY = "not-counted";
let spare = false; // some browsers forbid storage

export function isCounted(): boolean {
  try {
    return localStorage.getItem(KEY) === null;
  } catch {
    return !spare;
  }
}

export function count(on: boolean): void {
  spare = !on;
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "1");
  } catch {
    // remembered until the page is closed
  }
}
