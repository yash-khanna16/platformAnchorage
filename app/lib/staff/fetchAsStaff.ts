import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { tokenIn } from "./session";

// Next.js leaves for another page by throwing an error. It carries all cookies along, and many
// functions write their errors to the log, where a login has no place.
function leaveFor(page: string): never {
  try {
    redirect(page);
  } catch (error) {
    throw Object.defineProperty(error as object, "mutableCookies", { enumerable: false });
  }
}

// Stands in for the plain fetch wherever the server wants a login. It takes the login of this
// moment, not the one from when a page was opened. When the server says that somebody is signed
// out or has no access, the screen goes to the page that says so.
export default async function fetchAsStaff(url: string, { headers, ...init }: RequestInit & { headers?: Record<string, string> } = {}) {
  const token = tokenIn(cookies());
  if (!token) leaveFor("/admin/login");
  const response = await fetch(url, { ...init, headers: { ...headers, token } });
  const refusal = response.headers.get("staff-access");
  if (refusal === "signed-out") leaveFor("/admin/login?out=1");
  if (refusal === "closed") leaveFor("/admin/no-access");
  return response;
}

// A catch that turns errors into messages has to let that error through.
export const isLeaving = (error: unknown) => String((error as { digest?: unknown } | null)?.digest).startsWith("NEXT_REDIRECT");
