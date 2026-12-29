// What this tab remembers until it is closed: the dates, the typed details, how far a page was
// scrolled. Nothing of it is a cookie, and nothing is left when the tab is closed.
const spare = new Map<string, string>(); // some browsers forbid storage

export function remember(name: string, value: unknown): void {
  const text = JSON.stringify(value);
  try {
    sessionStorage.setItem(name, text);
  } catch {
    spare.set(name, text);
  }
}

export function recall<T>(name: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(name) ?? spare.get(name) ?? "null");
  } catch {
    return null;
  }
}

export function forget(name: string): void {
  spare.delete(name);
  try {
    sessionStorage.removeItem(name);
  } catch {
    // nothing was kept
  }
}
