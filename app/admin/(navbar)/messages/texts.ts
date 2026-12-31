// The messages themselves, the way staff want them. What they can be put together from comes from the
// server with its words, so a new moment, fill-in or condition there needs nothing here.
import { change, tell } from "@/app/lib/answers";
import { ADDRESS, ArrivalsDay, clock, see, set } from "@/app/lib/messages";

export type Unit = "minutes" | "hours" | "days";
export type Condition = { what: string; is: string; value: string };
export type Text = {
  name: string; // only staff see it
  at: string; // the moment
  n: number; // so long before or after it
  unit: Unit;
  clock: string; // for days, "18:00"
  by_itself: boolean;
  who: Condition[]; // every one has to fit
  subject: string; // of an email
  text: string;
  button: { opens: string; words: string; link: string } | null;
};
export type Message = Text & {
  kind: string;
  on: boolean;
  own: boolean; // written here, the others came with the software
  stays: boolean; // at its moment
  original: Text | null;
  approval: { state: "waiting" | "refused"; reason: string | null; old: boolean } | null; // by WhatsApp. old: an earlier text goes out
};
export type Moment = {
  at: string;
  words: string;
  group: "before" | "here" | "writes";
  timed?: true; // some time before or after it
  car?: true; // only for guests with a hotel car
  email?: true;
  answer?: true; // in a chat that the guest began
  alone?: true; // not for other messages
  by_hand?: true; // never by itself
};
export type Settings = { name: string; number: string; houses: string[]; address: string; by_itself: boolean; quiet: number; ride: number; remind: number };
export type MessagesPage = Pick<ArrivalsDay, "connected" | "trouble"> & {
  settings: Settings;
  messages: Message[];
  new_one: Text; // what a new message begins with
  moments: Moment[];
  fill_ins: { word: string; label: string; example: string }[];
  lines: { word: string; label: string }[];
  conditions: { what: string; words: string; value: "text" | "times" | "number" | "rooms" | null; answers: Record<string, [string, string]> }[];
  opens: { opens: string; words: string; button: string }[];
  companies: string[];
};
export const fetchTexts = () => see<MessagesPage>("texts");

// While somebody writes: how a guest would read it, and what is not right, box by box.
export type Problems = Partial<Record<"name" | "when" | "who" | "subject" | "text" | "button", string>>;
export type Tried = { problems: Problems; text: string; button: string | null; cases: { one: string; words: string; on: boolean }[] };
export const tryText = (kind: string, text: Text, cases: string[]) => tell<Tried>(ADDRESS, { step: "try", kind, ...text, cases });

export type Saved = { ok: true } | { ok: false; problems: Problems };
export const saveText = ({ kind, on, ...text }: Draft) => set<Saved>("save", { ...text, kind, on }, change);
export const switchText = (kind: string, on: boolean) => set<object>("switch", { kind, on }, change);
export const deleteText = (kind: string) => set<object>("delete", { kind }, change);

// ---- Being written

export type Draft = Text & Pick<Message, "kind" | "on">;

export const textOf = ({ name, at, n, unit, clock, by_itself, who, subject, text, button }: Text): Text => ({
  name,
  at,
  n,
  unit,
  clock,
  by_itself,
  who: who.map(({ what, is, value }) => ({ what, is, value })),
  subject,
  text,
  button: button && { opens: button.opens, words: button.words, link: button.link },
});
export const isSame = (a: Text, b: Text) => JSON.stringify(textOf(a)) === JSON.stringify(textOf(b));

// ---- In words

export const momentOf = ({ at }: Pick<Text, "at">, { moments }: MessagesPage) => moments.find((one) => one.at === at)!;
const hour = (time: string) => clock(`2000-01-01T${time}+05:30`, true); // "18:00" is "6 pm"
export const count = (n: number, unit: Unit) => (n === 1 ? unit.slice(0, -1) : unit);

// "1 day before the check-out, 8 pm"
export function goesOut(message: Text, page: MessagesPage) {
  const { n, unit, clock } = message;
  const { words, timed } = momentOf(message, page);
  return timed ? `${n} ${count(n, unit)} ${words}${unit === "days" ? `, ${hour(clock)}` : ""}` : words;
}

// "With a hotel car, arrives 10 pm to 6 am"
export function forWhom(message: Text, page: MessagesPage) {
  const before = momentOf(message, page).car ? ["With a hotel car"] : [];
  const conditions = message.who.map(({ what, is, value }, i) => {
    const kind = page.conditions.find((one) => one.what === what)!;
    const words = kind.answers[is][1];
    const isFirst = i === 0 && before.length === 0;
    return (isFirst ? words : words[0].toLowerCase() + words.slice(1)).replace("{}", kind.value === "times" ? value.split("-").map(hour).join(" to ") : value);
  });
  return [...before, ...conditions].join(", ") || "Everybody";
}

export function whoSends(message: Text, page: MessagesPage) {
  const { email, answer } = momentOf(message, page);
  const isOn = page.connected && page.settings.by_itself;
  if (answer) return isOn ? "By itself" : "Not sent";
  return message.by_itself && (email || isOn) ? "By itself" : "You tap Send";
}

// The first line after the greeting, as a guest reads it.
export function firstLine({ text }: Text, { fill_ins }: MessagesPage) {
  const lines = text.split("\n").filter((line) => line.trim() && !/^\s*\{only /.test(line));
  const line = lines.find((line) => !/\{name\}\W*$/.test(line)) ?? lines[0] ?? "";
  return line.replace(/\{([^{}]*)\}/g, (_, word) => fill_ins.find((one) => one.word === word)?.example ?? "").replace(/\*/g, "");
}
