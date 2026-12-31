"use client";
import { ArrowBack } from "@mui/icons-material";
import { Button, IconButton, Input, Option, Radio, RadioGroup, Select, Switch } from "@mui/joy";
import React, { useEffect, useRef, useState } from "react";
import { BUTTON, NO_INTERNET } from "@/app/components/messages/Window";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import SnowText from "@/app/snow/SnowText";
import Box, { FIELD, Wrong } from "./Box";
import Conditions from "./Conditions";
import Preview from "./Preview";
import { count, deleteText, Draft, isSame, Message, MessagesPage, momentOf, saveText, Text, textOf, Tried, tryText, Unit } from "./texts";
import Words from "./Words";

const UNITS: Unit[] = ["minutes", "hours", "days"];
const PAUSE = 400; // after the last letter

type Props = {
  page: MessagesPage;
  message: Message | null; // null: a new one
  draft: Draft; // how it is now
  onChange: (draft: Draft) => void;
  onBack: () => void; // what is changed stays, and the list says so
  onCancel: () => void;
  onSaved: (draft: Draft) => void;
  onDeleted: (message: Message) => void;
};

// One message: when it goes out, for whom, its words and its button, beside the way a guest reads it.
export default function Editor({ page, message, draft, onChange, onBack, onCancel, onSaved, onDeleted }: Props) {
  const { tried, setTried, failed, cases, setCases } = usePreview(draft);
  const [pressed, setPressed] = useState(false); // Save, while something was not right
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [problem, setProblem] = useState("");
  const root = useRef<HTMLDivElement>(null);

  const { kind, on, ...text } = draft;
  const moment = momentOf(text, page);
  const saved: Text = message ?? page.new_one;
  const isChanged = !isSame(text, saved) || (message !== null && on !== message.on);
  const original = message?.original;
  const put = (change: Partial<Draft>) => onChange({ ...draft, ...change });

  // What is wrong with the words shows at once, everything else once somebody wants to save it.
  const wrong = (box: keyof Tried["problems"]) => (pressed || (box === "text" && text.text !== saved.text) ? tried?.problems[box] : undefined);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    if (pressed) root.current?.querySelector("[role=alert]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [pressed]);

  const save = async () => {
    if (sayViewOnly()) return;
    setBusy("save");
    setProblem("");
    setPressed(false);
    const answer = await saveText(draft);
    if (answer.ok && answer.data.ok) return onSaved(draft);
    setBusy(null);
    if (!answer.ok) return setProblem(answer.message ?? NO_INTERNET);
    if ("problems" in answer.data) setTried({ text: "", button: null, cases: [], ...tried, problems: answer.data.problems });
    setPressed(true);
  };
  const remove = async () => {
    if (!message || sayViewOnly()) return;
    setBusy("delete");
    setProblem("");
    const answer = await deleteText(kind);
    if (answer.ok) return onDeleted(message);
    setBusy(null);
    setProblem(answer.message ?? NO_INTERNET);
  };

  const { button } = text;
  const plain = (words: string, onClick: () => void, color: "neutral" | "danger" = "neutral") => (
    <Button variant="plain" color={color} className={BUTTON} disabled={busy !== null} onClick={onClick}>
      {words}
    </Button>
  );
  return (
    <div ref={root}>
      <div className="-ml-2.5 flex items-center gap-1.5">
        <IconButton variant="plain" color="neutral" aria-label="Back to the list" className="!h-11 !w-11" onClick={onBack}>
          <ArrowBack />
        </IconButton>
        <h1 className="min-w-0 flex-1 text-3xl font-semibold text-slate-800 max-md:text-2xl">
          <SnowText>{message?.name ?? "New message"}</SnowText>
        </h1>
        <Switch
          size="lg"
          checked={on}
          onChange={() => put({ on: !on })}
          className="min-h-[44px]"
          slotProps={{ input: { "aria-label": "On or off" } }}
          startDecorator={<span className="text-[15px]">{on ? "On" : "Off"}</span>}
        />
      </div>
      <div className="mt-[18px] flex items-start gap-8 max-xl:flex-col max-xl:items-stretch max-xl:gap-4 max-md:mt-2.5">
        <div className="min-w-0 flex-1 space-y-4">
          {(!message || message.own) && (
            <Box title="Name, only you see it" wrong={wrong("name")}>
              <Input
                value={text.name}
                className={FIELD}
                placeholder="For example: Check-out reminder"
                slotProps={{ input: { "aria-label": "Name of the message", maxLength: 60 } }}
                onChange={(event) => put({ name: event.target.value })}
              />
            </Box>
          )}
          <When page={page} message={message} text={text} wrong={wrong("when")} onChange={put} />
          <Conditions page={page} message={text} wrong={wrong("who")} onChange={(who) => put({ who })} />
          {moment.email && (
            <Box title="Subject" wrong={wrong("subject")}>
              <Input value={text.subject} className={FIELD} slotProps={{ input: { "aria-label": "Subject", maxLength: 150 } }} onChange={(event) => put({ subject: event.target.value })} />
            </Box>
          )}
          <Words page={page} text={text.text} wrong={wrong("text")} onChange={(words) => put({ text: words })} />
          {!moment.email && !moment.answer && (
            <Box title="Button under the text" wrong={wrong("button")}>
              <div className="flex flex-wrap gap-x-3.5 gap-y-2.5">
                <Labelled words="It opens" className="min-w-[200px]">
                  <Select
                    value={button?.opens ?? ""}
                    className={FIELD}
                    slotProps={{ button: { "aria-label": "What it opens" } }}
                    onChange={(_, opens) => put({ button: opens ? { opens, words: page.opens.find((one) => one.opens === opens)!.button, link: button?.link ?? "" } : null })}
                  >
                    <Option value="">No button</Option>
                    {page.opens.map(({ opens, words }) => (
                      <Option key={opens} value={opens}>
                        {words}
                      </Option>
                    ))}
                  </Select>
                </Labelled>
                {button && (
                  <Labelled words="Words on it" className="min-w-[150px]">
                    <Input
                      value={button.words}
                      className={FIELD}
                      slotProps={{ input: { "aria-label": "Words on it", maxLength: 25 } }}
                      onChange={(event) => put({ button: { ...button, words: event.target.value } })}
                    />
                  </Labelled>
                )}
                {button?.opens === "page" && (
                  <Labelled words="Address of the page" className="min-w-full">
                    <Input
                      value={button.link}
                      className={FIELD}
                      placeholder="https://"
                      slotProps={{ input: { "aria-label": "Address of the page", type: "url", autoCapitalize: "none", autoCorrect: "off" } }}
                      onChange={(event) => put({ button: { ...button, link: event.target.value } })}
                    />
                  </Labelled>
                )}
              </div>
            </Box>
          )}
        </div>
        <div className="xl:sticky xl:top-6 xl:w-[368px] xl:shrink-0">
          <Preview tried={tried} failed={failed} isEmail={Boolean(moment.email)} onCase={(one, isOn) => setCases(isOn ? [...cases, one] : cases.filter((some) => some !== one))} />
        </div>
      </div>
      <div className="xl:mr-[400px]">
        <Wrong>{problem}</Wrong>
        <div className="mt-[18px] flex flex-wrap items-center gap-2 max-md:mt-4">
          <Button className={`${BUTTON} !px-[26px]`} disabled={!isChanged || busy === "delete"} loading={busy === "save"} onClick={save}>
            Save
          </Button>
          {plain("Cancel", onCancel)}
          <span className="flex-1" />
          {original && !isSame(text, original) && plain("Back to the original", () => put(textOf(original)))}
          {message?.own && plain("Delete", remove, "danger")}
        </div>
      </div>
    </div>
  );
}

const Labelled = ({ words, className, children }: { words: string; className: string; children: React.ReactNode }) => (
  <div className={`flex-1 ${className}`}>
    <div className="mb-1.5 text-sm font-medium">{words}</div>
    {children}
  </div>
);

type WhenProps = Pick<Props, "page" | "message"> & { text: Text; wrong?: string; onChange: (change: Partial<Text>) => void };

function When({ page, message, text, wrong, onChange }: WhenProps) {
  const { at, n, unit, clock, by_itself } = text;
  const moment = momentOf(text, page);
  const { connected, settings } = page;
  const note = by_itself && !moment.email && connected && !settings.by_itself ? "Only while “Messages go out by themselves” is on." : "";
  return (
    <Box title="Goes out" wrong={wrong}>
      {message?.stays ? (
        <p className="text-[15px] leading-[22px]">{moment.words}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          {moment.timed && (
            <>
              <Input
                value={n || ""}
                className={`${FIELD} w-[62px]`}
                slotProps={{ input: { "aria-label": "How long", inputMode: "numeric", maxLength: 3 } }}
                onChange={(event) => onChange({ n: Number(event.target.value.replace(/\D/g, "")) })}
              />
              <Select value={unit} className={`${FIELD} w-[116px]`} slotProps={{ button: { "aria-label": "Minutes, hours or days" } }} onChange={(_, unit) => unit && onChange({ unit })}>
                {UNITS.map((unit) => (
                  <Option key={unit} value={unit}>
                    {count(n, unit)}
                  </Option>
                ))}
              </Select>
            </>
          )}
          <Select value={at} className={`${FIELD} min-w-[200px] flex-1`} slotProps={{ button: { "aria-label": "Before or after what" } }} onChange={(_, at) => at && onChange({ at })}>
            {page.moments
              .filter((one) => one.at === at || !one.alone)
              .map(({ at, words }) => (
                <Option key={at} value={at}>
                  {words}
                </Option>
              ))}
          </Select>
          {moment.timed && unit === "days" && (
            <span className="flex items-center gap-2.5 text-[15px]">
              at
              <Input type="time" value={clock} className={`${FIELD} w-[132px]`} slotProps={{ input: { "aria-label": "Time" } }} onChange={(event) => onChange({ clock: event.target.value })} />
            </span>
          )}
        </div>
      )}
      {(moment.by_hand || (!connected && !moment.email && !moment.answer)) && <p className="mt-2 text-sm text-gray-600">When you tap Send.</p>}
      {!moment.by_hand && !moment.answer && (connected || moment.email) && (
        <RadioGroup
          orientation="horizontal"
          aria-label="By itself or not"
          value={String(by_itself)}
          className="!-mb-2 !mt-2 flex-wrap !gap-x-[26px]"
          onChange={(event) => onChange({ by_itself: event.target.value === "true" })}
        >
          <Radio value="true" label="By itself" className="min-h-[44px] !items-center !text-[15px]" />
          <Radio value="false" label="When you tap Send" className="!m-0 min-h-[44px] !items-center !text-[15px]" />
        </RadioGroup>
      )}
      {note && <p className="mt-2 text-sm text-gray-600">{note}</p>}
    </Box>
  );
}

// Asks how it reads, a moment after the last change. What was asked first may answer last.
function usePreview(draft: Draft) {
  const [tried, setTried] = useState<Tried | null>(null);
  const [failed, setFailed] = useState(false);
  const [cases, setCases] = useState<string[]>([]);
  const isFirst = useRef(true);
  const asked = JSON.stringify([draft.kind, textOf(draft), cases]);
  useEffect(() => {
    let isLate = false;
    const wait = setTimeout(
      async () => {
        const [kind, text, cases] = JSON.parse(asked);
        const answer = await tryText(kind, text, cases);
        if (isLate) return;
        setFailed(!answer.ok);
        if (answer.ok) setTried(answer.data);
      },
      isFirst.current ? 0 : PAUSE
    );
    isFirst.current = false;
    return () => {
      isLate = true;
      clearTimeout(wait);
    };
  }, [asked]);
  return { tried, setTried, failed, cases, setCases };
}
