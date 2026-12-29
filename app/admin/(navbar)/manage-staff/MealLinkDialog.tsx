"use client";
import { Button, DialogTitle, Modal, ModalClose, ModalDialog } from "@mui/joy";
import { QRCodeSVG } from "qrcode.react";
import React from "react";
import ShareLink from "./ShareLink";

export type MealLink = { name: string; link: string };

// A caretaker's link. It is shown only this once, because nobody keeps it.
export default function MealLinkDialog({ name, link, onClose }: MealLink & { onClose: () => void }) {
  return (
    <Modal open onClose={onClose}>
      <ModalDialog variant="outlined" sx={{ width: 480, maxWidth: "calc(100vw - 20px)", maxHeight: "calc(100dvh - 16px)", overflow: "auto" }}>
        <ModalClose />
        <DialogTitle level="h3" className="break-words pr-8">
          Link for {name}
        </DialogTitle>
        <p className="mt-1 break-words">Scan this with {name}&apos;s phone. Today&apos;s meal list opens, with nothing to type.</p>
        {/* The code brings its own white edge, so that phones can read it in dark mode too. */}
        <QRCodeSVG value={link} size={246} marginSize={4} title="Code that opens today's meal list" className="my-1 shrink-0 self-center rounded-xl border" />
        <p className="break-words text-sm text-gray-600">Or send it to {name}. Whoever has the link can open the list.</p>
        <ShareLink link={link} words={`Hello ${name}, this link opens today's meal list on your phone: ${link}`} />
        <Button className="mt-2 max-md:min-h-[44px] md:self-end" onClick={onClose}>
          Done
        </Button>
      </ModalDialog>
    </Modal>
  );
}
