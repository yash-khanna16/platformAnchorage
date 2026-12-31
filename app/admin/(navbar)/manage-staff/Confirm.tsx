"use client";
import { WarningRounded } from "@mui/icons-material";
import { Alert, Button, DialogActions, DialogTitle, Modal, ModalDialog } from "@mui/joy";
import React, { useState } from "react";
import { sayViewOnly } from "@/app/lib/staff/useAccess";

type Props = {
  ask: React.ReactNode; // the question
  yes: string;
  danger?: boolean;
  onYes: () => Promise<string | void>; // comes back with words when it did not work
  onClose: () => void;
  children?: React.ReactNode;
};

export default function Confirm({ ask, yes, danger = false, onYes, onClose, children }: Props) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const go = async () => {
    if (sayViewOnly()) return;
    setBusy(true);
    setProblem("");
    const trouble = await onYes();
    if (!trouble) return;
    setProblem(trouble);
    setBusy(false);
  };
  return (
    <Modal open onClose={() => !busy && onClose()}>
      <ModalDialog variant="outlined" role="alertdialog" sx={{ width: 430, maxWidth: "calc(100vw - 32px)" }}>
        <DialogTitle>
          <WarningRounded />
          <span className="min-w-0 break-words">{ask}</span>
        </DialogTitle>
        {children && <div className="break-words">{children}</div>}
        {problem && (
          <Alert color="danger" role="alert">
            {problem}
          </Alert>
        )}
        <DialogActions>
          <Button color={danger ? "danger" : "primary"} className="max-md:min-h-[44px]" loading={busy} onClick={go}>
            {yes}
          </Button>
          <Button variant="plain" color="neutral" className="max-md:min-h-[44px]" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
        </DialogActions>
      </ModalDialog>
    </Modal>
  );
}
