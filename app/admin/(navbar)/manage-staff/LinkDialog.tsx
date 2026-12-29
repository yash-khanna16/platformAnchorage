"use client";
import { ContentCopy, WhatsApp } from "@mui/icons-material";
import { Alert, Button, DialogTitle, Modal, ModalClose, ModalDialog } from "@mui/joy";
import React, { useState } from "react";
import { labelOf, firstNameOf } from "./person";

// isNew: the first link of somebody who never had a password.
export type ReadyLink = { person: { name: string; email: string }; link: string; sent: boolean; isNew: boolean };

export default function LinkDialog({ person, link, sent, isNew, onClose }: ReadyLink & { onClose: () => void }) {
  const [copied, setCopied] = useState("");

  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => setCopied("Link copied"),
      () => setCopied("Not copied. Use WhatsApp.")
    );
  const hello = person.name ? `Hello ${firstNameOf(person)}` : "Hello";
  const words = `${hello}, please choose ${isNew ? "your" : "a new"} password for the staff app. The link works once, within 7 days: ${link}`;

  return (
    <Modal open onClose={onClose}>
      <ModalDialog variant="outlined" sx={{ width: 480, maxWidth: "calc(100vw - 20px)" }}>
        <ModalClose />
        <DialogTitle level="h3">{!sent ? "Email not sent" : isNew ? "Invitation sent" : "Link sent"}</DialogTitle>
        {sent ? (
          <p className="mt-1 break-words">
            <b>{labelOf(person)}</b> gets an email{person.name ? " at " : ""}
            {person.name && <b>{person.email}</b>} to choose a password.
          </p>
        ) : (
          <Alert color="warning" role="alert">
            The email to {labelOf(person)} did not go out. Send the link yourself.
          </Alert>
        )}
        <p className="text-sm text-gray-600">{sent && "Or send the link yourself. "}It works once, within 7 days.</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outlined" color="neutral" startDecorator={<ContentCopy />} className="max-md:min-h-[44px]" onClick={copy}>
            Copy link
          </Button>
          <Button
            component="a"
            href={`https://wa.me/?text=${encodeURIComponent(words)}`}
            target="_blank"
            rel="noreferrer"
            variant="outlined"
            color="neutral"
            startDecorator={<WhatsApp />}
            className="max-md:min-h-[44px]"
          >
            WhatsApp
          </Button>
          <span role="status" className="text-sm text-gray-600">
            {copied}
          </span>
        </div>
        <Button className="mt-2 max-md:min-h-[44px] md:self-end" onClick={onClose}>
          Done
        </Button>
      </ModalDialog>
    </Modal>
  );
}
