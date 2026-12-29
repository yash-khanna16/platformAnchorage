// The title and the description of every page, for the browser, for Google and for a link in a chat.
import { texts } from "./texts.ts";
import type { Start } from "./types.ts";

type Page = { title: string; about: string };

const PAGES: Record<string, Page> = {
  "/rooms": texts.rooms,
  "/book": { title: texts.book.title, about: "" },
  "/booking": texts.booking,
  "/companies": texts.companies,
  "/contact": texts.contact,
  "/house-rules": texts.houseRules,
  "/cancellation": texts.cancellation,
  "/privacy": texts.privacy,
  "/terms": texts.terms,
};

// Pages nobody should find through Google.
export const PRIVATE = ["/book", "/booking"];

export function pagesOf({ house }: Start): string[] {
  return ["/", ...Object.keys(PAGES), ...(house.site.software ? ["/software"] : [])];
}

export function headOf(path: string, start: Start): Page {
  const { name, site } = start.house;
  if (path === "/") return { title: site.title ?? name, about: site.about };
  if (path === "/software" && site.software) return texts.software;
  const page = PAGES[path] ?? { title: texts.missing.title, about: "" };
  return { title: `${page.title} | ${name}`, about: page.about };
}
