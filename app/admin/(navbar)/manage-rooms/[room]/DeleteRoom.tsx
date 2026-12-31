"use client";
import { WarningRounded } from "@mui/icons-material";
import { Alert, Button, DialogActions, DialogTitle, Modal, ModalDialog } from "@mui/joy";
import React, { useState } from "react";
import { deleteRoom } from "@/app/actions/api";
import { sayViewOnly } from "@/app/lib/staff/useAccess";

type Props = { token: string; room: string; onDeleted: () => void };

export default function DeleteRoom({ token, room, onDeleted }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const remove = async () => {
    if (sayViewOnly()) return;
    setBusy(true);
    setProblem("");
    try {
      const { message } = await deleteRoom(token, room);
      if (/success/i.test(message)) return onDeleted();
      setProblem(message);
    } catch {
      setProblem("Not deleted. Check the internet and try again.");
    }
    setBusy(false);
  };

  return (
    <>
      <Button size="sm" variant="plain" color="danger" className="max-md:min-h-[44px]" onClick={() => setOpen(true)}>
        Delete room
      </Button>
      <Modal open={open} onClose={() => !busy && setOpen(false)}>
        <ModalDialog variant="outlined" role="alertdialog">
          <DialogTitle>
            <WarningRounded />
            Delete room {room}?
          </DialogTitle>
          {problem && (
            <Alert color="danger" role="alert">
              {problem}
            </Alert>
          )}
          <DialogActions>
            <Button color="danger" loading={busy} onClick={remove}>
              Delete
            </Button>
            <Button variant="plain" color="neutral" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </>
  );
}
