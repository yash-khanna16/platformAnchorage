"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { tokenIn } from "@/app/lib/staff/session";

export async function getAuthAdmin() {
  const value = tokenIn(cookies());
  return value ? { value } : redirect("/admin/login");
}
