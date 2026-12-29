import { NextRequest, NextResponse } from "next/server";
import { firstPage, PAGES } from "./app/lib/staff/access";
import { askWho, OPEN, remember, tokenIn } from "./app/lib/staff/session";

// Before a page opens: is somebody signed in, and is the page open for them? This brings everybody
// to the right page. The lock is the server, which asks again for everything that a page loads.
//
// Left out are server actions, and pages that are only fetched in advance: a page by itself holds
// nothing. Next.js reads this without running it, so the two lines have to be written out twice.
export const config = {
  matcher: [
    { source: "/", missing: [{ type: "header", key: "next-action" }, { type: "header", key: "next-router-prefetch" }] },
    { source: "/admin/:path*", missing: [{ type: "header", key: "next-action" }, { type: "header", key: "next-router-prefetch" }] },
  ],
};

const LOOK_AFTER_THEMSELVES = ["access", "live-meals", "live-orders", "low-ratings", "forgot", "password"];

export default async function middleware(req: NextRequest) {
  const at = req.nextUrl.pathname.split("/")[2];
  if (LOOK_AFTER_THEMSELVES.includes(at)) return NextResponse.next();
  const goTo = (path: string) => NextResponse.redirect(new URL(path, req.nextUrl));

  const token = tokenIn(req.cookies);
  const staff = await askWho(token);
  if (staff.state === "out") {
    return at === "login" ? NextResponse.next() : goTo(token ? "/admin/login?out=1" : "/admin/login");
  }
  if (staff.state === "unknown" && at === "login") return NextResponse.next();
  // Without an answer, what was open the last time still counts.
  const open = staff.state === "in" ? staff.open : req.cookies.get(OPEN)?.value.split(".");

  const page = PAGES.find(({ route }) => route === at);
  let response = NextResponse.next();
  if (!at || at === "login") {
    const first = open ? firstPage(open) : PAGES[0];
    response = goTo(first ? `/admin/${first.route}` : "/admin/no-access");
  } else if (page && open && !open.includes(page.needs)) {
    response = goTo("/admin/no-access");
  }
  if (staff.state === "in") remember(response.cookies, staff);
  return response;
}
