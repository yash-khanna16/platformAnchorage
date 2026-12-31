"use client";
import React, { useState } from "react";
import { Button, FormControl, FormHelperText, FormLabel, Input } from "@mui/joy";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import { delayAfter, isRequest, stageOf } from "@/app/lib/orders/rules";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { StepResult, useLiveOrders } from "./LiveOrdersProvider";

type FormProps = {
  order: OrderType;
  onCancel: () => void;
  onDone: (message: string) => void;
};

export const formTitle = (what: "reason" | "delay", order: OrderType) =>
  what === "delay" ? "Set Delay" : isRequest(order) ? "Can't do it" : "Confirmation";

// Runs a step and keeps the form open, with the reason, if it did not work.
function useStep(onDone: FormProps["onDone"]) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const run = async (step: () => Promise<StepResult>, done: string) => {
    if (busy || sayViewOnly()) return;
    setBusy(true);
    setProblem("");
    const result = await step();
    setBusy(false);
    if (result.ok) onDone(done);
    else setProblem(result.message);
  };
  return { busy, problem, run };
}

const Buttons = ({ busy, problem, onCancel }: { busy: boolean; problem: string; onCancel: () => void }) => (
  <>
    {problem && (
      <div role="alert" className="text-sm text-red-700 mb-5">
        {problem}
      </div>
    )}
    <div className="flex gap-x-3 justify-end ml-5">
      <Button variant="plain" color="neutral" onClick={onCancel} disabled={busy}>
        Cancel
      </Button>
      <Button type="submit" variant="solid" color="danger" loading={busy}>
        Confirm
      </Button>
    </div>
  </>
);

// Rejects a new order, or deletes one that was already accepted. The guest of a request reads the reason.
export function ReasonForm({ order, onCancel, onDone }: FormProps) {
  const { takeStep, now } = useLiveOrders();
  const { busy, problem, run } = useStep(onDone);
  const [reason, setReason] = useState("");
  const isNew = stageOf(order, now()) === "waiting";
  const step = isNew ? "reject" : "remove";

  if (isRequest(order)) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(() => takeStep(step, order, { reason, tellGuest: true }), `The guest in room ${order.room} is told`);
        }}
      >
        <FormControl size="lg" className="mb-5">
          <FormLabel>Reason</FormLabel>
          <Input
            required
            autoFocus
            placeholder="For example: 5:15 am works"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            slotProps={{ input: { maxLength: 300, pattern: ".*\\S.*" } }}
          />
          <FormHelperText>The guest reads this.</FormHelperText>
        </FormControl>
        <Buttons busy={busy} problem={problem} onCancel={onCancel} />
      </form>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => takeStep(step, order, { reason }), isNew ? "Order rejected" : "Order deleted");
      }}
    >
      <div>{isNew ? "Are you sure you want to reject this order?" : `Are you sure you want to delete Order No: ${order.order_id}`}</div>
      <Input required autoFocus className="my-5" placeholder="Reason" value={reason} onChange={(event) => setReason(event.target.value)} />
      <Buttons busy={busy} problem={problem} onCancel={onCancel} />
    </form>
  );
}

// The minutes count from now if the order is already late, and from its planned time if not.
export function DelayForm({ order, onCancel, onDone }: FormProps) {
  const { takeStep, now } = useLiveOrders();
  const { busy, problem, run } = useStep(onDone);
  const [minutes, setMinutes] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => takeStep("delay", order, { delay: delayAfter(order, Number(minutes), now()) }), `Order delayed for ${minutes} mins`);
      }}
    >
      <div>Enter the time to delay (in mins)</div>
      <Input
        required
        autoFocus
        className="my-5"
        placeholder="Delay (in mins)"
        type="number"
        slotProps={{ input: { min: 1, max: 1440, step: 1 } }}
        value={minutes}
        onChange={(event) => setMinutes(event.target.value)}
      />
      <Buttons busy={busy} problem={problem} onCancel={onCancel} />
    </form>
  );
}
