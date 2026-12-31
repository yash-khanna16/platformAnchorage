// Where a visitor found us: looked up once, on the first page of a visit, kept until the tab is closed,
// and sent along with a booking or a request. It names a link or a website, never a person.
import { recall, remember } from "./memory.ts";

export type Source = { source: string; medium?: string; campaign?: string; content?: string; landing?: string };

// Websites many people come from. All others keep their own address.
const KNOWN: [host: RegExp, source: string, medium: string][] = [
  [/^google\.[a-z.]+$|googlequicksearchbox$/, "google", "organic"],
  [/^(\w+\.)?bing\.com$/, "bing", "organic"],
  [/(^|\.)yahoo\.com$/, "yahoo", "organic"],
  [/^duckduckgo\.com$/, "duckduckgo", "organic"],
  [/(^|\.)(whatsapp\.com|wl\.co)$|^com\.whatsapp/, "whatsapp", "message"],
  [/(^|\.)facebook\.com$/, "facebook", "social"],
  [/(^|\.)instagram\.com$/, "instagram", "social"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "linkedin", "social"],
];

export const isMark = (text: string): boolean => /^[a-z0-9._-]{1,60}$/.test(text);

// The tags of a link, such as ?utm_source=company_email. Anything else than small words is left out.
function fromTags(values: URLSearchParams): Source | null {
  const tag = (name: string) => {
    const text = (values.get(`utm_${name}`) ?? "").toLowerCase();
    return isMark(text) ? text : undefined;
  };
  const source = tag("source");
  if (source) return { source, medium: tag("medium"), campaign: tag("campaign"), content: tag("content") };
  return values.has("gclid") ? { source: "google", medium: "cpc" } : null; // an advertisement
}

// The website with the link, if the browser says which.
function fromWebsite(): Source | null {
  const host = /^[a-z-]+:\/\/(?:www\.)?([^/:?#]+)/i.exec(document.referrer)?.[1].toLowerCase();
  if (!host || !isMark(host)) return { source: "direct" };
  if (host === location.hostname.replace(/^www\./, "")) return null; // another page of ours
  const [, source, medium] = KNOWN.find(([known]) => known.test(host)) ?? [, host, "referral"];
  return { source, medium };
}

// A link with tags counts anew, also later in a visit.
export function noteSource(): void {
  const found = fromTags(new URLSearchParams(location.search)) ?? (recall("source") ? null : fromWebsite());
  if (found) remember("source", { ...found, landing: location.pathname });
}

export const source = (): Source | null => recall<Source>("source");
