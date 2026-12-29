import { NextRequest, NextResponse } from "next/server";
import {validate } from "./app/actions/utils";
import { cookies } from "next/headers";
import { loginCookie } from "./app/actions/loginCookie";



export default async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // Someone opens or reloads a page, instead of moving on inside the open portal.
  const pageLoad = req.method === "GET" && (req.headers.get("accept") ?? "").includes("text/html");

  // A login on www. does not count without it, so everyone uses the address without it.
  const host = req.headers.get("host") ?? "";
  if (pageLoad && host.startsWith("www.")) {
    return NextResponse.redirect(`https://${host.slice(4)}${path}${req.nextUrl.search}`, 307);
  }

  const adminRoutes = ["/admin/search-guests","/admin/manage-rooms","/admin/send-email","/admin/add-guest","/admin/analytics", "/admin/add-booking", "/admin/manage-meals", "/admin/add-movement", "/admin/manage-movement", "/admin/movement-info", "/admin/master-table", "/admin/ordering", "/admin/orders", "/admin/manage-items", "/admin/coupons", "/admin/feedbacks", "/admin/emails", "/admin/check-logs", "/admin/audit-logs"] ;
  const isAdminRoute = adminRoutes.includes(path) || path.startsWith("/admin/manage-rooms/");
  const adminCookie = await validate(cookies().get("admin")?.value);


  if (path === "/") {
    return NextResponse.redirect(new URL("/admin/login",req.nextUrl));
  }
  if(isAdminRoute && !adminCookie) {
    console.log("redirected from here")
    return NextResponse.redirect(new URL("/admin/login",req.nextUrl));
  }
  
  if (adminCookie && path.startsWith("/admin/analytics") && adminCookie.role !== "superadmin") {
    return NextResponse.redirect(new URL("/admin/search-guests",req.nextUrl));
  }
  
  if (path.startsWith("/admin/login") && adminCookie) {
    return NextResponse.redirect(new URL("/admin/search-guests",req.nextUrl));
  }  
  
  if (path === "/admin") {
    // console.log("redirected from here 2")
    return NextResponse.redirect(new URL("/admin/search-guests",req.nextUrl));
  }

  const response = NextResponse.next();
  // Only on a page load: an answer that arrives late can then never undo a logout.
  if (adminCookie && pageLoad) {
    response.cookies.set("admin", req.cookies.get("admin")!.value, loginCookie);
  }
  return response;
}
