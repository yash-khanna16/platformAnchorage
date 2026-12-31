"use client";
import { WarningRounded } from "@mui/icons-material";
import { Button, DialogActions, DialogTitle, FormControl, FormHelperText, FormLabel, Input, Modal, ModalDialog } from "@mui/joy";
import React, { useState } from "react";
import { sayViewOnly } from "@/app/lib/staff/useAccess";

type Props = {
  children: React.ReactNode; // what is being deleted, as a question
  note?: React.ReactNode; // what comes with it
  remove: (password: string) => Promise<{ ok: boolean; message: string } | undefined>;
  onDeleted: (message: string) => void;
  onClose: () => void;
  yes?: string; // on the red button
  no?: string;
};

// Asks for the person's own password before something is deleted. After a wrong one it stays open.
export default function DeleteDialog({ children, note, remove, onDeleted, onClose, yes = "Delete", no = "Cancel" }: Props) {
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sayViewOnly()) return;
    if (!password) return setProblem("Enter your password.");
    setBusy(true);
    try {
      const answer = await remove(password);
      if (!answer) return; // signed out meanwhile, the login page is about to open
      if (answer.ok) return onDeleted(answer.message);
      setProblem(answer.message);
    } catch {
      setProblem("Not deleted. Check the internet and try again.");
    }
    setBusy(false);
  };

  return (
    <Modal open onClose={() => !busy && onClose()}>
      <ModalDialog variant="outlined" role="alertdialog" component="form" onSubmit={submit} sx={{ width: 402, maxWidth: "calc(100vw - 32px)" }}>
        <DialogTitle>
          <WarningRounded />
          <span className="min-w-0 break-words">{children}</span>
        </DialogTitle>
        {note && <p className="text-sm text-gray-600">{note}</p>}
        <FormControl error={!!problem}>
          <FormLabel>Your password</FormLabel>
          <Input
            type="password"
            autoFocus
            autoComplete="off"
            placeholder="Password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setProblem("");
            }}
          />
          {problem && <FormHelperText role="alert">{problem}</FormHelperText>}
        </FormControl>
        <DialogActions>
          <Button type="submit" color="danger" className="max-md:min-h-[44px]" loading={busy}>
            {yes}
          </Button>
          <Button variant="plain" color="neutral" className="max-md:min-h-[44px]" disabled={busy} onClick={onClose}>
            {no}
          </Button>
        </DialogActions>
      </ModalDialog>
    </Modal>
  );
}
