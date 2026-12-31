"use client";
import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Close, Info, VolumeOff, WarningRounded } from "@mui/icons-material";
import { Button, DialogActions, DialogContent, DialogTitle, Divider, Modal, ModalClose, ModalDialog, Snackbar } from "@mui/joy";
import { OrderType } from "@/app/admin/(navbar)/orders/orderTotals";
import MealQuestion from "@/app/components/meals/MealQuestion";
import MealReminder from "@/app/components/meals/MealReminder";
import { useMealNews } from "@/app/components/meals/MealNewsProvider";
import { mealName } from "@/app/lib/meals";
import { dayAndTime, dueAt, isMealOrder, isRequest, stageOf } from "@/app/lib/orders/rules";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { useLiveOrders, useServerTime } from "./LiveOrdersProvider";
import { DelayForm, formTitle, ReasonForm } from "./OrderForms";
import OrderItems from "./OrderItems";
import { RequestDetails } from "./RequestParts";
import { useNewOrderSound } from "./useNewOrderSound";

// Closing a popup hides it on this screen for a while. The order still waits.
const HIDE_FOR = 5 * 60 * 1000;

// After a day, an order nobody marked as delivered stays on the Orders page but stops popping up.
const ASK_ABOUT_LATE_FOR = 24 * 60 * 60 * 1000;

// The popup can appear just as someone clicks on the page behind it. Clicks in its first
// moments are ignored, so nobody accepts an order by accident.
const IGNORE_CLICKS_FOR = 700;

const nameOf = (order: OrderType) => (isRequest(order) ? `Request from room ${order.room}` : `Order ${order.order_id}`);
const howMany = (count: number, what: string) => `${count} New ${what}${count === 1 ? "" : "s"}`;

// Pops up on every staff page for a new order or request, and again when an accepted one should
// have been delivered. A guest who stands at the buffet and is not on the list comes first.
export default function OrderAlerts() {
  const { orders, loaded, changedHere } = useLiveOrders();
  const [putAway, setPutAway] = useState<string[]>([]);
  const requests = useMealNews().requests.filter(({ id }) => !putAway.includes(id));
  const time = useServerTime();
  const page = usePathname();
  const [hiddenUntil, setHiddenUntil] = useState<Record<string, number>>({});
  const [formOpenFor, setFormOpenFor] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [messageOpen, setMessageOpen] = useState(false);

  const waiting = orders.filter((order) => stageOf(order, time) === "waiting");
  const late = orders.filter((order) => stageOf(order, time) === "late" && time < dueAt(order) + ASK_ABOUT_LATE_FOR);
  const isShown = (order: OrderType) => (hiddenUntil[order.order_id] ?? 0) <= time;
  const queue = [...waiting, ...late].filter(isShown);
  const soundNeedsClick = useNewOrderSound([
    ...waiting.filter(isShown).map((one) => one.order_id),
    ...late.filter((one) => isRequest(one) && isShown(one)).map((one) => `${one.order_id} is due`), // a wake-up call can't wait for somebody to look
    ...requests.map((one) => one.id),
  ]);
  // Stay with an order while someone is typing about it. Otherwise new orders come first.
  const order = queue.find((one) => one.order_id === formOpenFor) ?? queue[0];
  const stage = order && stageOf(order, time);
  const question = formOpenFor ? undefined : requests[0]; // one window at a time
  const likeIt = (one: OrderType) => !!order && isRequest(one) === isRequest(order);
  const hide = (one: OrderType) => setHiddenUntil((all) => ({ ...all, [one.order_id]: time + HIDE_FOR }));

  const say = (text: string) => {
    setFormOpenFor(null);
    setMessage(text);
    setMessageOpen(true);
  };

  // The name of the browser tab, for when the front desk is looking at another tab.
  let title = "";
  if (requests[0]) title = `Not on the ${mealName[requests[0].meal]} List`;
  else if (waiting.length > 0) title = `(${waiting.length}) New ${waiting.every(isRequest) ? "Request" : "Order"}`;
  else if (order && isRequest(order)) title = "It's time";
  useEffect(() => {
    if (!title) return;
    const usual = document.title;
    document.title = title;
    return () => {
      document.title = usual;
    };
  }, [title, page]);

  // When a colleague deals with a new order on another screen, say so as the popup closes.
  const shownBefore = useRef<{ id: string; name: string; stage: string } | null>(null);
  useEffect(() => {
    const before = shownBefore.current;
    shownBefore.current = order ? { id: order.order_id, name: nameOf(order), stage: stageOf(order, time) } : null;
    if (!loaded) return; // signed out, or no access to the orders any more: the order itself still waits
    if (before?.stage !== "waiting" || changedHere(before.id)) return;
    const now = orders.find((one) => one.order_id === before.id);
    if (now && stageOf(now, time) === "waiting") return;
    say(`${before.name} ${now ? "accepted" : "closed"}`);
  }, [order, orders, loaded, time, changedHere]);

  return (
    <>
      {question && <MealQuestion key={question.id} question={question} onPutAway={() => setPutAway((all) => [...all, question.id])} />}
      {order && !question && (
        <Modal
          open
          onClose={(_, reason) => {
            if (reason !== "backdropClick" && !formOpenFor) hide(order);
          }}
        >
          <ModalDialog size="lg" sx={{ width: 650, maxWidth: "calc(100vw - 24px)" }}>
            <OrderPopup
              key={order.order_id + stage}
              order={order}
              isNew={stage === "waiting"}
              count={waiting.filter(likeIt).length}
              time={time}
              onForm={(open) => setFormOpenFor(open ? order.order_id : null)}
              onLater={() => hide(order)}
              onDone={say}
            />
          </ModalDialog>
        </Modal>
      )}
      <Snackbar key={message} open={messageOpen} autoHideDuration={5000} onClose={(_, reason) => reason !== "clickaway" && setMessageOpen(false)}>
        <div className="flex justify-between w-full">
          <div>
            <Info /> {message}
          </div>
          <div onClick={() => setMessageOpen(false)} className="cursor-pointer hover:bg-close-hover">
            <Close />
          </div>
        </div>
      </Snackbar>
      {/* Any click makes the sound work, and then this goes away by itself. */}
      <Snackbar open={soundNeedsClick} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <VolumeOff /> Click anywhere to turn on the order sound
      </Snackbar>
      {!soundNeedsClick && <MealReminder />}
    </>
  );
}

type PopupProps = {
  order: OrderType;
  isNew: boolean;
  count: number;
  time: number;
  onForm: (open: boolean) => void;
  onLater: () => void;
  onDone: (message: string) => void;
};

function OrderPopup({ order, isNew, count, time, onForm, onLater, onDone }: PopupProps) {
  const { mealIds, takeStep } = useLiveOrders();
  const [form, setForm] = useState<"reason" | "delay" | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const ready = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => (ready.current = true), IGNORE_CLICKS_FOR);
    return () => clearTimeout(timer);
  }, []);

  const open = (which: "reason" | "delay" | null) => {
    if (!ready.current) return;
    setForm(which);
    onForm(which !== null);
  };

  const run = async (step: "accept" | "deliver", done: string) => {
    if (!ready.current || busy || sayViewOnly()) return;
    setBusy(true);
    setProblem("");
    const result = await takeStep(step, order);
    setBusy(false);
    if (result.ok) onDone(done);
    else setProblem(result.message);
  };

  if (form !== null) {
    const Form = form === "reason" ? ReasonForm : DelayForm;
    return (
      <>
        <DialogTitle>
          <WarningRounded />
          {formTitle(form, order)}
        </DialogTitle>
        <Divider />
        <Form order={order} onCancel={() => open(null)} onDone={onDone} />
      </>
    );
  }

  const failed = problem && (
    <div role="alert" className="text-sm text-red-700">
      {problem}
    </div>
  );

  if (isRequest(order)) {
    return (
      <>
        <ModalClose />
        <DialogTitle>{isNew ? howMany(count, "Request") : "It's time"}</DialogTitle>
        <DialogContent>
          <RequestDetails order={order} now={time} />
        </DialogContent>
        {failed}
        <DialogActions>
          <Button
            size="lg"
            color="success"
            loading={busy}
            onClick={() => (isNew ? run("accept", `${nameOf(order)} accepted`) : run("deliver", `${nameOf(order)} done`))}
            sx={{ minWidth: 120 }}
          >
            {isNew ? "Accept" : "Done"}
          </Button>
          {isNew ? (
            <Button size="lg" variant="plain" color="danger" disabled={busy} onClick={() => open("reason")}>
              Can&apos;t do it
            </Button>
          ) : (
            <Button size="lg" variant="plain" color="neutral" disabled={busy} onClick={() => ready.current && onLater()}>
              Remind me in 5 min
            </Button>
          )}
        </DialogActions>
      </>
    );
  }

  return (
    <>
      <ModalClose />
      <DialogTitle>
        {isNew ? (
          howMany(count, "Order")
        ) : (
          <div>
            <div>Order Expired</div>
            <div className="text-lg text-slate-500">This order has passed its preparation time. How would you like to proceed?</div>
          </div>
        )}
      </DialogTitle>
      <DialogContent>
        <div className="p-2 px-6 max-sm:px-3 border rounded-md text-order-quiet">
          <div className="w-full items-center my-2 font-medium justify-between text-md flex flex-wrap gap-2">
            <div className="flex items-center gap-x-2">
              <div>Order No: {order.order_id}</div>
              <div className="text-green-600 border w-fit px-2 py-1 rounded-xl">{order.room}</div>
            </div>
            {order.guest_name && <div>Order by {order.guest_name}</div>}
          </div>
          <div className="w-full text-order-text border-t py-2 my-2">
            <OrderItems order={order} scroll />
          </div>
          {isMealOrder(order, mealIds) && order.delay > 0 && <div className="my-2 px-2 font-medium">Meal Scheduled for {dayAndTime(dueAt(order))}</div>}
          {order.remarks && <div className="my-3 border w-fit text-sm px-2 py-1 bg-slate-100 rounded-md">Instructions: {order.remarks}</div>}
        </div>
      </DialogContent>
      {failed}
      <DialogActions>
        {isNew ? (
          <>
            <Button size="lg" color="success" loading={busy} onClick={() => run("accept", `Order ${order.order_id} accepted`)}>
              Accept
            </Button>
            <Button size="lg" variant="plain" color="danger" disabled={busy} onClick={() => open("reason")}>
              Reject
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" color="success" loading={busy} onClick={() => run("deliver", `Order ${order.order_id} delivered`)}>
              Set as Delivered
            </Button>
            <Button size="lg" variant="outlined" color="danger" disabled={busy} onClick={() => open("delay")}>
              Delay
            </Button>
          </>
        )}
      </DialogActions>
    </>
  );
}
