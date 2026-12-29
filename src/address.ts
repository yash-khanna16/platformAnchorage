// The address in the browser. The version to try out has none of its own, see preview/address.ts.
export type Address = { path: string; query: string; hash: string };

export const where = (): Address => ({ path: location.pathname, query: location.search, hash: location.hash });

export const write = (how: "pushState" | "replaceState", state: object, href: string): void => history[how](state, "", href);

// Where a link leads within this website. null if it leads elsewhere, to a file or to the staff's side.
export function inside(link: HTMLAnchorElement): string | null {
  const { origin, pathname, search, hash } = new URL(link.href);
  return origin !== location.origin || /^\/admin|\./.test(pathname) ? null : pathname + search + hash;
}
