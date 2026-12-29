// Smoke test for a running staff app. Read-only: safe against the live system.
//
//   node scripts/smoke-order-alerts.mjs http://localhost:3000
//
// deploy.sh brings CHECK_LOGIN, the login of somebody who really has one. A server from before the
// staff logins has none to give and takes one signed here, so run it where the app's settings are.

import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const jwt = require("jsonwebtoken");
const { io } = require("socket.io-client");

const base = process.argv[2] ?? "http://localhost:3000";
const { CHECK_LOGIN, Secret_Key, NEXT_PUBLIC_BACKEND_URL } = process.env;
let failed = 0;

const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  (${detail})`}`);
};
const get = async (path, headers = {}) => {
  try {
    const res = await fetch(base + path, { headers, redirect: "manual", signal: AbortSignal.timeout(20_000) });
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = {}; }
    return { status: res.status, body };
  } catch (error) {
    return { status: error.name, body: {} };
  }
};

// Resolves to true once the server promises to ring for every new order.
const serverRings = (url, token) =>
  new Promise((resolve) => {
    const socket = io(url, { auth: { token }, reconnection: false, timeout: 6000 });
    const done = (answer) => { clearTimeout(timer); socket.close(); resolve(answer); };
    const timer = setTimeout(() => done(false), 7000);
    socket.on("staff_ready", () => done(true));
    socket.on("connect_error", () => done(false));
  });

const login = await get("/admin/login");
check("the login page opens", login.status === 200, `got ${login.status}`);

const stranger = await get("/admin/live-orders");
check("orders need a login", stranger.status === 401, `got ${stranger.status}`);

if (!Secret_Key || !NEXT_PUBLIC_BACKEND_URL) {
  check("the app has its settings", false, "Secret_Key or NEXT_PUBLIC_BACKEND_URL is missing");
} else {
  const token = CHECK_LOGIN || jwt.sign({ email: "release-check", role: "admin" }, Secret_Key, { expiresIn: "3m" });
  const { status, body } = await get("/admin/live-orders", { cookie: `admin=${token}` });
  check("staff can load the orders", status === 200 && Array.isArray(body.orders), `got ${status}. If it is 401, Secret_Key does not match JWT_SECRET_KEY on the server`);
  check("the browser is told where the server is", body.server?.url === NEXT_PUBLIC_BACKEND_URL, body.server?.url);
  const { tea = "", ...plates } = body.mealIds ?? {};
  const ids = [...Object.values(plates).flatMap((meal) => [meal.veg, meal.nonVeg]), tea].filter(Boolean);
  check("the included meals are known", ids.length === 7, `${ids.length} of 7 ids`);
  if (body.server?.url) {
    const rings = await serverRings(body.server.url, token);
    console.log(rings ? "PASS  new orders pop up at once" : "NOTE  The server does not ring for new orders yet, so a popup can take up to 20 seconds. Release the server part to fix that.");
  }
}

console.log(failed ? `\n${failed} check(s) failed. Do not swap this container in.` : "\nAll good.");
process.exit(failed ? 1 : 0);
