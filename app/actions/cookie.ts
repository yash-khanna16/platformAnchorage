"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { forget, tokenIn } from "@/app/lib/staff/session";

export async function getAuthAdmin() {
  const value = tokenIn(cookies());
  return value ? { value } : redirect("/admin/login");
}

// Logout. The name is the one it always had, so that Logout also works on a page that was open
// before a release or before a way back.
export async function deleteAuthAdmin() {
  forget(cookies());
}

// For login pages that were open when the staff logins went live, see loginAdmin in api.ts, which
// has kept the login already. Both can go some days later, with the two lines in login/page.tsx.
export async function setAuthAdmin() {}
