// Asks this app's own addresses (route.ts under app/admin) for something, or changes something there. Not
// server actions, because on a bad line the same goes out once more beside a try that hangs, and actions
// wait for each other.
import { checkOrder, stamp } from "./inOrder";
import { insist } from "./insist";
import { refreshAccess } from "./staff/useAccess";

// `message` is there when the server says what is not right.
export type Answer<Data> = { ok: true; data: Data } | { ok: false; message?: string };

const pause = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

async function send<Data>(ask: (signal: AbortSignal) => Promise<Response>): Promise<Answer<Data>> {
  try {
    const { response, answer } = await insist(async (signal) => {
      const response = await ask(signal);
      if (response.status === 504) throw new Error("The server did not answer");
      return { response, answer: await response.json() };
    });
    if (response.ok) return { ok: true, data: answer };
    if (["signed-out", "closed"].includes(response.headers.get("staff-access") ?? "")) {
      // This leaves for the page that says so. Until then nobody has to read anything here.
      await refreshAccess();
      await pause(5);
    }
    return { ok: false, message: response.status < 500 ? answer.message : undefined };
  } catch {
    return { ok: false };
  }
}

export const read = <Data>(address: string) => send<Data>((signal) => fetch(address, { cache: "no-store", signal }));

const post = (address: string, body: object, more: RequestInit) =>
  fetch(address, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store", ...more });

// For what can arrive twice or late without doing harm. It arrives even if another app opens in front now.
export const tell = <Data>(address: string, body: object) => send<Data>((signal) => post(address, body, { signal, keepalive: true }));

// The same, numbered, because a switch that was stuck must not turn back a later one.
export const change = <Data>(address: string, body: object) =>
  send<Data>(async (signal) => {
    const order = stamp();
    const response = await post(address, { ...body, ...order }, { signal });
    checkOrder(response, order.turn);
    return response;
  });
