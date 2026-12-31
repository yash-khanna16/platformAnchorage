// Keeps one day of the meal list on the screen. It loads the day, loads it again when something
// changed, and saves what is pressed here.
//
// A press shows at once and is saved a moment later. Everything that is sent says how it should
// be, never "one more", so after a dropped line it can simply go out again.
import { Meal, MealDay, MealTrouble, Plates, readMealDay, Row, saveMealDay } from "@/app/lib/meals";
import { sayViewOnly } from "@/app/lib/staff/useAccess";

type Cell = { booking_id: string; meal: Meal };
type Press =
  | ({ step: "plates" } & Cell & Plates)
  | ({ step: "came"; came: boolean } & Cell)
  | { step: "informed"; meal: Meal; informed: boolean; seen: ({ booking_id: string } & Plates)[] };

export type Notice = { color: "neutral" | "success" | "danger"; text: string };
const SAVING: Notice = { color: "neutral", text: "Auto Saving Changes..." };
const SAVED: Notice = { color: "success", text: "Meals updated successfully!" };
export const FAILED: Notice = { color: "danger", text: "Something went wrong.. Please try again!" };

const SAVE_DELAY = 1000;
const TRY_AGAIN_AFTER = 3 * 1000;
const TRY_FOR = 60 * 1000; // the hotel's line drops for a moment now and then

const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

// The list as it looks with a press that is not saved yet.
function withPress(list: MealDay, press: Press): MealDay {
  if (press.step === "informed") {
    const meal = { ...list.meals[press.meal], told: press.informed ? "" : null, changed: [] };
    return { ...list, meals: { ...list.meals, [press.meal]: meal } };
  }
  const change = (cells: Row["meals"]): Row["meals"] => {
    const cell = cells[press.meal];
    const now =
      press.step === "plates"
        ? { ...cell, veg: press.veg, nonveg: press.nonveg, state: "decided" as const }
        : { ...cell, came: press.came ? clock() : null };
    return { ...cells, [press.meal]: now };
  };
  return { ...list, rows: list.rows.map((row) => (row.booking_id === press.booking_id ? { ...row, meals: change(row.meals) } : row)) };
}

// What did not change stays the same object, so only the rest is drawn again.
const same = <T>(before: T | undefined, now: T) => (before && JSON.stringify(before) === JSON.stringify(now) ? before : now);
function keepSame(before: MealDay | undefined, now: MealDay): MealDay {
  const known = new Map(before?.rows.map((row) => [row.booking_id, row]));
  return same(before, { ...now, rows: now.rows.map((row) => same(known.get(row.booking_id), row)) });
}

export type DayKeeper = ReturnType<typeof keepDay>;

export function keepDay(
  day: string,
  tell: { list: (list: MealDay) => void; trouble: (isRefused: boolean) => void; notice: (notice: Notice) => void },
  after: Promise<unknown> // the day before this one on the screen is saved first
) {
  let saved: MealDay | undefined;
  let shown: MealDay | undefined;
  let presses: Press[] = []; // not saved yet
  let timer: ReturnType<typeof setTimeout>;
  let stopped = false;
  let willLoad = false;
  let willSend = false;
  // One request at a time, so an older answer never replaces a newer one.
  let line: Promise<unknown> = after;
  const next = (work: () => Promise<void>) => (line = line.then(work, work));
  const notice = (one: Notice) => !stopped && tell.notice(one);

  function show() {
    if (!saved || stopped) return;
    shown = presses.reduce(withPress, saved);
    tell.list(shown);
  }

  async function load() {
    willLoad = false;
    try {
      saved = keepSame(saved, await readMealDay(day));
      show();
    } catch (trouble) {
      const isRefused = trouble instanceof MealTrouble && trouble.isRefused;
      if (!stopped && (!saved || isRefused)) tell.trouble(isRefused);
    }
  }

  function look() {
    if (willLoad || stopped) return;
    willLoad = true;
    next(load);
  }

  async function sendAll() {
    willSend = false;
    while (presses.length > 0) {
      // Numbers go out together, a tick alone.
      const others = presses.findIndex((press) => press.step !== "plates");
      const batch = presses.slice(0, others === -1 ? presses.length : Math.max(others, 1));
      const answer = await deliver(batch);
      if (!answer) {
        presses = [];
        notice(FAILED);
        await load(); // shows what is really saved
        show();
        return;
      }
      presses = presses.slice(batch.length);
      saved = keepSame(saved, answer);
      show();
      // A booking that was deleted meanwhile has nothing to save.
      const isGone = (press: Press) => "booking_id" in press && !answer.rows.some((row) => row.booking_id === press.booking_id);
      if (batch.some(isGone)) notice(FAILED);
    }
  }

  // Null if it does not get through.
  async function deliver(batch: Press[]): Promise<MealDay | null> {
    const { step, ...one } = batch[0];
    // Of several presses on one number, the last one counts.
    const plates = new Map<string, object>();
    for (const { step, ...press } of batch) if ("booking_id" in press) plates.set(`${press.meal} ${press.booking_id}`, press);
    const until = Date.now() + TRY_FOR;
    let isSaying = step === "plates"; // a tick needs no words, unless it takes long
    for (;;) {
      if (isSaying) notice(SAVING);
      try {
        const answer = await saveMealDay(step, step === "plates" ? { day, plates: Array.from(plates.values()) } : { day, ...one });
        if (isSaying) notice(SAVED);
        return answer;
      } catch (trouble) {
        if (!(trouble instanceof MealTrouble && trouble.isPassing) || Date.now() > until) return null;
        isSaying = true;
        await new Promise((done) => setTimeout(done, TRY_AGAIN_AFTER));
      }
    }
  }

  function send() {
    clearTimeout(timer);
    if (willSend || presses.length === 0) return;
    willSend = true;
    next(sendAll);
  }

  function press(one: Press) {
    if (sayViewOnly()) return;
    presses = [...presses, one];
    show();
    clearTimeout(timer);
    if (one.step === "plates") timer = setTimeout(send, SAVE_DELAY);
    else send();
  }

  look();

  return {
    look,
    setPlates: (booking_id: string, meal: Meal, { veg, nonveg }: Plates) => press({ step: "plates", booking_id, meal, veg, nonveg }),
    setCame: (booking_id: string, meal: Meal, came: boolean) => press({ step: "came", booking_id, meal, came }),
    // Goes out with the numbers on this screen, because those are what the kitchen was told.
    setInformed(meal: Meal, informed: boolean) {
      if (!shown) return;
      const seen = shown.rows.map(({ booking_id, meals }) => ({ booking_id, veg: meals[meal].veg, nonveg: meals[meal].nonveg }));
      press({ step: "informed", meal, informed, seen });
    },
    isSaved: () => presses.length === 0,
    // Saves what is left. The answer says when that is done.
    stop() {
      stopped = true;
      send();
      return line;
    },
  };
}
