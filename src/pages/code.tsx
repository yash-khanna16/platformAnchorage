// After the details: the guest types in the code that has just gone to their email. With the sixth
// digit the room is booked.
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Trouble } from "../api.ts";
import { Call, Note } from "../parts/bits.tsx";
import { Failed, Field } from "../parts/form.tsx";
import { Icon } from "../parts/icon.tsx";
import { texts } from "../texts.ts";

const { code: say, wrong } = texts;
const PATIENCE = 30_000; // most emails are there by then

export type Sent = { email: string; at: number; times: number };
export type CodeProblem = { reason: "wrong" | "old" } | { reason: "wait"; minutes?: number } | { reason: "trouble"; trouble: Trouble };

type Props = {
  sent: Sent;
  problem: CodeProblem | null;
  busy: boolean;
  sending: boolean; // it is going out once more
  details: string; // the page the guest came from
  button: ComponentChildren;
  onCode: (code: string) => void;
  onAgain: () => void;
  onChange: () => void;
};

export function Code({ sent, problem, busy, sending, details, button, onCode, onAgain, onChange }: Props) {
  const [digits, setDigits] = useState("");
  const [short, setShort] = useState(false);
  const [late, setLate] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const old = problem?.reason === "old";
  const mistyped = problem?.reason === "wrong"; // then the email is there
  const trouble = problem?.reason === "trouble" ? problem.trouble : null;

  useEffect(() => {
    if (mistyped || old) setDigits("");
    field.current?.focus();
  }, [problem, sent.at]);
  useEffect(() => {
    setLate(false);
    const timer = setTimeout(() => setLate(true), sent.at + PATIENCE - Date.now());
    return () => clearTimeout(timer);
  }, [sent.at]);

  // Pasted together with the words around it, or with a space in the middle: only the digits count.
  const type = (input: HTMLInputElement) => {
    const typed = input.value.replace(/\D/g, "").slice(0, 6);
    input.value = typed;
    setShort(false);
    setDigits(typed);
    if (typed.length === 6 && typed !== digits) onCode(typed);
  };
  const send = (event: Event) => {
    event.preventDefault();
    if (digits.length === 6) return onCode(digits);
    if (trouble && !digits) return onAgain(); // "Try again" is about what failed
    setShort(true);
    field.current?.focus();
  };

  return (
    <form class="form" id="book" action="/book" noValidate onSubmit={send}>
      <div>
        <h1 tabIndex={-1}>{say.title}</h1>
        <p class="sent">
          {say.sent[0]}
          <b>{sent.email}</b>
          {say.sent[1]}{" "}
          <a href={details} data-back aria-label={say.changeEmail} onClick={onChange}>
            {say.change}
          </a>
        </p>
      </div>
      {old ? (
        <Note
          title={say.old}
          calm
          acts={
            <button class={sending ? "btn busy" : "btn"} type="button" onClick={onAgain} aria-disabled={sending}>
              {sending && <span class="spin" aria-hidden="true" />}
              {sending ? say.sending : say.fresh}
            </button>
          }
        />
      ) : (
        <Field id="digits" label={say.code} wrong={short ? wrong.digits : mistyped ? say.wrong : ""}>
          <input
            class="input num"
            id="digits"
            name="digits"
            type="text"
            inputMode="numeric"
            autocomplete="one-time-code"
            value={digits}
            readOnly={busy}
            onInput={(event) => type(event.currentTarget)}
            aria-invalid={short || mistyped ? true : undefined}
            aria-describedby={short || mistyped ? "digits-wrong" : undefined}
            ref={field}
          />
        </Field>
      )}
      {trouble && <Failed trouble={trouble} netText={texts.book.netText} downText={texts.book.downText} />}
      {problem?.reason === "wait" && <Failed minutes={problem.minutes ?? 60} />}
      {!old && !trouble && problem?.reason !== "wait" && (
        <div class="help">
          {!mistyped && <p class="soft">{say.slow}</p>}
          {late || mistyped || sending ? (
            <p class="ways">
              <button class="link" type="button" onClick={onAgain} aria-disabled={sending}>
                {sending ? say.sending : say.again}
              </button>
              <Call>{texts.trouble.call}</Call>
            </p>
          ) : (
            sent.times > 1 && (
              <p class="once" role="status">
                <Icon name="check" size={20} />
                {say.sentAgain}
              </p>
            )
          )}
        </div>
      )}
      {!old && <div class="only-wide">{button}</div>}
    </form>
  );
}
