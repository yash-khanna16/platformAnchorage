"use client";
import { Input } from "@mui/joy";
import React, { useState } from "react";
import { NO_INTERNET } from "@/app/components/messages/Window";
import { changeSetting } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import Box, { FIELD, Wrong } from "./Box";
import type { MessagesPage, Settings } from "./texts";

type Props = { page: MessagesPage; onSaved: (change: Partial<Settings>) => void };

// What stands in every message, and the times that the software goes by. Each is saved when somebody leaves its field.
export default function Rules({ page: { settings, connected }, onSaved }: Props) {
  const words = (name: "name" | "number" | "address", label: string, className: string) => (
    <Field name={name} label={label} value={settings[name]} read={(typed) => typed.trim()} onSaved={onSaved} className={className} />
  );
  const minutes = (name: "quiet" | "ride" | "remind", label: string) => <Minutes name={name} label={label} value={String(settings[name])} onSaved={onSaved} />;
  return (
    <div className="mt-[22px] space-y-4">
      <Box title="Our house">
        <div className="flex flex-wrap gap-3.5">
          {words("name", "Name", "min-w-[260px] flex-[1.7]")}
          {words("number", "Number", "min-w-[160px] flex-1")}
          <Field
            name="houses"
            label="Called in Add Movement"
            value={settings.houses.join(", ")}
            read={(typed) => typed.split(",").map((house) => house.trim()).filter(Boolean)}
            onSaved={onSaved}
            className="min-w-[160px] flex-1"
          />
          {words("address", "Address", "min-w-full")}
        </div>
      </Box>
      <Box title="Rules">
        <div className="grid gap-x-10 gap-y-2.5 min-[1340px]:grid-cols-2">
          {minutes("ride", "The ride from the airport takes about")}
          {minutes("remind", "Reminder about a missing driver, before the pick-up")}
          {connected && minutes("quiet", "After you write in a chat, the software is quiet for")}
        </div>
      </Box>
    </div>
  );
}

type FieldProps = {
  name: keyof Settings;
  value: string; // what is saved, to read
  read: (typed: string) => unknown; // the way it is saved
  onSaved: Props["onSaved"];
};

// What is typed stays until it is saved, also when that did not work.
function useKept({ name, value, read, onSaved }: FieldProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const drop = () => {
    setTyped(null);
    setProblem("");
  };
  const save = async () => {
    if (typed === null || typed === value || sayViewOnly()) return drop();
    const kept = read(typed);
    const answer = await changeSetting(name, kept);
    if (!answer.ok) return setProblem(answer.message ?? NO_INTERNET);
    onSaved({ [name]: kept });
    drop();
  };
  const input = {
    value: typed ?? value,
    error: problem !== "",
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setTyped(event.target.value),
    onBlur: save,
    onKeyDown: ({ key, currentTarget }: React.KeyboardEvent<HTMLInputElement>) => key === "Enter" && currentTarget.blur(),
  };
  return { input, problem };
}

function Field({ label, className, ...field }: FieldProps & { label: string; className: string }) {
  const { input, problem } = useKept(field);
  return (
    <div className={className}>
      <div className="mb-1.5 text-sm font-medium">{label}</div>
      <Input {...input} className={FIELD} slotProps={{ input: { "aria-label": label } }} />
      <Wrong>{problem}</Wrong>
    </div>
  );
}

function Minutes({ label, ...field }: Omit<FieldProps, "read"> & { label: string }) {
  const { input, problem } = useKept({ ...field, read: Number });
  return (
    <div>
      <label className="flex items-center gap-2.5 text-[15px] leading-[22px]">
        <span className="min-w-0 flex-1">{label}</span>
        <Input {...input} className={`${FIELD} w-[68px]`} slotProps={{ input: { inputMode: "numeric", maxLength: 4 } }} />
        <span className="w-[58px] shrink-0">minutes</span>
      </label>
      <Wrong>{problem}</Wrong>
    </div>
  );
}
