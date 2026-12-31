// The website's own small server. It draws every page before it is sent, so that it is there at once
// and Google and chats can read it, and it hands questions on to the server with the bookings.
import { createHash } from "node:crypto";
import fs from "node:fs";
import http, { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { renderToString } from "preact-render-to-string";
import { App, Given } from "./app.tsx";
import { headOf, pagesOf, PRIVATE } from "./head.ts";
import { photoFile } from "./parts/photo.tsx";
import { addDays, isDay, phoneLink, phoneText } from "./say.ts";
import { fromQuery, toQuery } from "./search.ts";
import { texts } from "./texts.ts";
import type { Found, Start } from "./types.ts";
import css from "./styles/all.css";

const PORT = Number(process.env.PORT ?? 3000);
const API = (process.env.API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const HERE = path.dirname(fileURLToPath(import.meta.url));

// ---- Files. There are few and they are small, so they stay in memory.

const TYPES: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
};
type File = { body: Buffer; type: string; br?: Buffer; gz?: Buffer; forever: boolean };
const files = new Map<string, File>();

function readFiles(folder: string, url: string): void {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const [file, address] = [path.join(folder, entry.name), `${url}/${entry.name}`];
    if (entry.isDirectory()) readFiles(file, address);
    else {
      const body = fs.readFileSync(file);
      const type = TYPES[path.extname(file)] ?? "application/octet-stream";
      const squeeze = /text|svg/.test(type);
      files.set(address, { body, type, forever: /^\/(_site|photos)\//.test(address), ...(squeeze && { br: brotliCompressSync(body), gz: gzipSync(body) }) });
    }
  }
}
readFiles(path.join(HERE, "public"), "");
const script = [...files.keys()].find((name) => /^\/_site\/client-.*\.js$/.test(name)) as string;
const fonts = [...files.keys()].filter((name) => name.endsWith(".woff2"));
// Facebook and others keep the picture of a link under its address, so a new picture gets a new one.
const named = (name: string) => `${name}?${createHash("sha1").update((files.get(name) as File).body).digest("hex").slice(0, 8)}`;
const pictures = { house: named("/share.jpg"), software: named("/share-software.jpg") };

// ---- The server with the bookings

async function ask(question: string, seconds: number): Promise<any> {
  const response = await fetch(`${API}/api/site/${question}`, { signal: AbortSignal.timeout(seconds * 1000) });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return response.json();
}

// The facts and prices for all pages: asked for again after 20 seconds. If the server is slow or away,
// the last ones will do. What is really free and what it costs is checked again when booking.
let start: { value: Start; at: number } | null = null;
let asking: Promise<void> | null = null;

async function readStart(): Promise<Start | null> {
  if (!start || Date.now() - start.at > 20_000) {
    asking ??= ask("start", 10)
      .then((value) => void (start = { value, at: Date.now() }))
      .catch((error) => console.error(new Date().toISOString(), "No facts from the server:", error.message))
      .finally(() => (asking = null));
    await (start ? Promise.race([asking, sleep(1000)]) : asking);
  }
  return start?.value ?? null;
}

// The logos of the companies. A changed one has a new address, so each is asked for only once.
const logos = new Map<string, File>();
async function readLogo(name: string): Promise<File | null> {
  const start = await readStart();
  if (!start?.companies?.some(({ logo }) => logo?.file === name)) return null;
  if (!logos.has(name)) {
    const response = await fetch(`${API}/api/brand/logo/${name}`, { signal: AbortSignal.timeout(10_000) });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !/^image\/(png|webp|jpeg)$/.test(type)) return null;
    logos.set(name, { body: Buffer.from(await response.arrayBuffer()), type, forever: true });
  }
  return logos.get(name) as File;
}

// The free rooms for a link that was sent to somebody. If that takes too long, the browser asks again.
async function readRooms(query: string, start: Start): Promise<Given["found"]> {
  const { search } = fromQuery(query, start);
  if (!search || !start.open) return undefined;
  const { from, to, guests, rooms } = search;
  const found: Found | null = await ask(`rooms?from=${from}&to=${to}&guests=${guests}&rooms=${rooms}`, 1.5).catch(() => null);
  return found ? { key: toQuery(search), found, at: Date.now() } : undefined;
}

// ---- Pages

const escape = (text: string) => text.replace(/[&<>"]/g, (sign) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[sign] as string);
const json = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

function draw(given: Given, isPage: boolean): string {
  const { path: page } = given.place;
  const { house } = given.start;
  const { title, about } = headOf(page, given.start);
  const software = page === "/software";
  const picture = house.website + (software ? pictures.software : pictures.house);
  const hidden = !isPage || PRIVATE.includes(page);
  const facts = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: house.name,
    alternateName: house.fullName === house.name ? undefined : house.fullName,
    foundingDate: house.since && String(house.since),
    description: house.site.about,
    url: house.website,
    telephone: house.phone,
    address: house.address,
    image: `${house.website}${photoFile(house.site.cover.photo)}`,
  };
  const head = [
    `<title>${escape(title)}</title>`,
    about && `<meta name="description" content="${escape(about)}">`,
    hidden ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${escape(house.website + page)}">`,
    `<meta property="og:type" content="website"><meta property="og:site_name" content="${escape(software ? texts.software.name : house.name)}">`,
    `<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(about || house.site.about)}">`,
    `<meta property="og:url" content="${escape(house.website + page)}"><meta property="og:image" content="${escape(picture)}">`,
    `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
    page === "/" && `<script type="application/ld+json">${json(facts)}</script>`,
  ];
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head.filter(Boolean).join("\n")}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#111D5E"><meta name="format-detection" content="telephone=no">
${fonts.filter((font) => software || !font.startsWith("/_site/guest-")).map((font) => `<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin>`).join("")}
<style>${css}</style>
<script>${EARLY}</script>
<script type="module" src="${script}"></script>
</head>
<body>
<div id="app">${renderToString(<App {...given} />)}</div>
<script type="application/json" id="given">${json(given)}</script>
</body>
</html>`;
}

// While something is starting. The page asks again by itself.
function away(): string {
  const { moment, starting, callNumber } = texts.trouble;
  const phone = start?.value.house.phone;
  return `<!DOCTYPE html>
<html lang="en-IN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="10"><title>${escape(moment)}</title><style>${css}</style></head>
<body><main class="wrap page"><div class="empty"><h1>${escape(moment)}</h1><p class="soft">${escape(starting)}</p></div>${phone ? `<a class="link" href="${phoneLink(phone)}">${escape(callNumber(phoneText(phone)))}</a>` : ""}</main></body>
</html>`;
}

// ---- Answers

// On a slow line the page can be read before its script is there. Whoever taps a button that early
// gets what they wanted a moment later (see app.tsx).
const EARLY = `addEventListener("click",function(e){var b=e.target.closest("button");if(b)window.tapped=b},true)`;

// What a page may load and where it may send something. The counting of visits needs Google's script and
// a way to its counter: https://developers.google.com/tag-platform/security/guides/csp
const [tag, counter] = ["https://www.googletagmanager.com", "https://*.google-analytics.com"];
const policy = (counted: boolean) => {
  const google = (hosts: string) => (counted ? ` ${hosts}` : "");
  return [
    "default-src 'none'",
    `script-src 'self' 'sha256-${createHash("sha256").update(EARLY).digest("base64")}'${google(tag)}`,
    "style-src 'unsafe-inline'",
    `img-src 'self' data:${google(`${tag} ${counter}`)}`,
    "font-src 'self' data:",
    `connect-src 'self'${google(`${tag} ${counter} https://*.google.com`)}`,
    "manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  ].join("; ");
};
const SAFE = {
  "content-security-policy": policy(false),
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

function send(request: IncomingMessage, response: ServerResponse, status: number, headers: Record<string, string>, body: string | Buffer, ready?: File): void {
  const accepts = String(request.headers["accept-encoding"] ?? "");
  let bytes: Buffer = Buffer.from(body as string);
  const extra: Record<string, string> = {};
  const how = /\bbr\b/.test(accepts) ? "br" : /\bgzip\b/.test(accepts) ? "gzip" : "";
  if (how && (ready?.br || (!ready && bytes.length > 1000))) {
    extra["content-encoding"] = how;
    if (ready) bytes = (how === "br" ? ready.br : ready.gz) as Buffer;
    else bytes = how === "br" ? brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : gzipSync(bytes);
  }
  response.writeHead(status, { ...headers, ...extra, vary: "accept-encoding", "content-length": String(bytes.length) });
  response.end(request.method === "HEAD" ? undefined : bytes);
}

const sendText = (request: IncomingMessage, response: ServerResponse, status: number, type: string, body: string, more: Record<string, string> = {}) =>
  send(request, response, status, { "content-type": `${type}; charset=utf-8`, "cache-control": "no-cache", ...SAFE, ...more }, body);

const sendFile = (request: IncomingMessage, response: ServerResponse, file: File) =>
  send(
    request,
    response,
    200,
    { "content-type": file.type, "cache-control": file.forever ? "public, max-age=31536000, immutable" : "public, max-age=86400", "x-content-type-options": "nosniff" },
    file.body,
    file
  );

async function readBody(request: IncomingMessage, most: number): Promise<Buffer<ArrayBuffer> | null> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > most) return null;
    parts.push(part);
  }
  return Buffer.concat(parts) as Buffer<ArrayBuffer>;
}

// Only what a guest's browser needs, nothing else of the server.
const QUESTIONS = ["GET start", "GET rooms", "POST book", "POST booking", "POST find", "POST cancel", "POST request"];

async function handOn(request: IncomingMessage, response: ServerResponse, name: string, query: string): Promise<void> {
  const answer = (status: number, body: string) => {
    response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SAFE });
    response.end(body);
  };
  if (!QUESTIONS.includes(`${request.method} ${name}`)) return answer(404, "{}");
  if (name === "start") {
    const facts = await readStart();
    return facts ? answer(200, JSON.stringify(facts)) : answer(503, "{}");
  }
  const body = request.method === "POST" ? await readBody(request, 10_000) : undefined;
  if (body === null) return answer(413, "{}");
  // nginx says who is asking. Without it many guests would count as one.
  const visitor = String(request.headers["x-real-ip"] ?? request.socket.remoteAddress ?? "");
  try {
    const result = await fetch(`${API}/api/site/${name}${query}`, {
      method: request.method,
      headers: { "content-type": "application/json", "x-real-ip": visitor },
      body: body as BodyInit | undefined,
      signal: AbortSignal.timeout(30_000),
    });
    answer(result.status, await result.text());
  } catch (error) {
    console.error(new Date().toISOString(), `No answer to ${name}:`, (error as Error).message);
    answer(502, "{}");
  }
}

// What went wrong in guests' browsers, at most 60 lines an hour.
let lines = 0;
setInterval(() => (lines = 0), 60 * 60_000).unref();
async function noteTrouble(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const body = await readBody(request, 2000);
  if (body && ++lines <= 60) console.error(new Date().toISOString(), "In a browser:", JSON.stringify(body.toString()), request.headers["user-agent"]);
  response.writeHead(204).end();
}

// The stay as a file for a calendar.
function calendarFile(query: URLSearchParams, { house }: Start): string | null {
  const [from, to, code] = [query.get("in"), query.get("out"), query.get("code") ?? ""];
  if (!isDay(from) || !isDay(to) || to <= from || !/^[A-Z\d]{5}$/.test(code)) return null;
  const day = (value: string) => value.replace(/-/g, "");
  const text = (value: string) => value.replace(/[\\;,]/g, (sign) => `\\${sign}`).replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Platform Anchorage//Website//EN",
    "BEGIN:VEVENT",
    `UID:${code}@${new URL(house.website).hostname}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${day(from)}`,
    `DTEND;VALUE=DATE:${day(addDays(to, 1))}`,
    `SUMMARY:${text(house.name)}`,
    `LOCATION:${text(house.address)}`,
    `DESCRIPTION:${text(texts.booking.calendarText(house.checkIn, house.checkOut, code, house.phone))}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  // No line may be longer than 75 bytes.
  const fold = (line: string) => (Buffer.byteLength(line) > 75 ? line.replace(/.{24}(?=.)/gu, "$&\r\n ") : line);
  return lines.map(fold).join("\r\n") + "\r\n";
}

// The same address with www., or without it: there is one address for every page.
const other = (host: string) => (host.startsWith("www.") ? host.slice(4) : `www.${host}`);

const robots = ({ house }: Start) => `User-agent: *\nDisallow: /book\nDisallow: /admin\nDisallow: /api\n\nSitemap: ${house.website}/sitemap.xml\n`;
const sitemap = (start: Start) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pagesOf(start)
    .filter((page) => !PRIVATE.includes(page))
    .map((page) => `<url><loc>${escape(start.house.website + page)}</loc></url>`)
    .join("")}</urlset>\n`;

// A page with /wa behind it is a short link for a WhatsApp status: it opens the page and says where a visitor found us.
const FROM_STATUS = "?utm_source=whatsapp&utm_medium=social&utm_campaign=status";

async function answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const address = `http://website${request.url}`;
  if (!URL.canParse(address)) {
    response.writeHead(400).end();
    return;
  }
  const { pathname, search, searchParams } = new URL(address);
  if (pathname === "/health") return sendText(request, response, 200, "text/plain", "ok");
  if (pathname.startsWith("/api/site/")) return handOn(request, response, pathname.slice(10), search);
  if (pathname === "/_site/trouble" && request.method === "POST") return noteTrouble(request, response);
  if (pathname === "/_site/away") return readStart().then(() => sendText(request, response, 200, "text/html", away())); // nginx keeps a copy
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { allow: "GET, HEAD" }).end();
    return;
  }
  // A page that was sent just before a release asks for the script of the version before.
  const file = files.get(pathname) ?? (/^\/_site\/client-\w+\.js$/.test(pathname) ? { ...(files.get(script) as File), forever: false } : undefined);
  if (file) return sendFile(request, response, file);

  if (pathname.startsWith("/logos/")) {
    const logo = await readLogo(pathname.slice(7)).catch((error) => console.error(new Date().toISOString(), "No logo from the server:", error.message));
    if (logo) return sendFile(request, response, logo);
    response.writeHead(404, { "cache-control": "no-store" }).end(); // the page shows the name instead
    return;
  }

  const start = await readStart();
  if (!start) {
    response.setHeader("retry-after", "15");
    return sendText(request, response, 503, "text/html", away());
  }
  const own = new URL(start.house.website).host;
  if (request.headers.host === other(own)) {
    response.writeHead(301, { location: start.house.website + request.url, "cache-control": "no-cache" }).end();
    return;
  }
  if (pathname === "/robots.txt") return sendText(request, response, 200, "text/plain", robots(start));
  if (pathname === "/sitemap.xml") return sendText(request, response, 200, "application/xml", sitemap(start));
  const stay = pathname === "/stay.ics" ? calendarFile(searchParams, start) : null;
  if (stay) {
    response.setHeader("content-disposition", 'inline; filename="stay.ics"');
    return sendText(request, response, 200, "text/calendar", stay);
  }

  const pages = pagesOf(start);
  const tidy = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (tidy !== pathname && pages.includes(tidy)) {
    response.writeHead(301, { location: tidy + search, "cache-control": "no-cache" }).end();
    return;
  }
  const shared = tidy.endsWith("/wa") && (tidy.slice(0, -3) || "/");
  if (shared && pages.includes(shared)) {
    response.writeHead(302, { location: shared + FROM_STATUS, "cache-control": "no-store" }).end();
    return;
  }
  const isPage = pages.includes(pathname);
  const place = { path: pathname, query: search, hash: "", layer: null, before: null };
  const found = pathname === "/rooms" ? await readRooms(search, start) : undefined;
  sendText(request, response, isPage ? 200 : 404, "text/html", draw({ start, place, found }, isPage), start.google ? { "content-security-policy": policy(true) } : {});
}

const server = http.createServer((request, response) => {
  answer(request, response).catch((error) => {
    console.error(new Date().toISOString(), `${request.method} ${request.url?.split("?")[0]}:`, error);
    if (!response.headersSent) response.writeHead(500, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    response.end(away());
  });
});
server.keepAliveTimeout = 65_000; // longer than nginx keeps its connections
server.listen(PORT, () => console.log(`The website runs on port ${PORT}, bookings come from ${API}. ${files.size} files, version ${createHash("sha1").update(script).digest("hex").slice(0, 7)}.`));
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => (server.close(() => process.exit(0)), setTimeout(() => process.exit(0), 3000).unref()));
