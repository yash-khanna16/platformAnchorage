"use client";
import { FileDownload, PhotoCamera } from "@mui/icons-material";
import { Button } from "@mui/joy";
import { saveAs } from "file-saver";
import React, { useCallback, useState } from "react";
import { fetchSignedDocumentUrl } from "@/app/actions/api";
import { getAuthAdmin } from "@/app/actions/cookie";
import { askForPhoto, Guest } from "@/app/lib/messages";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { useAnswer } from "../useAnswer";
import { useOwnWindow } from "./MessagesProvider";
import MessageWindow, { NotLoaded } from "./MessageWindow";
import Window, { BUTTON, Buttons, Loading, NO_INTERNET, Problem, Title } from "./Window";

type Side = { name: "Front" | "Back"; address: string };

// The photos lie locked away. Each address opens one for a short while.
async function unlock(front: string | null, back: string | null) {
  try {
    const token = (await getAuthAdmin())?.value ?? "";
    const open = async (name: Side["name"], url: string | null): Promise<Side[]> => (url ? [{ name, address: await fetchSignedDocumentUrl(token, url) }] : []);
    return { ok: true as const, data: (await Promise.all([open("Front", front), open("Back", back)])).flat() };
  } catch {
    return { ok: false as const };
  }
}

// The ID a guest sent on the way.
export default function IdWindow({ booking_id, name, room, front, back, arrived_at }: Pick<Guest, "booking_id" | "name" | "room" | "front" | "back" | "arrived_at">) {
  const { turnInto } = useOwnWindow();
  const sides = useAnswer(useCallback(() => unlock(front, back), [front, back]));
  const [busy, setBusy] = useState<"photo" | "download" | null>(null);
  const [problem, setProblem] = useState("");

  const ask = async () => {
    if (sayViewOnly()) return;
    setBusy("photo");
    const answer = await askForPhoto(booking_id);
    if (answer.ok) return turnInto(<MessageWindow booking_id={booking_id} />);
    setBusy(null);
    setProblem(answer.message ?? NO_INTERNET);
  };
  const download = async () => {
    if (sayViewOnly("downloaded")) return;
    setBusy("download");
    try {
      for (const side of sides.data ?? []) saveAs(await (await fetch(side.address)).blob(), `${room}_${name}${side.name === "Back" ? "_back" : ""}`);
    } catch {
      setProblem(NO_INTERNET);
    }
    setBusy(null);
  };

  return (
    <Window name={`ID of ${name}`} width={760}>
      <Title>ID of {name}</Title>
      {sides.data ? (
        <div className="mt-4 flex gap-4 max-md:flex-col">
          {sides.data.map((side) => (
            <figure key={side.name} className="min-w-0 flex-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={side.address} alt={`${side.name} of the ID`} className="max-h-[60vh] w-full rounded-lg bg-gray-100 object-contain" />
              <figcaption className="mt-1.5 text-sm text-gray-600">{side.name}</figcaption>
            </figure>
          ))}
        </div>
      ) : sides.failed ? (
        <NotLoaded again={sides.load} />
      ) : (
        <Loading />
      )}
      <Problem>{problem}</Problem>
      <Buttons>
        {!arrived_at && (
          <Button variant="outlined" color="neutral" className={BUTTON} startDecorator={<PhotoCamera />} loading={busy === "photo"} disabled={busy !== null} onClick={ask}>
            Ask for a new photo
          </Button>
        )}
        <Button variant="plain" color="neutral" className={BUTTON} startDecorator={<FileDownload />} loading={busy === "download"} disabled={busy !== null || !sides.data} onClick={download}>
          Download
        </Button>
      </Buttons>
    </Window>
  );
}
