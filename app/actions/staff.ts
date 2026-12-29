"use server";

// Signing in, choosing a password, and Manage Staff. A refusal comes back as an answer: a thrown
// error would reach the browser without its text.
import { cookies } from "next/headers";
import { openWith } from "@/app/lib/staff/access";
import fetchAsStaff, { isLeaving } from "@/app/lib/staff/fetchAsStaff";
import { forget, passwordHeaders, remember } from "@/app/lib/staff/session";
import loadConfig from "@/config/config";

// offline: no answer, or the server is in trouble. wrong: something typed is not right, `message` says what.
export type Refused<Reason extends string = never> = { ok: false; reason: Reason | "wrong" | "offline"; message?: string };
type Answer<Data, Reason extends string = never> = ({ ok: true } & Data) | Refused<Reason>;

async function ask(path: string, { body, signedIn = false }: { body?: object; signedIn?: boolean }): Promise<any> {
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await (signedIn ? fetchAsStaff : fetch)(`${BACKEND_URL}/api/staff/${path}`, {
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(20 * 1000),
    });
    if (response.ok) return await response.json();
    return response.status === 400 ? { ok: false, reason: "wrong", message: (await response.json()).message } : { ok: false, reason: "offline" };
  } catch (error) {
    if (isLeaving(error)) throw error;
    console.error(`${path} failed: `, error);
    return { ok: false, reason: "offline" };
  }
}

// ---- Signing in

export async function signIn(email: string, password: string): Promise<Answer<{}, "wait">> {
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/loginAdmin`, {
      headers: { email: email.trim().replace(/[^\x20-\x7e]/g, "?"), ...passwordHeaders(password) }, // headers only carry plain letters
      cache: "no-store",
      signal: AbortSignal.timeout(20 * 1000),
    });
    if (response.status === 429) return { ok: false, reason: "wait" };
    if (response.status >= 500) return { ok: false, reason: "offline" };
    const { token, access } = await response.json();
    if (!token) return { ok: false, reason: "wrong" };
    remember(cookies(), { token, open: access && openWith(access) });
    return { ok: true };
  } catch (error) {
    console.error("Signing in failed: ", error);
    return { ok: false, reason: "offline" };
  }
}

export async function signOut() {
  forget(cookies());
}

export async function sendForgottenLink(email: string): Promise<Answer<{}>> {
  return ask("forgot", { body: { email } });
}

export type LinkOwner = Answer<{ email: string; name: string }, "dead">;
export async function readLink(link: string): Promise<LinkOwner> {
  return ask("link", { body: { link } });
}

export async function choosePassword(link: string, password: string): Promise<Answer<{}, "dead">> {
  const { token, access, ...answer } = await ask("password", { body: { link, password } });
  if (answer.ok) remember(cookies(), { token, open: openWith(access) });
  return answer;
}

// ---- Manage Staff

export type Person = {
  email: string;
  name: string;
  access: string[];
  last_seen: string | null;
  invited_at: string | null; // since when a link waits to be used
  you: boolean;
};
export type NewLink = { link: string; sent: boolean }; // sent: by email

// They have no login. A link opens today's meal list on their phone.
export type Caretaker = { id: string; name: string; last_seen: string | null };

export async function fetchStaff(): Promise<Answer<{ people: Person[]; caretakers: Caretaker[] }>> {
  const [people, caretakers] = await Promise.all([ask("people", { signedIn: true }), ask("caretakers", { signedIn: true })]);
  if (!Array.isArray(people)) return people;
  return Array.isArray(caretakers) ? { ok: true, people, caretakers } : caretakers;
}

export async function addStaff(person: { name: string; email: string; access: string[] }): Promise<Answer<NewLink, "taken">> {
  return ask("add", { body: person, signedIn: true });
}

// `was` is what the screen showed. Somebody else may have changed the person since.
type Editable = Pick<Person, "name" | "access">;
export async function changeStaff(email: string, now: Editable, was: Editable): Promise<Answer<{}, "changed" | "gone">> {
  return ask("change", { body: { email, ...now, was }, signedIn: true });
}

export async function sendNewLink(email: string): Promise<Answer<NewLink, "gone">> {
  return ask("newlink", { body: { email }, signedIn: true });
}

export async function removeStaff(email: string): Promise<Answer<{}>> {
  return ask("remove", { body: { email }, signedIn: true });
}

export async function addCaretaker(name: string): Promise<Answer<{ link: string }>> {
  return ask("caretakers/add", { body: { name }, signedIn: true });
}

export async function renameCaretaker(id: string, name: string): Promise<Answer<{}, "gone">> {
  return ask("caretakers/change", { body: { id, name }, signedIn: true });
}

export async function renewMealLink(id: string): Promise<Answer<{ link: string }, "gone">> {
  return ask("caretakers/newlink", { body: { id }, signedIn: true });
}

export async function removeCaretaker(id: string): Promise<Answer<{}>> {
  return ask("caretakers/remove", { body: { id }, signedIn: true });
}
