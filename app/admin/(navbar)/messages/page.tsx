"use client";
import { Add, Close, Warning } from "@mui/icons-material";
import { Button, IconButton, Snackbar, Switch } from "@mui/joy";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useRef, useState } from "react";
import TroubleNote from "@/app/components/messages/TroubleNote";
import { NO_INTERNET } from "@/app/components/messages/Window";
import { useAnswer, Waiting } from "@/app/components/useAnswer";
import type { Answer } from "@/app/lib/answers";
import { changeSetting } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import SnowText from "@/app/snow/SnowText";
import Editor from "./Editor";
import List from "./List";
import Rules from "./Rules";
import { Draft, fetchTexts, isSame, Message, momentOf, saveText, Settings, switchText, textOf } from "./texts";

const PAGE = "/admin/messages";
const FRAME = "mx-[34px] mb-28 mt-10 max-md:mx-3.5 max-md:mt-[22px]";
const Heading = () => (
  <h1 className="text-3xl font-semibold text-slate-800">
    <SnowText>Messages</SnowText>
  </h1>
);

type Drafts = Record<string, Draft>;
type Said = { words: string; undo?: () => void; isProblem?: true };

// What somebody wrote and left without Save. It is still there when they come back from another page.
let kept: Drafts = {};
function useDrafts() {
  const [drafts, setDrafts] = useState(kept);
  useEffect(() => {
    kept = drafts;
  }, [drafts]);
  return {
    drafts,
    keep: (draft: Draft) => setDrafts((all) => ({ ...all, [draft.kind]: draft })),
    drop: (kind: string) => setDrafts(({ [kind]: _, ...others }) => others),
  };
}

// The one that is open stands in the address, so that the way back leads to the list.
function useOpenOne() {
  const kind = useSearchParams().get("message");
  const cameFromList = useRef(false);
  return {
    kind,
    open: (kind: string) => {
      cameFromList.current = true;
      window.history.pushState(null, "", `?message=${kind}`);
    },
    close: () => {
      if (cameFromList.current) window.history.back();
      else window.history.replaceState(null, "", PAGE);
      cameFromList.current = false;
    },
  };
}

// Every message to guests: when it goes out, to whom and what it says. Staff change all of it here.
function Messages() {
  const { data: page, setData, failed, load } = useAnswer(fetchTexts);
  const { kind, open, close } = useOpenOne();
  const { drafts, keep, drop } = useDrafts();
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<Said | null>(null);

  const messages = page?.messages ?? [];
  const messageOf = (kind: string | null) => messages.find((message) => message.kind === kind) ?? null;
  const unsaved = Object.values(drafts).filter((draft) => {
    const message = messageOf(draft.kind);
    return page && !(message ? isSame(draft, message) && draft.on === message.on : isSame(draft, page.new_one));
  });
  const hasUnsaved = unsaved.length > 0;
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  // It shows here at once, and as the server has it a moment later.
  const show = (message: Message) => {
    if (!page) return;
    const isThere = messageOf(message.kind) !== null;
    setData({ ...page, messages: isThere ? messages.map((one) => (one.kind === message.kind ? message : one)) : [...messages, message] });
    load();
  };
  const showSettings = (change: Partial<Settings>) => {
    if (page) setData({ ...page, settings: { ...page.settings, ...change } });
    load();
    setSaid({ words: "Saved" });
  };

  // A switch says what is true, so it moves once that is saved.
  const flip = async (name: string, change: () => Promise<Answer<object>>, onDone: () => void) => {
    if (sayViewOnly()) return;
    setBusy(name);
    const answer = await change();
    if (answer.ok) onDone();
    else setSaid({ words: answer.message ?? NO_INTERNET, isProblem: true });
    setBusy(null);
  };

  if (page && kind) {
    const message = messageOf(kind);
    const draft = drafts[kind] ?? (message && { ...textOf(message), kind, on: message.on });
    if (draft) {
      const leave = () => {
        drop(kind);
        close();
      };
      const onSaved = () => {
        const { email, answer } = momentOf(draft, page);
        const isChecked = page.connected && !email && !answer && !(message && message.text === draft.text && JSON.stringify(textOf(message).button) === JSON.stringify(draft.button));
        setSaid({ words: isChecked ? "Saved. WhatsApp checks the new text first." : "Saved" });
        show({ own: true, stays: false, original: null, approval: null, ...message, ...draft });
        leave();
      };
      const onDeleted = (gone: Message) => {
        const back = async () => {
          setSaid(null);
          const answer = await saveText({ ...textOf(gone), kind, on: gone.on });
          setSaid(answer.ok ? { words: `“${gone.name}” is back` } : { words: answer.message ?? NO_INTERNET, isProblem: true });
          load();
        };
        setData({ ...page, messages: messages.filter((one) => one !== gone) });
        setSaid({ words: `“${gone.name}” is deleted`, undo: back });
        leave();
      };
      return (
        <div className={FRAME}>
          <Editor key={kind} page={page} message={message} draft={draft} onChange={keep} onBack={close} onCancel={leave} onSaved={onSaved} onDeleted={onDeleted} />
        </div>
      );
    }
  }

  const add = () => {
    const kind = `own_${crypto.randomUUID().slice(-12)}`; // its name for good, so that saving twice makes one message
    if (page) keep({ ...page.new_one, kind, on: true });
    open(kind);
  };
  const isOn = Boolean(page?.settings.by_itself);
  return (
    <div className={FRAME}>
      <div className="flex items-center justify-between gap-3">
        <Heading />
        <Button className="max-md:!min-h-[44px]" startDecorator={<Add />} disabled={!page} onClick={add}>
          New<span className="max-md:hidden">&nbsp;message</span>
        </Button>
      </div>
      {page ? (
        <>
          {page.connected && (
            <Switch
              component="label"
              size="lg"
              checked={isOn}
              disabled={busy === "by_itself"}
              className="!mt-3 min-h-[44px] !justify-start"
              slotProps={{ input: { "aria-label": "Messages go out by themselves" } }}
              endDecorator={<span className="text-[15px] leading-[22px]">{isOn ? "Messages go out by themselves" : "Everything waits for your tap on Send"}</span>}
              onChange={() => flip("by_itself", () => changeSetting("by_itself", !isOn), () => setData({ ...page, settings: { ...page.settings, by_itself: !isOn } }))}
            />
          )}
          <TroubleNote trouble={page.trouble} />
          <div className={page.connected ? "mt-3.5" : "mt-5"}>
            <List
              page={page}
              unsaved={unsaved}
              busy={busy}
              onOpen={open}
              onSwitch={(message) => flip(message.kind, () => switchText(message.kind, !message.on), () => show({ ...message, on: !message.on }))}
            />
          </div>
          <Rules page={page} onSaved={showSettings} />
        </>
      ) : (
        <Waiting failed={failed} text="The messages can't load. Check the internet and try again." again={load} />
      )}
      <Snackbar
        open={said !== null}
        color={said?.isProblem ? "danger" : "success"}
        autoHideDuration={said?.isProblem || said?.undo ? 8000 : 4000}
        startDecorator={said?.isProblem && <Warning />}
        endDecorator={
          said?.undo ? (
            <Button size="sm" variant="plain" color="success" onClick={said.undo}>
              Undo
            </Button>
          ) : (
            said?.isProblem && (
              <IconButton size="sm" color="danger" variant="plain" aria-label="Close" onClick={() => setSaid(null)}>
                <Close />
              </IconButton>
            )
          )
        }
        onClose={(_, reason) => reason !== "clickaway" && setSaid(null)}
      >
        {said?.words}
      </Snackbar>
    </div>
  );
}

// Only the browser knows the address with its message. Until then there is the title.
export default function Page() {
  return (
    <Suspense fallback={<div className={FRAME}><Heading /></div>}>
      <Messages />
    </Suspense>
  );
}
