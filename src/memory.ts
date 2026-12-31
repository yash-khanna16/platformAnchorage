// What this tab remembers until it is closed: the dates, the typed details, how far a page was
// scrolled. Nothing of it is a cookie, and nothing is left when the tab is closed.
// Some browsers forbid storage, or have no room left. Then it is remembered until the page is loaded again.
const spare = new Map<string, string>();

export function remember(name: string, value: unknown): void {
  const text = JSON.stringify(value);
  spare.delete(name);
  try {
    sessionStorage.setItem(name, text);
  } catch {
    spare.set(name, text);
  }
}

export function recall<T>(name: string): T | null {
  try {
    return JSON.parse(spare.get(name) ?? sessionStorage.getItem(name) ?? "null");
  } catch {
    return null; // storage is forbidden, and nothing was to be remembered yet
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
