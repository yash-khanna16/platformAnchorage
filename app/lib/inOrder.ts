// What got stuck on a bad line can arrive half a minute later, and would undo what was saved in the
// meantime. So every try has a rising number, and the server leaves out what is older than the last one
// from the same tab, see service/inOrder.ts there. A tab keeps its name when somebody loads the page
// again because it hangs.
const TAB = "meals-tab"; // from when only the meals were numbered
const TOO_LATE = 409;
let turn = 0;

// Goes out with every try.
export function stamp() {
  const page = sessionStorage.getItem(TAB) ?? Math.random().toString(36).slice(2);
  sessionStorage.setItem(TAB, page);
  turn = Math.max(turn + 1, Date.now());
  return { page, turn };
}

export const lastTurn = () => turn;

// For the answer to the try with this number.
export function checkOrder({ status }: Response, number: number) {
  if (status !== TOO_LATE) return;
  // Refused, and nothing newer went out from here: the clock was set back, or the tab was doubled.
  // Under a new name it goes through.
  if (number === turn) sessionStorage.removeItem(TAB);
  throw new Error("Overtaken by a later try");
}
