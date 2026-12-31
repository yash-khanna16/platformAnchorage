"use client";
import { CheckCircle } from "@mui/icons-material";
import { CircularProgress, Modal, ModalClose, ModalDialog } from "@mui/joy";
import React from "react";
import { useOwnWindow } from "./MessagesProvider";

// The buttons of a window: 15 px, and on a phone big enough for a finger.
export const BUTTON = "!text-[15px] max-md:!min-h-[44px]";

type Props = { name: string; width: number; children: React.ReactNode; onClose?: (() => void) | null };

// Every window about messages. `onClose` null: it has no X, because one of its buttons has to be tapped.
export default function Window({ name, width, children, onClose }: Props) {
  const { close } = useOwnWindow();
  const leave = onClose === undefined ? close : onClose;
  return (
    <Modal open onClose={(_, reason) => reason !== "backdropClick" && leave?.()}>
      <ModalDialog aria-label={name} variant="outlined" className="!block !overflow-y-auto !p-5 max-md:!p-[18px]" sx={{ width, maxWidth: "calc(100vw - 24px)" }}>
        {children}
        {leave && <ModalClose aria-label="Close" className="!right-2.5 !top-2.5 max-md:!right-1 max-md:!top-1 max-md:!h-11 max-md:!w-11" />}
      </ModalDialog>
    </Modal>
  );
}

// "Room Booked Successfully!"
export const Done = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-[18px] flex items-center gap-2.5 border-b border-gray-200 pb-4 pr-9 text-xl font-semibold leading-7">
    <CheckCircle className="text-green-600" sx={{ fontSize: 32 }} />
    {children}
  </div>
);

export const Title = ({ children, line }: { children: React.ReactNode; line?: React.ReactNode }) => (
  <>
    <h2 className="pr-9 text-xl font-semibold leading-7">{children}</h2>
    {line && <p className="mb-3.5 mt-0.5 text-sm text-gray-600">{line}</p>}
  </>
);

export const Buttons = ({ children }: { children: React.ReactNode }) => <div className="mt-4 flex flex-wrap gap-2.5">{children}</div>;

export const Loading = () => (
  <div className="flex justify-center py-8">
    <CircularProgress size="sm" aria-label="Loading" />
  </div>
);

// What did not work.
export const Problem = ({ children }: { children: React.ReactNode }) =>
  children ? (
    <p role="alert" className="mt-3 text-sm font-medium text-red-700">
      {children}
    </p>
  ) : null;

export const NO_INTERNET = "That did not work. Check the internet and try again.";
