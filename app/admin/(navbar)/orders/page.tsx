"use client";
import React, { useEffect, useState } from "react";
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/react";
import { Add, Close, Info, WarningRounded } from "@mui/icons-material";
import { DialogTitle, Divider, Modal, ModalDialog, Snackbar } from "@mui/joy";
import { getAuthAdmin } from "@/app/actions/cookie";
import AddOrderModal from "@/app/components/modal/AddOrderModal";
import { useLiveOrders, useServerTime } from "@/app/components/orders/LiveOrdersProvider";
import { FinishedOrderCard, OpenOrderCard } from "@/app/components/orders/OrderCard";
import { DelayForm, formTitle, ReasonForm } from "@/app/components/orders/OrderForms";
import { FinishedRequestCard, OpenRequestCard } from "@/app/components/orders/RequestCard";
import { dueAt, isRequest, platesToday } from "@/app/lib/orders/rules";
import { OrderType } from "./orderTotals";

const PAGE_SIZE = 30;

const TAB =
  "border outline-none data-[selected]:text-tab-on px-4 font-medium cursor-pointer flex gap-x-2 shadow-md py-2 w-fit text-tab-off rounded-xl";

function Orders() {
  const { orders, loaded, closed, refresh } = useLiveOrders();
  const [token, setToken] = useState("");
  const [finished, setFinished] = useState<OrderType[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [showing, setShowing] = useState(PAGE_SIZE);
  const [question, setQuestion] = useState<{ what: "reason" | "delay"; order: OrderType } | null>(null);
  const [addingOrder, setAddingOrder] = useState(false);
  const [message, setMessage] = useState("");
  const [messageOpen, setMessageOpen] = useState(false);

  const say = (text: string) => {
    setQuestion(null);
    setMessage(text);
    setMessageOpen(true);
  };

  useEffect(() => {
    getAuthAdmin().then((auth) => {
      if (auth) setToken(auth.value);
    });
  }, []);

  // The history, loaded again whenever an open order is finished.
  useEffect(() => {
    const request = new AbortController();
    let tryAgain: ReturnType<typeof setTimeout>;
    fetch("/admin/live-orders?finished=1&times=1", { cache: "no-store", signal: request.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((answer: { orders: OrderType[] }) => setFinished(answer.orders))
      .catch((error) => {
        if (request.signal.aborted) return;
        console.log("Could not load the order history: ", error);
        tryAgain = setTimeout(() => setAttempt((count) => count + 1), 20 * 1000);
      });
    return () => {
      request.abort();
      clearTimeout(tryAgain);
    };
  }, [closed, attempt]);

  // Orders nobody accepted yet come first. Accepted requests follow by their time.
  const waitsLonger = (a: OrderType, b: OrderType) => Number(a.status === "Accepted") - Number(b.status === "Accepted");
  const food = orders.filter((order) => !isRequest(order)).sort(waitsLonger);
  const requests = orders
    .filter(isRequest)
    .sort((a, b) => waitsLonger(a, b) || (a.status === "Accepted" ? dueAt(a) - dueAt(b) : 0));
  const actions = { onAsk: (what: "reason" | "delay", order: OrderType) => setQuestion({ what, order }), onMessage: say };

  return (
    <div>
      <TabGroup>
        <div className="sticky top-0 max-lg:static py-5 bg-page w-full z-20 px-10 max-md:px-5 flex flex-wrap items-center gap-5">
          <TabList className="flex gap-x-5">
            <Tab className={TAB}>
              <div>Preparing</div>
              <div className="border border-current px-1 rounded-md">{orders.length}</div>
            </Tab>
            <Tab className={TAB}>
              <div>Delivered</div>
              <div className="border border-current px-1 rounded-md">{finished?.length ?? 0}</div>
            </Tab>
          </TabList>
          <button
            className="border px-4 font-medium cursor-pointer flex gap-x-2 shadow-md py-2.5 w-fit text-tab-off rounded-xl hover:border-green-600 hover:text-green-600"
            onClick={() => setAddingOrder(true)}
          >
            <Add /> Add Order
          </button>
        </div>
        <TabPanels className="my-10 mx-10 max-md:mx-5">
          <TabPanel className="space-y-3">
            <PlatesToday />
            <div className="flex max-lg:flex-col gap-6 w-full pt-3">
              <Column name="Food" count={food.length} loaded={loaded} empty={<NoOrders />}>
                {food.map((order) => (
                  <OpenOrderCard key={order.order_id} order={order} {...actions} />
                ))}
              </Column>
              {/* On a phone the columns stand below each other, and requests are the shorter ones. */}
              <Column name="Requests" count={requests.length} loaded={loaded} empty={<NoRequests />} className={requests.length > 0 ? "max-lg:order-first" : ""}>
                {requests.map((order) => (
                  <OpenRequestCard key={order.order_id} order={order} {...actions} />
                ))}
              </Column>
            </div>
          </TabPanel>
          <TabPanel className="space-y-6">
            {finished === null && <LoadingCard />}
            {finished?.length === 0 && <NoOrders />}
            {finished
              ?.slice(0, showing)
              .map((order) => (isRequest(order) ? <FinishedRequestCard key={order.order_id} order={order} /> : <FinishedOrderCard key={order.order_id} order={order} />))}
            {finished && finished.length > showing && (
              <button onClick={() => setShowing(showing + PAGE_SIZE)} className={`${TAB} mx-auto`}>
                Show more
              </button>
            )}
          </TabPanel>
        </TabPanels>
      </TabGroup>

      <AddOrderModal
        open={addingOrder}
        setAddOrderModal={setAddingOrder}
        token={token}
        onAdded={(text) => {
          say(text);
          refresh();
        }}
      />

      {question && (
        <Modal open onClose={(_, reason) => reason !== "backdropClick" && setQuestion(null)}>
          <ModalDialog variant="outlined" size="md">
            <DialogTitle>
              <WarningRounded />
              {formTitle(question.what, question.order)}
            </DialogTitle>
            <Divider />
            {React.createElement(question.what === "delay" ? DelayForm : ReasonForm, {
              order: question.order,
              onCancel: () => setQuestion(null),
              onDone: say,
            })}
          </ModalDialog>
        </Modal>
      )}

      <Snackbar key={message} open={messageOpen} autoHideDuration={5000} onClose={() => setMessageOpen(false)}>
        <div className="flex justify-between w-full">
          <div>
            <Info /> {message}
          </div>
          <div onClick={() => setMessageOpen(false)} className="cursor-pointer hover:bg-close-hover">
            <Close />
          </div>
        </div>
      </Snackbar>
    </div>
  );
}

// Plates still needed today for meals ordered to a room.
function PlatesToday() {
  const { orders, mealIds } = useLiveOrders();
  const plates = platesToday(orders, mealIds, useServerTime(60 * 1000));
  const veg = "border-green-300 bg-green-50 text-green-800";
  const nonVeg = "border-red-300 bg-red-50 text-red-800";
  const chips: [name: string, count: number, look: string][] = [
    ["Breakfast Veg", plates.breakfast.veg, veg],
    ["Breakfast N.Veg", plates.breakfast.nonVeg, nonVeg],
    ["Lunch Veg", plates.lunch.veg, veg],
    ["Lunch N.Veg", plates.lunch.nonVeg, nonVeg],
    ["Dinner Veg", plates.dinner.veg, veg],
    ["Dinner N.Veg", plates.dinner.nonVeg, nonVeg],
  ];
  const needed = chips.filter(([, count]) => count > 0);
  if (needed.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {needed.map(([name, count, look]) => (
        <div key={name} className={`text-sm border px-2 font-medium py-1 rounded-2xl w-fit ${look}`}>
          {name}: {count}
        </div>
      ))}
    </div>
  );
}

type ColumnProps = { name: string; count: number; loaded: boolean; empty: React.ReactNode; className?: string; children: React.ReactNode };

const Column = ({ name, count, loaded, empty, className = "", children }: ColumnProps) => (
  <section className={`min-w-0 flex-1 space-y-5 ${className}`}>
    <h2 className="flex items-center gap-2.5 text-xl font-semibold text-slate-800">
      {name}
      <span className="rounded-lg border px-2 text-[15px] font-medium leading-[22px]">{count}</span>
    </h2>
    {children}
    {!loaded && <LoadingCard />}
    {loaded && count === 0 && empty}
  </section>
);

const NoRequests = () => (
  <div className="w-full rounded-3xl border-2 border-dashed px-5 py-8 text-center font-medium text-order-text">No requests right now</div>
);

const NoOrders = () => <div className="text-order-title w-full my-5 font-medium text-xl text-center">No orders yet</div>;

const LoadingCard = () => (
  <div className="animate-pulse min-h-[340px] border flex max-md:flex-col gap-6 shadow-md px-6 py-8 rounded-3xl">
    <div className="w-2/5 max-md:w-full space-y-4">
      <div className="h-10 w-16 bg-gray-200 rounded-2xl"></div>
      <div className="h-8 w-28 bg-gray-200 rounded-2xl"></div>
      <div className="h-6 w-28 bg-gray-200 rounded-2xl"></div>
    </div>
    <div className="w-3/5 max-md:w-full space-y-4">
      <div className="h-8 bg-gray-200 rounded-2xl"></div>
      <div className="h-8 bg-gray-200 rounded-2xl"></div>
      <div className="h-14 bg-gray-200 rounded-2xl"></div>
    </div>
  </div>
);

export default Orders;
