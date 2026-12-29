// Smoke test for the daily meal list on a running staff app. Read-only: safe against the live system.
//
//   node scripts/smoke-meals.mjs http://localhost:3000
//
// With CHECK_LOGIN (see deploy.sh) it signs in as somebody with full access. It prints no names.

const base = process.argv[2] ?? "http://localhost:3000";
const { CHECK_LOGIN } = process.env;
let failed = 0;

const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  (${detail})`}`);
};
const get = async (path, token) => {
  try {
    const res = await fetch(base + path, { headers: token ? { cookie: `admin=${token}` } : {}, redirect: "manual", signal: AbortSignal.timeout(20_000) });
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = {}; }
    return { status: res.status, body, text };
  } catch (error) {
    return { status: error.name, body: {}, text: "" };
  }
};
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // in India

const stranger = await get(`/admin/live-meals?day=${today}`);
check("the meal list needs a login", stranger.status === 401, `got ${stranger.status}`);

if (CHECK_LOGIN) {
  const list = await get(`/admin/live-meals?day=${today}`, CHECK_LOGIN);
  check("staff can load today's meals", list.status === 200 && Array.isArray(list.body.guests), `got ${list.status}: release the server part first`);
  const news = await get("/admin/live-meals", CHECK_LOGIN);
  check("staff hear when a guest asks at the buffet", news.status === 200 && Array.isArray(news.body.requests), `got ${news.status}`);
  const page = await get("/admin/manage-meals", CHECK_LOGIN);
  check("Manage Meals opens", page.status === 200 && page.text.includes("Manage Meals"), `got ${page.status}`);
}

console.log(failed ? `\n${failed} check(s) failed. Do not swap this container in.` : "\nAll good.");
process.exit(failed ? 1 : 0);
