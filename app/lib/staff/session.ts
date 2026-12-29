// The login of whoever uses the staff app. For everything that runs on this app's server.
import { validate } from "@/app/actions/utils";
import loadConfig from "@/config/config";
import { openWith } from "./access";

const LOGIN = "admin"; // the token. Only this app's server reads it.
export const OPEN = "staff-access"; // what is open, for the first look of a page. No secret, and no lock: the server decides.

type Jar = {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options: object): unknown;
  delete(name: string): unknown;
};

export function tokenIn(jar: Pick<Jar, "get">) {
  const token = jar.get(LOGIN)?.value;
  return token && token !== "false" ? token : undefined; // "false" is how logging out was written before December 2026
}

export function remember(jar: Jar, { token, open }: { token?: string; open?: string[] }) {
  const lasts = { path: "/", maxAge: 30 * 24 * 60 * 60, sameSite: "lax", secure: true };
  if (token) jar.set(LOGIN, token, { ...lasts, httpOnly: true });
  if (open) jar.set(OPEN, open.join("."), lasts);
}

export function forget(jar: Jar) {
  jar.delete(LOGIN);
  jar.delete(OPEN);
}

// Headers only carry plain letters, so the password goes encoded. The plain one is for the server
// from before December 2026.
export const passwordHeaders = (password: string) => ({
  "own-password": encodeURIComponent(password),
  ...(/^[\x20-\x7e]*$/.test(password) ? { password } : {}),
});

export type Answer = { state: "in"; open: string[]; token?: string } | { state: "out" } | { state: "unknown" };

// Asks the server who this is. The new token is there when the old one gets old.
export async function askWho(token: string | undefined): Promise<Answer> {
  if (!token) return { state: "out" };
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/staff/me`, { headers: { token }, cache: "no-store", signal: AbortSignal.timeout(3000) });
    if (response.status === 404) return askOldServer(token);
    if (response.headers.get("staff-access") === "signed-out") return { state: "out" };
    if (!response.ok) return { state: "unknown" };
    const { access, token: newer } = await response.json();
    return { state: "in", open: openWith(access), token: newer };
  } catch (error) {
    console.error("Could not ask who is signed in: ", error);
    return { state: "unknown" };
  }
}

// The server from before December 2026 only knows superadmins and others. Everything is as it was
// then, so either side can go back without the other.
async function askOldServer(token: string): Promise<Answer> {
  const login = await validate(token);
  if (!login) return { state: "out" };
  const full = openWith(["full"]).filter((need) => need !== "staff");
  return { state: "in", open: login.role === "superadmin" ? full : full.filter((need) => need !== "full") };
}
