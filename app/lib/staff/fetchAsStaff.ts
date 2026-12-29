import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { tokenIn } from "./session";

// Stands in for the plain fetch wherever the server wants a login. It takes the login of this
// moment, not the one from when a page was opened. When the server says that somebody is signed
// out or has no access, the screen goes to the page that says so.
export default async function fetchAsStaff(url: string, { headers, ...init }: RequestInit & { headers?: Record<string, string> } = {}) {
  const token = tokenIn(cookies());
  if (!token) redirect("/admin/login");
  const response = await fetch(url, { ...init, headers: { ...headers, token } });
  const refusal = response.headers.get("staff-access");
  if (refusal === "signed-out") redirect("/admin/login?out=1");
  if (refusal === "closed") redirect("/admin/no-access");
  return response;
}

// Next.js leaves for another page by throwing. A catch that turns errors into messages has to let that through.
export const isLeaving = (error: unknown) => String((error as { digest?: unknown } | null)?.digest).startsWith("NEXT_REDIRECT");
