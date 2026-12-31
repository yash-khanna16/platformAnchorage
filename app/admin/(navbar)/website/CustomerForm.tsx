"use client";
import { Alert, Button, DialogTitle, FormControl, FormHelperText, FormLabel, Input, Modal, ModalClose, ModalDialog, Textarea } from "@mui/joy";
import React, { useState } from "react";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { addCustomer, Customer } from "@/app/lib/website";
import Choice from "./Choice";

const WANTS = ["Rooms for a company", "Our software"];
const FOUND = ["Google Maps", "Recommended", "MakeMyTrip", "WhatsApp", "Email", "Walked in"];

type Props = { onSaved: (customers: Customer[], message: string) => void; onClose: () => void };

// Somebody who called or wrote. The website adds the others by itself.
export default function CustomerForm({ onSaved, onClose }: Props) {
  const [id] = useState(() => crypto.randomUUID()); // so that saving twice makes one
  const [wants, setWants] = useState(WANTS[0]);
  const [found, setFound] = useState("");
  const [typed, setTyped] = useState({ name: "", company: "", phone: "", email: "", about: "" });
  const [wrong, setWrong] = useState<{ name?: string; phone?: string; all?: string }>({});
  const [busy, setBusy] = useState(false);
  const isRooms = wants === WANTS[0];

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const { name, company, phone, email, about } = Object.fromEntries(Object.entries(typed).map(([part, text]) => [part, text.trim()])) as typeof typed;
    const missing = { name: name.length < 2 ? "Enter the name." : undefined, phone: phone || email ? undefined : "Enter the phone number or the email." };
    if (missing.name || missing.phone) return setWrong(missing);
    if (sayViewOnly()) return;
    setBusy(true);
    setWrong({});
    const answer = await addCustomer({ id, kind: isRooms ? "company" : "demo", name, company: company || null, phone: phone || null, email: email || null, found: found || null, about });
    if (answer.ok) return onSaved(answer.data, `${name} added`);
    setWrong({ all: answer.message ?? "Not saved. Check the internet and try again." });
    setBusy(false);
  };

  const field = (part: keyof typeof typed, label: string, type = "text", error?: string) => (
    <FormControl error={!!error}>
      <FormLabel>{label}</FormLabel>
      <Input type={type} value={typed[part]} autoComplete="off" slotProps={{ input: { maxLength: 120 } }} onChange={(event) => setTyped({ ...typed, [part]: event.target.value })} />
      {error && <FormHelperText role="alert">{error}</FormHelperText>}
    </FormControl>
  );

  return (
    <Modal open onClose={() => !busy && onClose()}>
      <ModalDialog
        variant="outlined"
        component="form"
        noValidate
        onSubmit={save}
        sx={{ width: 520, maxWidth: "calc(100vw - 20px)", maxHeight: "calc(100dvh - 16px)", overflow: "auto", gap: "18px" }}
      >
        <ModalClose aria-label="Close" />
        <DialogTitle level="h3">Add potential customer</DialogTitle>
        <Choice label="What do they want?" options={WANTS} value={wants} onPick={(option) => option && setWants(option)} />
        <div className="grid gap-[18px] md:grid-cols-2 md:gap-x-4">
          {field("name", "Name", "text", wrong.name)}
          {field("company", isRooms ? "Company" : "Guest house and city")}
          {field("phone", "Phone", "tel", wrong.phone)}
          {field("email", "Email", "email")}
        </div>
        <Choice label="How did they find us?" options={FOUND} value={found} onPick={setFound} />
        <FormControl>
          <FormLabel>What do they need?</FormLabel>
          <Textarea minRows={2} value={typed.about} slotProps={{ textarea: { maxLength: 500 } }} onChange={(event) => setTyped({ ...typed, about: event.target.value })} />
        </FormControl>
        {wrong.all && (
          <Alert color="danger" role="alert">
            {wrong.all}
          </Alert>
        )}
        <Button type="submit" className="max-md:min-h-[44px] md:self-end" loading={busy}>
          Add
        </Button>
      </ModalDialog>
    </Modal>
  );
}
