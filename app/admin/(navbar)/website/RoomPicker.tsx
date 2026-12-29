"use client";
import { Button, DialogTitle, Modal, ModalClose, ModalDialog } from "@mui/joy";
import React from "react";

type Props = {
  name: string; // of the type
  allRooms: string[];
  picked: string[];
  usedBy: (room: string) => string | undefined; // another type that sells it
  onChange: (picked: string[]) => void;
  onClose: () => void;
};

export default function RoomPicker({ name, allRooms, picked, usedBy, onChange, onClose }: Props) {
  // Always in the order of the house.
  const flip = (room: string) => onChange(allRooms.filter((one) => (one === room ? !picked.includes(room) : picked.includes(one))));

  return (
    <Modal open onClose={onClose}>
      <ModalDialog variant="outlined" sx={{ width: 520, maxWidth: "calc(100vw - 20px)" }}>
        <ModalClose aria-label="Close" />
        <DialogTitle level="h3">{name} rooms on the website</DialogTitle>
        <div className="mt-2 -mx-1 p-1 grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 overflow-y-auto">
          {allRooms.map((room) => {
            const other = usedBy(room);
            const on = picked.includes(room);
            return (
              <Button key={room} variant={on ? "soft" : "outlined"} color={on ? "primary" : "neutral"} aria-pressed={on} disabled={!!other} sx={{ minHeight: 48, px: 1, flexDirection: "column" }} onClick={() => flip(room)}>
                {room}
                {other && <span className="text-xs font-normal">{other}</span>}
              </Button>
            );
          })}
        </div>
        <Button className="mt-2 max-md:min-h-[44px] md:self-end" onClick={onClose}>
          Done
        </Button>
      </ModalDialog>
    </Modal>
  );
}
