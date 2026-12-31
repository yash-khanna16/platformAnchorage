"use client";
import { EditNote, ErrorOutline, Schedule } from "@mui/icons-material";
import { Chip, Switch } from "@mui/joy";
import React from "react";
import { useOpening } from "@/app/components/Opening";
import { Draft, firstLine, forWhom, goesOut, Message, MessagesPage, momentOf, whoSends } from "./texts";

const GROUPS = [
  ["before", "Before the arrival"],
  ["here", "Once the guest is here"],
  ["writes", "When a guest writes"], // answers, and only the connected number can answer
] as const;

// In one line from 1340 px on, below each other on everything smaller.
const ROW = "grid grid-cols-[minmax(0,1fr)_48px] items-center gap-x-3.5 px-4 max-md:px-3.5 min-[1340px]:grid-cols-[minmax(0,1fr)_236px_188px_112px_48px]";
const WIDE = "max-[1339px]:hidden";

type Props = {
  page: MessagesPage;
  unsaved: Draft[]; // changed and left without Save
  busy: string | null; // the one that is being switched
  onOpen: (kind: string) => void;
  onSwitch: (message: Message) => void;
};

export default function List({ page, unsaved, busy, onOpen, onSwitch }: Props) {
  const { open: openPage } = useOpening();
  const isNew = ({ kind }: Draft) => !page.messages.some((message) => message.kind === kind);
  return (
    <div className="overflow-hidden rounded-lg border bg-white max-md:rounded-xl">
      <div aria-hidden="true" className={`${ROW} ${WIDE} border-b-2 border-gray-200 bg-slate-50 py-3 text-sm font-semibold text-slate-600`}>
        <span>Message</span>
        <span>Goes out</span>
        <span>For whom</span>
      </div>
      {GROUPS.filter(([group]) => group !== "writes" || page.connected).map(([group, words]) => {
        const isHere = (message: Draft) => momentOf(message, page).group === group;
        return (
          <section key={group} aria-label={words} className="group">
            <h2 className="border-b border-gray-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600 max-md:px-3.5">{words}</h2>
            <ul className="divide-y divide-gray-200 border-b border-gray-200 group-last:border-b-0">
              {page.messages.filter(isHere).map((message) => {
                const { kind, name, on, own } = message;
                const look = on ? "" : "opacity-55";
                const isUnsaved = unsaved.some((draft) => draft.kind === kind);
                return (
                  <li key={kind} className={`${ROW} relative py-3 text-sm min-[1340px]:py-2.5`}>
                    <div className={`min-w-0 ${look}`}>
                      <Name name={name} onOpen={() => onOpen(kind)} />
                      {(own || momentOf(message, page).email) && (
                        <Chip size="sm" variant="outlined" color={own ? "primary" : "neutral"} className="ml-2 align-[1px]">
                          {own ? "Your own" : "Email"}
                        </Chip>
                      )}
                      <State message={message} isUnsaved={isUnsaved}>
                        <span className={`block truncate text-[13px] leading-[18px] text-gray-600 ${WIDE}`}>{firstLine(message, page)}</span>
                      </State>
                    </div>
                    <span className={`${look} max-[1339px]:text-gray-600`}>{goesOut(message, page)}</span>
                    <span className={`${look} max-[1339px]:text-gray-600`}>{forWhom(message, page)}</span>
                    <span className={`${look} ${WIDE}`}>{whoSends(message, page)}</span>
                    <span className="relative col-start-2 row-span-3 row-start-1 flex min-h-[44px] items-center justify-end min-[1340px]:col-start-5 min-[1340px]:row-span-1">
                      <Switch size="lg" checked={on} disabled={busy === kind} slotProps={{ input: { "aria-label": name } }} onChange={() => onSwitch(message)} />
                    </span>
                  </li>
                );
              })}
              {group === "before" && (
                <li className={`${ROW} relative py-3 text-sm min-[1340px]:py-2.5`}>
                  <div className="min-w-0">
                    <Name name="Welcome email" onOpen={() => openPage("/admin/emails", "Messages")} />
                    <Chip size="sm" variant="outlined" color="neutral" className="ml-2 align-[1px]">
                      Email
                    </Chip>
                  </div>
                  <span className="max-[1339px]:text-gray-600">2 hours before the arrival</span>
                  <span className="max-[1339px]:text-gray-600">Everybody</span>
                  <span className={WIDE}>By itself</span>
                </li>
              )}
              {unsaved.filter(isNew).filter(isHere).map(({ kind, name }) => (
                <li key={kind} className={`${ROW} relative py-3 text-sm min-[1340px]:py-2.5`}>
                  <div className="min-w-0">
                    <Name name={name || "New message"} onOpen={() => onOpen(kind)} />
                    <State isUnsaved />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// The whole row opens it, only the switch lies above that.
const Name = ({ name, onOpen }: { name: string; onOpen: () => void }) => (
  <button type="button" onClick={onOpen} className="text-left text-[15px] font-semibold leading-[22px] after:absolute after:inset-0 hover:underline max-md:text-base">
    {name}
  </button>
);

// What is not finished about a message, instead of how it begins.
function State({ message, isUnsaved, children = null }: { message?: Message; isUnsaved: boolean; children?: React.ReactNode }) {
  const approval = message?.approval;
  if (isUnsaved) return <Line icon={<EditNote sx={{ fontSize: 18 }} />}>Not saved yet</Line>;
  if (!approval) return children;
  if (approval.state === "refused") {
    return (
      <Line isWrong icon={<ErrorOutline sx={{ fontSize: 16 }} />}>
        {approval.old ? "WhatsApp refused the new text, the old one goes out" : "WhatsApp refused this text, please change it"}
      </Line>
    );
  }
  return <Line icon={<Schedule sx={{ fontSize: 16 }} />}>{approval.old ? "The new text waits for WhatsApp, the old one goes out" : "WhatsApp checks the text first, that can take a day"}</Line>;
}
const Line = ({ icon, isWrong, children }: { icon: React.ReactNode; isWrong?: boolean; children: React.ReactNode }) => (
  <span className={`flex items-center gap-[5px] text-[13px] leading-[18px] ${isWrong ? "text-red-700" : "text-waiting"}`}>
    {icon}
    {children}
  </span>
);
