// Instead of src/address.ts. Where this version is shown, the address in the browser belongs to
// somebody else. So every step of the history keeps its own.
import type { Address } from "../src/address.ts";

// A link such as "...#software" opens that page.
const start = `/${/^#([a-z-]+)$/.exec(location.hash)?.[1] ?? ""}`;
const current = (): string => history.state?.href ?? start;
const read = (href: string) => new URL(href, `http://website${current()}`);

export function where(): Address {
  const { pathname: path, search: query, hash } = read(current());
  return { path, query, hash };
}

export const write = (how: "pushState" | "replaceState", state: object, href: string): void => history[how]({ ...state, href }, "");

export function inside(link: HTMLAnchorElement): string | null {
  const { host, protocol, pathname, search, hash } = read(link.getAttribute("href") ?? "");
  return host !== "website" || protocol !== "http:" || /^\/admin|\./.test(pathname) ? null : pathname + search + hash;
}
