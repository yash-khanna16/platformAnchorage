"use client";
import SnowText from "@/app/snow/SnowText";
import React, { useEffect, useMemo, useState } from "react";
import { Dashboard, EventAvailable, MeetingRoom, RamenDining, Star } from "@mui/icons-material";
import { Snackbar, Table } from "@mui/joy";
import { fetchAllFeedback } from "@/app/actions/api";
import { getAuthAdmin } from "@/app/actions/cookie";
import { lowRatingsChanged } from "@/app/components/feedbacks/LowRatingsBadge";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import FollowUp from "./FollowUp";
import SortHeader from "./SortHeader";
import { FeedbackType, Sort, newestFirst, sortFeedbacks } from "./sortFeedbacks";

function Feedback() {
  const [token, setToken] = useState("");
  const [allFeedbacks, setAllFeedbacks] = useState<FeedbackType[]>([]);
  const [averageAnchorage, setAverageAnchorage] = useState(0);
  const [orderAverage, setOrderAverage] = useState(0);
  const [expAverage, setExpAverage] = useState(0);
  const [timelineAverage, setTimelineAverage] = useState(0);
  const [anchorageCount, setAnchorageCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [expCount, setExpCount] = useState(0);
  const [timelineCount, setTimelineCount] = useState(0);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [toFollowUp, setToFollowUp] = useState(false);
  const [trouble, setTrouble] = useState(false);
  const [low, setLow] = useState(false);
  const [commented, setCommented] = useState(false);
  const [sort, setSort] = useState<Sort>(newestFirst);

  function formatDateToDDMMYYYYHHMM(isoDate: string): string {
    const date = new Date(isoDate);
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  }

  useEffect(() => {
    getAuthAdmin().then((auth) => {
      if (auth) setToken(auth.value);
    });
  }, []);

  useEffect(() => {
    if (token !== "") {
      fetchAllFeedback(token)
        .then((feedback: FeedbackType[]) => {
          let anchorageTotal = 0,
            anchorageCount = 0;
          let expTotal = 0,
            expCount = 0;
          let timelineTotal = 0,
            timelineCount = 0;
          let orderTotal = 0,
            orderCount = 0;

          feedback.forEach((feedback: any) => {
            feedback.date = feedback.last_modified ? formatDateToDDMMYYYYHHMM(feedback.last_modified) : "";
            feedback.rating = Number(feedback.rating) || null; // some old ones hold no stars
            if (feedback.type === "stay") {
              feedback.type = "Anchorage";
              anchorageTotal += Number(feedback.rating);
              anchorageCount++;
            }
            if (feedback.type === "cos") {
              feedback.type = "App Experience";
              expTotal += Number(feedback.rating);
              expCount++;
            }
            if (feedback.type === "order") {
              feedback.type = "Orders";
              orderTotal += Number(feedback.rating);
              orderCount++;
            }
            if (feedback.type === "timeline") {
              feedback.type ="Timeline";
              timelineTotal += Number(feedback.rating);
              timelineCount++;
            }
          });

          setAverageAnchorage(Number(anchorageCount === 0 ? 0 : (anchorageTotal / anchorageCount).toFixed(2)));
          setExpAverage(Number(expCount === 0 ? 0 : (expTotal / expCount).toFixed(2)));
          setTimelineAverage(Number(timelineCount === 0 ? 0 : (timelineTotal / timelineCount).toFixed(2)));
          setOrderAverage(Number(orderCount === 0 ? 0 : (orderTotal / orderCount).toFixed(2)));

          setAnchorageCount(anchorageCount);
          setExpCount(expCount);
          setOrderCount(orderCount);
          setTimelineCount(timelineCount);
          setAllFeedbacks(feedback);
          setState("ready");
        })
        .catch((error) => {
          console.log("error: ", error);
          setState("failed");
        });
    }
  }, [token]);

  const handleCardClick = (type: string) => {
    if (selectedType === type) {
      setSelectedType(null); // Remove filter if the same card is clicked
    } else {
      setSelectedType(type);
    }
  };

  const mark = async (feedback: FeedbackType, done: boolean) => {
    if (sayViewOnly()) return;
    const response = await fetch("/admin/low-ratings", {
      method: "POST",
      body: JSON.stringify({ rated: feedback.rated, done }),
    }).catch(() => null);
    if (!response?.ok) return setTrouble(true);
    setAllFeedbacks((all) => all.map((f) => (f.rated === feedback.rated ? { ...f, follow_up: done ? "done" : "open" } : f)));
    lowRatingsChanged();
  };

  const ofType = allFeedbacks.filter((f) => !selectedType || f.type === selectedType);
  // 3 stars or fewer
  const isLow = (f: FeedbackType) => f.rating !== null && Number(f.rating) <= 3;
  const hasComment = (f: FeedbackType) => !!f.comment?.trim();
  const isOpen = (f: FeedbackType) => f.follow_up === "open";
  const open = ofType.filter(isOpen).length;
  const onlyOpen = toFollowUp && open > 0;
  const shown = sortFeedbacks(ofType.filter((f) => (!onlyOpen || isOpen(f)) && (!low || isLow(f)) && (!commented || hasComment(f))), sort);
  const cards = [
    { type: "Anchorage", rating: averageAnchorage, count: anchorageCount, tint: "bg-tint-room", icon: <MeetingRoom className="text-room" /> },
    { type: "Orders", rating: orderAverage, count: orderCount, tint: "bg-tint-meal", icon: <RamenDining className="text-meal" /> },
    { type: "App Experience", rating: expAverage, count: expCount, tint: "bg-tint-app", icon: <Dashboard className="text-app" /> },
    { type: "Timeline", rating: timelineAverage, count: timelineCount, tint: "bg-tint-timeline", icon: <EventAvailable className="text-timeline" /> },
  ];
  const chip = (on: boolean) =>
    `rounded-full border px-4 py-2 text-sm font-medium ${on ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 bg-white text-gray-700"}`;
  const stars = (f: FeedbackType) => f.rating !== null && (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold ${isLow(f) ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-800"}`}>
      {f.rating}
      <Star style={{ fontSize: 16 }} />
    </span>
  );
  const phoneSorts = [
    ["Newest first", "last_modified", true],
    ["Oldest first", "last_modified", false],
    ["Lowest rating", "rating", false],
    ["Highest rating", "rating", true],
    ["Room", "room", false],
  ] as const;
  const chosen = phoneSorts.findIndex(([, by, down]) => by === sort.by && down === sort.down);

  return (
    <div className="m-5 lg:mx-8">
      <div className="text-3xl font-semibold text-slate-800 mt-8 my-5"><SnowText>Feedbacks</SnowText></div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((c) => (
          <button
            key={c.type}
            type="button"
            aria-pressed={selectedType === c.type}
            onClick={() => handleCardClick(c.type)}
            className={`flex items-center gap-3 rounded-xl border p-3 text-left shadow-sm lg:p-4 ${selectedType === c.type ? "border-blue-600 bg-blue-50" : "bg-white"}`}
          >
            <span className={`${c.tint} flex h-11 w-11 shrink-0 items-center justify-center rounded-full max-sm:hidden`}>{c.icon}</span>
            <span>
              <span className="block text-sm font-medium text-gray-600">{c.type}</span>
              <span className="flex items-center gap-1 text-2xl font-bold">
                {c.rating}
                <Star className="text-yellow-500" />
              </span>
              <span className="block text-sm text-gray-500">{c.count} review{c.count !== 1 && "s"}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="my-5 flex flex-wrap items-center gap-2">
        {open > 0 && (
          <button
            type="button"
            aria-pressed={onlyOpen}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${onlyOpen ? "border-red-600 bg-red-600 text-white" : "border-red-300 bg-red-50 text-red-700"}`}
            onClick={() => setToFollowUp(!onlyOpen)}
          >
            To follow up ({open})
          </button>
        )}
        <button type="button" aria-pressed={low} className={chip(low)} onClick={() => setLow(!low)}>
          Low ratings ({ofType.filter(isLow).length})
        </button>
        <button type="button" aria-pressed={commented} className={chip(commented)} onClick={() => setCommented(!commented)}>
          With comment
        </button>
        <select
          aria-label="Sort"
          className="rounded-full border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 lg:hidden"
          value={chosen}
          onChange={(e) => setSort({ by: phoneSorts[+e.target.value][1], down: phoneSorts[+e.target.value][2] })}
        >
          <option value={-1} hidden>Sort</option>
          {phoneSorts.map(([name], i) => (
            <option key={name} value={i}>{name}</option>
          ))}
        </select>
      </div>
      <div className="space-y-3 break-words lg:hidden">
        {shown.map((f, i) => (
          <div key={f.rated ?? i} className="rounded-xl border bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold">{f.name}</div>
                <div className="text-sm text-gray-500">Room {f.room} · {f.type}{f.order_id ? ` ${f.order_id}` : ""}</div>
              </div>
              {stars(f)}
            </div>
            {hasComment(f) && <div className="mt-2 text-gray-800">{f.comment}</div>}
            <div className="mt-2 text-sm text-gray-500">{f.date}</div>
            <FollowUp feedback={f} onMark={(done) => mark(f, done)} />
          </div>
        ))}
      </div>
      <div className="rounded-xl border max-lg:hidden">
        <Table borderAxis="xBetween" stickyHeader>
          <thead>
            <tr>
              <SortHeader title="Date" by="last_modified" sort={sort} onSort={setSort} width="13%" />
              <SortHeader title="Rating" by="rating" sort={sort} onSort={setSort} width="10%" />
              <th><div className="p-2">Comment</div></th>
              <SortHeader title="Name" by="name" sort={sort} onSort={setSort} width="16%" />
              <SortHeader title="Room" by="room" sort={sort} onSort={setSort} width="9%" />
              <SortHeader title="Type" by="type" sort={sort} onSort={setSort} width="15%" />
            </tr>
          </thead>
          <tbody>
            {shown.map((f, i) => (
              <tr key={f.rated ?? i}>
                <td><div className="p-2 text-gray-600">{f.date}</div></td>
                <td><div className="p-1">{stars(f)}</div></td>
                <td>
                  <div className="break-words p-2">
                    {f.comment}
                    <FollowUp feedback={f} onMark={(done) => mark(f, done)} />
                  </div>
                </td>
                <td><div className="p-2">{f.name}</div></td>
                <td><div className="p-2">{f.room}</div></td>
                <td><div className="p-2">{f.type}{f.order_id ? ` ${f.order_id}` : ""}</div></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      {state !== "loading" && shown.length === 0 && (
        <div className="p-6 text-center text-lg font-semibold">
          {state === "failed" ? "Feedbacks could not be loaded. Please reload the page." : "No feedbacks"}
        </div>
      )}
      <Snackbar open={trouble} autoHideDuration={4000} color="danger" onClose={() => setTrouble(false)}>
        That was not saved. Please try again.
      </Snackbar>
    </div>
  );
}

export default Feedback;
