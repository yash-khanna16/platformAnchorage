"use client";
import SnowText from "@/app/snow/SnowText";
import React, { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Input, Snackbar } from "@mui/joy";
import { CheckCircle, Close, KeyboardArrowLeft, KeyboardArrowRight, Warning } from "@mui/icons-material";
import SearchInput from "@/app/components/Search";
import { useMealsChanged } from "@/app/components/meals/useMealsChanged";
import { Meal, MealDay, today } from "@/app/lib/meals";
import { searchIconSecondary } from "@/assets/icons";
import { DayKeeper, keepDay, Notice } from "./keepDay";
import MealTable, { Presses } from "./MealTable";
import MealTotals, { Only } from "./MealTotals";
import "@/app/actions/meals"; // only for a page from before this one, see there

const PAGE = "/admin/manage-meals";
const oneDay = 24 * 60 * 60 * 1000;
const shift = (day: string, by: number) => new Date(Date.parse(day) + by * oneDay).toISOString().split("T")[0];

// The page turns into its phone form where Tailwind's "lg" ends.
const phoneSize = () => window.matchMedia("(max-width: 1023.98px)");
const onResize = (tell: () => void) => {
  const size = phoneSize();
  size.addEventListener("change", tell);
  return () => size.removeEventListener("change", tell);
};

// Which row to hold still while the list changes, so that nothing new above the table pushes
// another row under the finger: the one pressed a moment ago, or the first in sight. At the top
// of the page, with nobody pressing, what is new may push the table down.
const STILL_PRESSING = 10 * 1000;
function rowToHold(box: HTMLElement | null, pressed: { row: string; at: number } | null) {
  const isPressing = pressed !== null && Date.now() - pressed.at < STILL_PRESSING;
  if (!isPressing && window.scrollY === 0) return undefined;
  const inSight = Array.from(box?.querySelectorAll<HTMLElement>("[data-row]") ?? []).filter((row) => {
    const { top } = row.getBoundingClientRect();
    return top >= 0 && top < window.innerHeight;
  });
  return inSight.find((row) => isPressing && row.dataset.row === pressed.row) ?? inSight[0];
}

function Meals() {
  // "Open list" on another page can ask for tomorrow's breakfast.
  const asked = useSearchParams().get("day");
  const [day, setDay] = useState(() => (asked && !Number.isNaN(Date.parse(asked)) ? asked : today()));
  const [list, setList] = useState<MealDay | null>(null);
  const [trouble, setTrouble] = useState(false);
  const [search, setSearch] = useState("");
  const [only, setOnly] = useState<Only | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const phone = useSyncExternalStore(onResize, () => phoneSize().matches, () => false);

  const keeper = useRef<DayKeeper>();
  const allSaved = useRef<Promise<unknown>>(Promise.resolve());
  const box = useRef<HTMLDivElement>(null);
  const pressed = useRef<{ row: string; at: number } | null>(null);
  const held = useRef<{ row: HTMLElement; top: number } | null>(null);

  useEffect(() => {
    if (asked) window.history.replaceState(null, "", PAGE); // after a reload it is today again
  }, [asked]);

  useEffect(() => {
    setList(null);
    setTrouble(false);
    setOnly(null);
    pressed.current = null;
    const keep = keepDay(
      day,
      {
        list(next) {
          const row = rowToHold(box.current, pressed.current);
          held.current = row ? { row, top: row.getBoundingClientRect().top } : null;
          setList(next);
        },
        trouble(isRefused) {
          if (isRefused) window.location.reload(); // brings everybody to the right page, see middleware.ts
          else setTrouble(true);
        },
        notice(next) {
          setNotice(next);
          setNoticeOpen(true);
        },
      },
      allSaved.current
    );
    keeper.current = keep;
    return () => {
      allSaved.current = keep.stop();
    };
  }, [day]);

  useLayoutEffect(() => {
    const { row, top } = held.current ?? {};
    held.current = null;
    if (row?.isConnected && top !== undefined) window.scrollBy(0, row.getBoundingClientRect().top - top);
  }, [list]);

  const latest = useRef(today());
  const look = useCallback(() => {
    // A page that stays open overnight goes on with the new day.
    const [before, now] = [latest.current, today()];
    latest.current = now;
    if (before !== now) setDay((shown) => (shown === before ? now : shown));
    keeper.current?.look();
  }, []);
  useMealsChanged(look);

  // Leaving the page saves at once, closing the tab asks first
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!keeper.current?.isSaved()) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const presses: Presses = useMemo(
    () => ({
      plates(booking_id, meal, plates) {
        pressed.current = { row: booking_id, at: Date.now() };
        keeper.current?.setPlates(booking_id, meal, plates);
      },
      came(booking_id, meal, came) {
        pressed.current = { row: booking_id, at: Date.now() };
        keeper.current?.setCame(booking_id, meal, came);
      },
    }),
    []
  );
  const setInformed = (meal: Meal, informed: boolean) => {
    setOnly(null);
    keeper.current?.setInformed(meal, informed);
  };

  const rows = useMemo(() => {
    const words = search.trim().toLowerCase();
    return (list?.rows ?? []).filter(
      ({ booking_id, room, name, company, status }) =>
        (!only || only.ids.includes(booking_id)) && `${room} ${name} ${company} ${status}`.toLowerCase().includes(words)
    );
  }, [list, only, search]);

  return (
    // Room at the end, so that the message at the bottom never covers the last row.
    <div className="mt-10 mb-28 mx-14 max-xl:mx-1" ref={box} style={{ overflowAnchor: "none" }}>
      <div className="flex justify-between max-lg:items-center">
        <div className="text-3xl font-semibold"><SnowText>Manage Meals</SnowText></div>
        <Input type="date" required value={day} size="lg" onChange={(e) => e.target.value && setDay(e.target.value)} />
      </div>
      {list ? (
        <MealTotals list={list} phone={phone} only={only} onOnly={setOnly} onInformed={setInformed} />
      ) : (
        <div className="my-5 h-16 max-lg:h-28">{!trouble && <div className="h-full w-full max-w-3xl animate-pulse rounded-lg bg-gray-200"></div>}</div>
      )}
      <div className="flex justify-between">
        <Button onClick={() => setDay(shift(day, -1))} startDecorator={<KeyboardArrowLeft fontSize="small" />} size="sm">
          Prev&nbsp;&nbsp;
        </Button>
        <Button onClick={() => setDay(shift(day, 1))} endDecorator={<KeyboardArrowRight fontSize="small" />} size="sm">
          &nbsp;&nbsp;Next
        </Button>
      </div>
      <div className="my-5">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={searchIconSecondary}
          placeholder="Search by guest name, room number ..."
        />
      </div>
      {list ? (
        <MealTable list={list} rows={rows} phone={phone} presses={presses} />
      ) : trouble ? (
        <div role="alert" className="py-10 text-center">
          <div className="mb-4">The list can&apos;t load.</div>
          <Button onClick={look}>Try again</Button>
        </div>
      ) : (
        <Loading />
      )}
      <Snackbar
        open={noticeOpen}
        autoHideDuration={notice?.color === "neutral" ? null : 5000}
        color={notice?.color}
        onClose={(_, reason) => reason !== "clickaway" && setNoticeOpen(false)}
      >
        <div className="justify-between flex w-full">
          <div>
            {notice?.color === "success" ? <CheckCircle /> : <Warning />} &nbsp;&nbsp;{notice?.text}
          </div>
          <div onClick={() => setNoticeOpen(false)} className="cursor-pointer hover:bg-close-hover">
            <Close />
          </div>
        </div>
      </Snackbar>
    </div>
  );
}

const Loading = () => (
  <div className="animate-pulse rounded-md border">
    {Array.from({ length: 9 }, (_, row) => (
      <div key={row} className={`flex divide-x border-b ${row === 0 ? "h-[60px]" : "h-[108px]"}`}>
        {Array.from({ length: 5 }, (_, column) => (
          <div key={column} className={`flex items-center px-5 max-lg:px-2 ${column === 1 ? "w-2/5 max-lg:hidden" : "w-full"}`}>
            <div className="h-6 w-full rounded-2xl bg-gray-200"></div>
          </div>
        ))}
      </div>
    ))}
  </div>
);

// The address with its day is only known in the browser. Until then there is the title.
export default function ManageMeals() {
  return (
    <Suspense fallback={<div className="mt-10 mx-14 max-xl:mx-1 text-3xl font-semibold"><SnowText>Manage Meals</SnowText></div>}>
      <Meals />
    </Suspense>
  );
}
