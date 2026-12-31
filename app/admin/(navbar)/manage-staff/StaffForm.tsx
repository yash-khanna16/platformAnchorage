"use client";
import { Alert, Button, Checkbox, DialogTitle, Divider, FormControl, FormHelperText, FormLabel, Input, Modal, ModalClose, ModalDialog, Radio, RadioGroup } from "@mui/joy";
import React, { useEffect, useRef, useState } from "react";
import { addCaretaker, addStaff, changeStaff, renameCaretaker } from "@/app/actions/staff";
import { openWith, PAGES, TICKS } from "@/app/lib/staff/access";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import Access from "./Access";
import answerOf from "./answerOf";
import type { ReadyLink } from "./LinkDialog";
import type { MealLink } from "./MealLinkDialog";
import { Anyone, isCaretaker, isWaiting } from "./person";

type Props = {
  person?: Anyone; // without one, somebody new
  asMain?: boolean; // the main owner also gives and takes full access
  onClose: () => void;
  onInvited?: (ready: ReadyLink) => void;
  onMealLink?: (ready: MealLink) => void;
  onSaved?: (name: string) => void;
  onOutdated?: () => void; // the list shows something that is no longer so
  onRenew?: () => Promise<string | void> | void; // comes back with words when it did not work
};
type Problems = { name?: string; ticks?: string; email?: string; all?: string };
type Kind = "meals" | "full" | "view" | "pages"; // meals: a caretaker, with a link in place of a login

const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const NOT_SAVED = "Not saved. Check the internet and try again.";

export default function StaffForm({ person, asMain = false, onClose, onInvited, onMealLink, onSaved, onOutdated, onRenew }: Props) {
  const [caretaker, login] = !person ? [] : isCaretaker(person) ? [person] : [undefined, person];
  const had = login?.access ?? [];
  const [kind, setKind] = useState<Kind>(caretaker ? "meals" : had.includes("full") ? "full" : had.includes("view") ? "view" : "pages");
  const [name, setName] = useState(person?.name ?? "");
  const [email, setEmail] = useState("");
  const [ticks, setTicks] = useState<string[]>(had.includes("full") ? openWith(had).filter((one) => one !== "staff") : had.filter((one) => one !== "view")); // an owner who loses full access starts with all of them
  const [answered, setAnswered] = useState<Problems>({}); // what the server said about the last try
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState<"" | "save" | "renew">("");
  const box = useRef<HTMLFormElement>(null);

  // Only after the first try, and gone as soon as it is right.
  const typed: Problems = {
    name: name.trim() ? undefined : "Enter a name.",
    ticks: kind !== "pages" || TICKS.some(({ key }) => ticks.includes(key)) ? undefined : "Tick at least one page.",
    email: kind === "meals" || person || isEmail(email) ? undefined : email.trim() ? "This is not a full email address." : "Enter an email address.",
  };
  const wrong: Problems = tries > 0 ? { ...answered, ...Object.fromEntries(Object.entries(typed).filter(([, text]) => text)) } : {};
  useEffect(() => {
    if (tries > 0) box.current?.querySelector("[role=alert]")?.scrollIntoView({ block: "center" });
  }, [tries]);

  const save = async () => {
    const access = kind === "pages" ? ticks : [kind];
    if (person) {
      const answer = await answerOf(
        isCaretaker(person)
          ? renameCaretaker(person.id, name)
          : changeStaff(person.email, { name, access: person.you ? person.access : access }, { name: person.name, access: person.access })
      );
      if (answer.ok) return onSaved?.(name.trim());
      if (answer.reason !== "changed" && answer.reason !== "gone") return { all: answer.message ?? NOT_SAVED };
      onOutdated?.();
      return { all: answer.reason === "gone" ? "This person was removed meanwhile." : "Somebody else changed this meanwhile. Close it and open it again." };
    }
    if (kind === "meals") {
      const answer = await answerOf(addCaretaker(name));
      return answer.ok ? onMealLink?.({ name: name.trim(), link: answer.link }) : { all: answer.message ?? NOT_SAVED };
    }
    const answer = await answerOf(addStaff({ name, email, access }));
    if (answer.ok) return onInvited?.({ ...answer, person: { name: name.trim(), email: email.trim().toLowerCase() }, isNew: true });
    if (answer.reason === "taken") return { email: "This email already has a login." };
    return { all: answer.message ?? NOT_SAVED };
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAnswered({});
    if (!Object.values(typed).some(Boolean)) {
      if (sayViewOnly()) return;
      setBusy("save");
      const problems = await save();
      if (!problems) return; // saved, and this is closed
      setAnswered(problems);
      setBusy("");
    }
    setTries((before) => before + 1);
  };
  const renew = async () => {
    if (person && isWaiting(person) && sayViewOnly()) return; // for the others a question comes first
    setBusy("renew");
    const trouble = await onRenew?.();
    if (!trouble) return;
    setAnswered({ all: trouble });
    setTries((before) => before + 1);
    setBusy("");
  };
  const tick = (key: string) => setTicks((before) => (before.includes(key) ? before.filter((one) => one !== key) : [...before, key]));
  // Only somebody new can become a caretaker, and only the main owner gives full access, to somebody who has a login.
  const kinds = (
    [
      ["meals", "Today's meal list", "For caretakers. Opens with a link on their phone, no password."],
      ["full", "Full access", "Everything, and Manage Staff."],
      ["view", "View only", "Sees every page and option, can't change anything."],
      ["pages", "Selected pages", "Only what you tick."],
    ] as const
  ).filter(([value]) => (value === "meals" ? !person : value === "full" ? login && asMain : true));

  return (
    <Modal open onClose={() => !busy && onClose()}>
      <ModalDialog
        variant="outlined"
        component="form"
        noValidate
        onSubmit={submit}
        ref={box}
        sx={{ width: 560, maxWidth: "calc(100vw - 20px)", maxHeight: "calc(100dvh - 16px)", overflow: "auto", gap: "20px" }}
      >
        <ModalClose />
        <DialogTitle level="h3">{person ? "Edit Staff" : "Add Staff"}</DialogTitle>
        <FormControl error={!!wrong.name}>
          <FormLabel>Name</FormLabel>
          <Input value={name} autoComplete="off" slotProps={{ input: { maxLength: 60 } }} onChange={(event) => setName(event.target.value)} />
          {wrong.name && <FormHelperText role="alert">{wrong.name}</FormHelperText>}
        </FormControl>
        {login && (
          <div>
            <Label>Email</Label>
            <p className="break-words">{login.email}</p>
          </div>
        )}
        {login?.you && (
          <div className="space-y-2">
            <Label>Access</Label>
            <Access person={login} />
            <Small>You can&apos;t change your own access.</Small>
          </div>
        )}
        {!caretaker && !login?.you && (
          <div>
            <Label>Access</Label>
            <RadioGroup aria-label="Access" className="mt-2.5" value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
              {kinds.map(([value, title, text]) => (
                <Radio key={value} value={value} {...about(title, text)} />
              ))}
            </RadioGroup>
            {kind === "pages" && (
              <div role="group" aria-label="Pages" className="mt-4 ml-[30px]">
                {wrong.ticks && (
                  <p role="alert" className="mb-3 text-sm text-red-600">
                    {wrong.ticks}
                  </p>
                )}
                <div className="grid grid-cols-2 max-md:grid-cols-1 gap-x-5 gap-y-4">
                  {TICKS.map(({ key, name }) => (
                    <Checkbox
                      key={key}
                      checked={ticks.includes(key)}
                      onChange={() => tick(key)}
                      {...about(name, PAGES.filter(({ needs }) => needs === key).map((page) => page.name).join(", "))}
                    />
                  ))}
                </div>
                <Divider sx={{ my: "16px" }} />
                <Checkbox
                  checked={ticks.includes("delete")}
                  onChange={() => tick("delete")}
                  {...about("Delete bookings and trips", "Asks for their own password each time.")}
                />
              </div>
            )}
          </div>
        )}
        {!person && kind !== "meals" && (
          <FormControl error={!!wrong.email}>
            <FormLabel>Email</FormLabel>
            <Input
              type="email"
              placeholder="name@example.com"
              autoComplete="off"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setAnswered({});
              }}
            />
            <FormHelperText role={wrong.email ? "alert" : undefined}>{wrong.email ?? "They get a link here to choose their own password."}</FormHelperText>
          </FormControl>
        )}
        {person && !login?.you && (
          <>
            <Divider inset="context" />
            <div>
              <Label>{caretaker ? "Link" : "Password"}</Label>
              <div className="flex items-center justify-between gap-3">
                <Small>
                  {isWaiting(person)
                    ? `The link has not been ${caretaker ? "opened" : "used"} yet.`
                    : caretaker
                    ? "New phone, or does someone else have the link?"
                    : "Forgotten, or does someone else know it?"}
                </Small>
                <Button variant="outlined" color="neutral" className="shrink-0 max-md:min-h-[44px]" disabled={busy === "save"} loading={busy === "renew"} onClick={renew}>
                  {caretaker ? "New link" : isWaiting(person) ? "Send again" : "Send new link"}
                </Button>
              </div>
            </div>
            <Divider inset="context" />
          </>
        )}
        {wrong.all && (
          <Alert color="danger" role="alert">
            {wrong.all}
          </Alert>
        )}
        <Button type="submit" className="max-md:min-h-[44px] md:self-end" disabled={busy === "renew"} loading={busy === "save"}>
          {person ? "Save" : kind === "meals" ? "Make link" : "Send invitation"}
        </Button>
      </ModalDialog>
    </Modal>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => <p className="mb-1.5 text-sm font-medium">{children}</p>;
const Small = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-gray-600">{children}</p>;

// A line under the name of a tick.
const about = (name: string, text: string) => ({
  label: (
    <>
      {name}
      <span className="block mt-1 text-sm text-gray-600">{text}</span>
    </>
  ),
  sx: { alignItems: "flex-start" },
});
