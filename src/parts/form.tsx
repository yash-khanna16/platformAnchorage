// Forms: what is typed is kept until the tab is closed, and is checked when it is sent.
import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Trouble } from "../api.ts";
import { recall, remember } from "../memory.ts";
import { texts } from "../texts.ts";
import { track } from "../track.ts";
import { Call, Note } from "./bits.tsx";
import { Icon } from "./icon.tsx";

type Checks<T> = { [name in keyof T]?: (value: string, values: T) => string };
export type Form<T> = {
  values: T;
  set: (change: Partial<T>) => void;
  wrong: (name: keyof T) => string;
  passes: () => T | null; // what is typed, or null after pointing at the first mistake
};

export function useForm<T extends Record<string, string>>(name: string, empty: T, checks: Checks<T>): Form<T> {
  const [values, setValues] = useState(empty);
  const [tried, setTried] = useState(false);
  const newest = useRef(values);
  const set = (change: Partial<T>) => {
    newest.current = { ...newest.current, ...change };
    setValues(newest.current);
    remember(name, newest.current);
  };
  // Some browsers fill in a field without saying so, and somebody quick types before the page is ready.
  const readFields = () => {
    const change: Partial<T> = {};
    for (const field of Object.keys(empty) as (keyof T & string)[]) {
      const input = document.getElementById(field) as HTMLInputElement | null;
      if (input?.value && input.type !== "checkbox" && input.value !== newest.current[field]) change[field] = input.value as T[typeof field];
    }
    return change;
  };
  useLayoutEffect(() => set({ ...recall<T>(name), ...readFields() }), []); // before anything is painted
  const check = (field: keyof T) => checks[field]?.(newest.current[field], newest.current) ?? "";
  return {
    values,
    set,
    wrong: (field) => (tried ? check(field) : ""),
    passes: () => {
      set(readFields());
      setTried(true);
      const first = (Object.keys(checks) as (keyof T & string)[]).find(check);
      if (!first) return newest.current;
      const input = document.getElementById(first) as HTMLInputElement | null;
      track("form_wrong", { part: input?.labels?.[0]?.textContent?.trim() ?? first });
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: "center" });
      return null;
    },
  };
}

// One thing at a time, however often somebody taps.
export function useOnce(): [busy: boolean, once: (work: () => Promise<void>) => Promise<void>] {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const once = async (work: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await work();
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return [busy, once];
}

type FieldProps = { id: string; label: string; wrong?: string; optional?: boolean; children: ComponentChildren };
export const Field = ({ id, label, wrong, optional, children }: FieldProps) => (
  <div class={wrong ? "field bad" : "field"}>
    <label for={id}>
      {label} {optional && <i>{texts.book.optional}</i>}
    </label>
    {children}
    <Wrong id={id} text={wrong} />
  </div>
);

export const Wrong = ({ id, text }: { id: string; text?: string }) =>
  text ? (
    <p class="wrong" id={`${id}-wrong`} role="alert">
      <Icon name="warning" size={18} />
      {text}
    </p>
  ) : null;

type InputProps<T> = { form: Form<T>; id: keyof T & string; numbers?: boolean; [attribute: string]: unknown };
export function Input<T>({ form, id, numbers, ...rest }: InputProps<T>) {
  const wrong = form.wrong(id);
  return (
    <input
      class={numbers ? "input num" : "input"}
      id={id}
      name={id}
      type="text"
      value={form.values[id] as string}
      onInput={(event: Event) => form.set({ [id]: (event.target as HTMLInputElement).value } as Partial<T>)}
      aria-invalid={wrong ? true : undefined}
      aria-describedby={wrong ? `${id}-wrong` : undefined}
      {...rest}
    />
  );
}

type SelectProps<T> = { form: Form<T>; id: keyof T & string; options: [value: string, text: string][]; label?: string };
export const Select = <T,>({ form, id, options, label }: SelectProps<T>) => (
  <span class="pick">
    <select class="input" id={id} name={id} aria-label={label} value={form.values[id] as string} onChange={(event) => form.set({ [id]: event.currentTarget.value } as Partial<T>)}>
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
    <Icon name="down" size={18} />
  </span>
);

// Why sending didn't work. The server's own words count more than ours.
type FailedProps = { trouble?: Trouble | null; minutes?: number; netText?: string; downText?: string };
export function Failed({ trouble, minutes, netText = texts.trouble.netText, downText = texts.trouble.downText }: FailedProps) {
  const call = <Call>{texts.trouble.call}</Call>;
  if (minutes) return <Note title={texts.trouble.wait} acts={call}>{texts.trouble.waitText(minutes)}</Note>;
  if (!trouble) return null;
  if (trouble.kind === "said") return <Note title={trouble.message} />;
  if (trouble.kind === "net") return <Note title={texts.trouble.net} icon="offline">{netText}</Note>;
  return <Note title={texts.trouble.down} acts={call}>{downText}</Note>;
}
