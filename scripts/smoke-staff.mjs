// Smoke test for staff logins on a running staff app. Read-only: safe against the live system.
//
//   node scripts/smoke-staff.mjs http://localhost:3000
//
// With CHECK_LOGIN (see deploy.sh) it signs in as somebody with full access.

const base = process.argv[2] ?? "http://localhost:3000";
const { CHECK_LOGIN } = process.env;
let failed = 0;

const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  (${detail})`}`);
};
// What a browser gets for this address, and where it is sent on to.
const open = async (path, token) => {
  try {
    const res = await fetch(base + path, { headers: token ? { cookie: `admin=${token}` } : {}, redirect: "manual", signal: AbortSignal.timeout(20_000) });
    const to = res.headers.get("location");
    return { status: res.status, to: to && to.replace(/^https?:\/\/[^/]+/, ""), cookies: res.headers.get("set-cookie") ?? "", text: await res.text() };
  } catch (error) {
    return { status: error.name, to: null, cookies: "", text: "" };
  }
};
const got = ({ status, to }) => `got ${status}${to ? ` to ${to}` : ""}`;

for (const path of ["/", "/admin/search-guests", "/admin/manage-staff"]) {
  const page = await open(path);
  check(`without a login, ${path} goes to the login page`, page.to === "/admin/login", got(page));
}
for (const path of ["/admin/forgot", "/admin/password?link=release-check"]) {
  const page = await open(path);
  check(`${path.split("?")[0]} opens without a login`, page.status === 200, got(page));
}
const stranger = await open("/admin/search-guests", "not-a-real-login");
check("a made-up login goes to the login page", stranger.to === "/admin/login?out=1", got(stranger));

if (CHECK_LOGIN) {
  const start = await open("/admin/login", CHECK_LOGIN);
  check("somebody who is signed in gets to the first page", start.to === "/admin/search-guests", got(start));
  const staff = await open("/admin/manage-staff", CHECK_LOGIN);
  check("full access opens Manage Staff", staff.status === 200 && /staff-access=[^;]*staff/.test(staff.cookies), got(staff));
} else {
  console.log("NOTE  The server has no staff logins yet. Until it has, everybody signs in and sees the pages as before.");
}

console.log(failed ? `\n${failed} check(s) failed. Do not swap this container in.` : "\nAll good.");
process.exit(failed ? 1 : 0);
