// Smoke test for a running website. It books nothing and sends nothing: safe against the live system.
//
//   node scripts/smoke-website.mjs http://localhost:3000

const base = process.argv[2] ?? "http://localhost:3000";
let failed = 0;

const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  (${detail})`}`);
};
const get = async (path, options = {}) => {
  try {
    const response = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(20_000), ...options });
    const text = await response.text();
    let body;
    try { body = JSON.parse(text); } catch { body = null; }
    return { status: response.status, text, body, headers: response.headers };
  } catch (error) {
    return { status: error.name, text: "", body: null, headers: new Headers() };
  }
};
const post = (path, body) => get(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

// Through the website to the server with the bookings and back.
const start = await get("/api/site/start");
const facts = start.body;
check("the server sends the guesthouse and its rooms", !!facts?.house?.name && facts.types?.length > 0, start.status === 200 ? "no rooms: fill in the settings first" : `got ${start.status}: release the server part first`);

const pages = ["/", "/rooms", "/companies", "/booking", "/contact", "/house-rules", "/cancellation", "/terms", "/privacy"];
if (facts?.house?.site?.software) pages.push("/software");
for (const page of pages) {
  const answer = await get(page);
  check(`the page ${page} opens`, answer.status === 200 && answer.text.includes('id="given"'), `got ${answer.status}`);
}
const first = await get("/");
check("the first page shows this guesthouse", !!facts && first.text.includes(facts.house.site.headline), "another headline");
const parts = [...new Set([...first.text.matchAll(/(?:src|href)="(\/[^"#?]+\.[a-z0-9]+)"/g)].map(([, path]) => path))];
const missing = [];
for (const part of parts) if ((await get(part)).status !== 200) missing.push(part);
check(`its ${parts.length} files are there`, parts.length > 5 && missing.length === 0, missing.join(", ") || "no files named");

if (facts?.open) {
  const day = (n) => new Date(Date.parse(`${facts.today}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const rooms = await get(`/api/site/rooms?from=${day(30)}&to=${day(31)}&guests=1&rooms=1`);
  check("free rooms and prices can be asked for", rooms.body?.open === true && Array.isArray(rooms.body.offers), `got ${rooms.status}`);
} else console.log("----  booking is switched off, so no rooms were asked for");

// Nothing is written: the server refuses each of these before that.
const nothing = await post("/api/site/book", {});
check("an empty booking is refused", nothing.status === 400, `got ${nothing.status}`);
check("the staff's side can't be reached through the website", (await get("/api/admin/website/fetchWebsiteBookings")).status === 404, "it can");
check("an unknown page says so", (await get("/smoke-test")).status === 404, "it doesn't");

console.log(failed ? `\n${failed} check(s) failed. Do not swap this container in.` : "\nAll good.");
process.exit(failed ? 1 : 0);
