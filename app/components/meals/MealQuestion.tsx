"use client";
import React, { useEffect, useRef, useState } from "react";
import { Button, DialogActions, DialogContent, DialogTitle, Modal, ModalDialog } from "@mui/joy";
import { MealNews, mealName } from "@/app/lib/meals";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import MealLabel from "./MealLabel";
import { useMealNews } from "./MealNewsProvider";

// It can appear just as someone clicks on the page behind it, see OrderAlerts.
const IGNORE_CLICKS_FOR = 700;

type Props = {
  question: MealNews["requests"][number];
  onPutAway: () => void; // by somebody with "View only": the guest still waits for the front desk
};

// A guest stands at the buffet and is not on the list. There is no cross: closed without an
// answer, the guest would wait for nothing.
export default function MealQuestion({ question, onPutAway }: Props) {
  const { answer } = useMealNews();
  const [busy, setBusy] = useState<"add" | "not" | null>(null);
  const [failed, setFailed] = useState(false);
  const ready = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => (ready.current = true), IGNORE_CLICKS_FOR);
    return () => clearTimeout(timer);
  }, []);

  const say = async (add: boolean) => {
    if (!ready.current || busy) return;
    if (sayViewOnly()) return onPutAway();
    setBusy(add ? "add" : "not");
    setFailed(false);
    const arrived = await answer(question.id, add);
    setBusy(null);
    setFailed(!arrived);
  };

  const { meal, kind, name, room, company, line } = question;
  return (
    <Modal open>
      <ModalDialog size="lg" sx={{ width: 650, maxWidth: "calc(100vw - 24px)" }}>
        <DialogTitle>Not on the {mealName[meal]} List</DialogTitle>
        <DialogContent>
          <div className="p-2 px-6 max-sm:px-3 border rounded-md text-order-quiet">
            <div className="my-2 font-medium text-md flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-x-2">
                {name}
                <div className="text-green-600 border w-fit px-2 py-1 rounded-xl">{room}</div>
              </div>
              <div>{company}</div>
            </div>
            <div className="border-t pt-3 pb-1.5 text-sm flex flex-wrap items-center justify-between gap-2">
              <MealLabel kind={kind}>
                {mealName[meal]} {kind === "veg" ? "Veg" : "N.Veg"}: 1
              </MealLabel>
              <div>{line}</div>
            </div>
          </div>
        </DialogContent>
        {failed && (
          <div role="alert" className="text-sm text-red-700">
            No connection. Please try again.
          </div>
        )}
        <DialogActions>
          <Button size="lg" color="success" loading={busy === "add"} disabled={busy === "not"} onClick={() => say(true)}>
            Add
          </Button>
          <Button size="lg" variant="plain" color="danger" loading={busy === "not"} disabled={busy === "add"} onClick={() => say(false)}>
            Don&apos;t add
          </Button>
        </DialogActions>
      </ModalDialog>
    </Modal>
  );
}
