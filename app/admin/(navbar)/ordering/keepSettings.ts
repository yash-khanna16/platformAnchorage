// Keeps the settings of the Ordering page and saves what is changed there.
//
// Guests see the times at once, so only finished times go out: when somebody leaves the row, presses
// Enter, or stops for a few seconds. A row whose times make no sense waits and says why. Every
// change names only its own fields and what they were before, so nobody undoes the work of somebody
// else, and after a dropped line it can simply go out again.
//
// There is one for the open portal, not one for each visit to the page: what could not be saved is
// still there when somebody comes back.
import { OrderingHours, OrderingSettings } from "@/app/actions/api";
import { sayViewOnly } from "@/app/lib/staff/useAccess";

export type Fields = Partial<OrderingHours & { days: string }>;
type Switches = Partial<Pick<OrderingSettings, "open" | "during_buffets" | "snow" | "weather">>;
type Edit = { was: Fields; now: Fields };
// problem: these times can't go out. failed: they didn't get through. told: nothing is left to save.
export type Note = { kind: "saving" | "slow" | "saved" | "back" | "problem" | "failed" | "told"; text?: string };
export const KITCHEN = "kitchen"; // every other row goes by the name of its buffet

export type View = {
  settings: OrderingSettings | null; // with what is typed and not saved yet
  isMissing: boolean; // could not be loaded
  notes: Record<string, Note | undefined>;
  undos: Record<string, Edit[] | undefined>; // saved here since the portal was opened, the last one at the end
};

const CLASH: Note = { kind: "told", text: "Somebody else just changed this. These are the times now." };

const PAUSE = 4 * 1000;
const TRY_AGAIN_AFTER = 3 * 1000;
const TRY_FOR = 60 * 1000; // the hotel's line drops for a moment now and then
const ADDRESS = "/admin/ordering-settings";

class Trouble extends Error {
  constructor(message: string, readonly isPassing: boolean) {
    super(message);
  }
}

async function ask<T>(body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(ADDRESS, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      cache: "no-store",
      keepalive: !!body, // arrives even if the tab is closed now
      signal: AbortSignal.timeout(15 * 1000),
    });
    const answer = await response.json();
    if (response.ok) return answer;
    if (response.status < 500) throw new Trouble(answer.message ?? "Please reload the page.", false);
  } catch (error) {
    if (error instanceof Trouble) throw error;
  }
  throw new Trouble("Please check the internet.", true);
}
const change = (part: string, edit: { was: object; now: object }) =>
  ask<{ settings: OrderingSettings; clash: boolean }>({
    ...(part === KITCHEN || part === "switches" ? { part } : { part: "buffet", name: part }),
    was: edit.was,
    now: edit.now,
  });

export const clock = (time: string) => {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}:${time.slice(3)} ${hour < 12 ? "am" : "pm"}`;
};
const rowOf = (settings: OrderingSettings, part: string): Fields | undefined =>
  part === KITCHEN ? settings.kitchen : settings.buffets.find(({ name }) => name === part);

// Why the times can't go out like this, or nothing. The server has the last word.
function problemOf(part: string, { from, to, days }: Fields) {
  if (!from || !to) return "Fill in both times.";
  if (from === to) return "Both times are the same.";
  // The kitchen may work past midnight. For a buffet that is a slip.
  if (part !== KITCHEN && days !== "off" && to < from && to !== "00:00") return "It ends before it starts. Check am and pm.";
}

function keepSettings() {
  let saved: OrderingSettings | null = null;
  let edits: Record<string, Edit | undefined> = {};
  let onItsWay = ""; // the row that is being sent
  let view: View = { settings: null, isMissing: false, notes: {}, undos: {} };
  const pauses: Record<string, ReturnType<typeof setTimeout>> = {};
  const listeners = new Set<() => void>();
  // One request at a time, so an older answer never replaces a newer one.
  let line: Promise<unknown> = Promise.resolve();
  const next = <T>(work: () => Promise<T>): Promise<T> => {
    const done = line.then(work, work);
    line = done.catch(() => {});
    return done;
  };

  const warn = (event: BeforeUnloadEvent) => event.preventDefault();
  function show(more: Partial<View> = {}) {
    const put = <T extends object>(part: string, row: T): T => ({ ...row, ...edits[part]?.now });
    const settings = saved && {
      ...saved,
      kitchen: put(KITCHEN, saved.kitchen),
      buffets: saved.buffets.map((buffet) => put(buffet.name, buffet)),
    };
    view = { ...view, settings, ...more };
    if (Object.values(edits).some(Boolean)) window.addEventListener("beforeunload", warn);
    else window.removeEventListener("beforeunload", warn);
    listeners.forEach((listener) => listener());
  }
  const note = (part: string, one?: Note) => show({ notes: { ...view.notes, [part]: one } });
  const setUndos = (part: string, list: Edit[]) => show({ undos: { ...view.undos, [part]: list } });

  const load = () =>
    next(async () => {
      try {
        saved = await ask<OrderingSettings>();
        show({ isMissing: false });
      } catch {
        show({ isMissing: !saved });
      }
    });

  function type(part: string, fields: Fields) {
    const row = saved && rowOf(saved, part);
    if (!row) return;
    const edit = edits[part];
    const was = { ...edit?.was };
    const now = { ...edit?.now, ...fields };
    for (const field of Object.keys(now) as (keyof Fields)[]) {
      was[field] ??= row[field];
      if (now[field] !== was[field] || onItsWay === part) continue;
      delete was[field];
      delete now[field];
    }
    edits = { ...edits, [part]: Object.keys(now).length ? { was, now } : undefined };
    note(part);
    clearTimeout(pauses[part]);
    if (edits[part]) pauses[part] = setTimeout(() => save(part), PAUSE);
  }

  function save(part: string) {
    clearTimeout(pauses[part]);
    if (!edits[part]) return;
    const problem = view.settings && problemOf(part, rowOf(view.settings, part) ?? {});
    if (problem) return note(part, { kind: "problem", text: `Not saved. ${problem}` });
    if (sayViewOnly()) return drop(part);
    note(part, { kind: "saving" });
    next(() => deliver(part));
  }

  // Back to what is saved.
  function drop(part: string) {
    clearTimeout(pauses[part]);
    edits = { ...edits, [part]: undefined };
    note(part);
  }

  async function deliver(part: string) {
    const until = Date.now() + TRY_FOR;
    for (;;) {
      const edit = edits[part];
      // Typed on in the meantime: it goes out when that is finished.
      if (!edit || !view.settings || view.notes[part]?.kind === "problem" || !view.notes[part]) return;
      try {
        onItsWay = part;
        const { settings, clash } = await change(part, edit).finally(() => (onItsWay = ""));
        saved = settings;
        const left = edits[part];
        settle(part, edit, clash);
        if (clash) {
          setUndos(part, []);
          note(part, CLASH);
        } else {
          setUndos(part, [...(view.undos[part] ?? []), edit]);
          if (left === edit) note(part, { kind: "saved" });
        }
        return;
      } catch (error) {
        const trouble = error as Trouble;
        if (edits[part] !== edit) return;
        if (!trouble.isPassing || Date.now() > until) return note(part, { kind: "failed", text: `Not saved. ${trouble.message}` });
        note(part, { kind: "slow" });
        await new Promise((done) => setTimeout(done, TRY_AGAIN_AFTER));
      }
    }
  }

  // Takes away what has arrived. What was typed meanwhile stays, on top of it.
  function settle(part: string, sent: Edit, clash: boolean) {
    const left = edits[part];
    const row = saved && rowOf(saved, part);
    if (!left || !row) return;
    const was: Fields = {};
    const now: Fields = {};
    for (const field of Object.keys(left.now) as (keyof Fields)[]) {
      if (left.now[field] === row[field] || (clash && left.now[field] === sent.now[field])) continue;
      now[field] = left.now[field];
      was[field] = field in sent.now ? row[field] : left.was[field];
    }
    edits = { ...edits, [part]: Object.keys(now).length ? { was, now } : undefined };
  }

  return {
    listen(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read: () => view,
    load,
    type,
    save,
    // Leaving the page: what is finished goes out now.
    leave: () => Object.keys(edits).forEach((part) => view.notes[part]?.kind !== "saving" && view.notes[part]?.kind !== "slow" && save(part)),
    drop,
    undo(part: string) {
      const last = view.undos[part]?.at(-1);
      if (!last || edits[part]) return;
      note(part, { kind: "saving" });
      next(async () => {
        try {
          const { settings, clash } = await change(part, { was: last.now, now: last.was });
          saved = settings;
          setUndos(part, clash ? [] : view.undos[part]?.slice(0, -1) ?? []);
          if (edits[part]) return;
          note(part, clash ? CLASH : { kind: "back" });
        } catch (error) {
          if (!edits[part]) note(part, { kind: "told", text: `Not changed back. ${(error as Trouble).message}` });
        }
      });
    },
    // A switch says what is true, so it only moves once it is saved. False: somebody else was faster, and theirs stays.
    flip(switches: Switches) {
      return next(async () => {
        const was = Object.fromEntries(Object.keys(switches).map((name) => [name, saved?.[name as keyof Switches]]));
        try {
          const { settings, clash } = await change("switches", { was, now: switches });
          saved = settings;
          show();
          return !clash;
        } catch (error) {
          load(); // it may have arrived all the same
          throw error;
        }
      });
    },
  };
}

export const keeper = keepSettings();
