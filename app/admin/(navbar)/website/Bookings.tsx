"use client";
import { Button, Chip, Table } from "@mui/joy";
import Link from "next/link";
import React, { useState } from "react";
import { useOpening } from "@/app/components/Opening";
import DeleteDialog from "@/app/components/staff/DeleteDialog";
import { cancelWebsiteBooking, WebsiteBooking } from "@/app/lib/website";
import { dayText, daysText, listText, longDay, phoneText, rupees } from "./words";

// In the order of the list. `missing` should be here since yesterday and has not checked in.
const LOOKS = {
  missing: { text: "Not checked in", color: "danger" },
  confirmed: { text: "Upcoming", color: "warning" },
  inside: { text: "Active", color: "success" },
  over: { text: "Expired", color: "neutral" },
  cancelled: { text: "Cancelled", color: "neutral" },
} as const;
type Look = keyof typeof LOOKS;
const lookOf = ({ state, arrived }: WebsiteBooking): Look => (state === "inside" && !arrived ? "missing" : state);
const place = (booking: WebsiteBooking) => Object.keys(LOOKS).indexOf(lookOf(booking));
const isPast = ({ state }: WebsiteBooking) => state === "over" || state === "cancelled";

// Who comes first stands first. Among those that are over, the latest one does.
const inOrder = (bookings: WebsiteBooking[]) =>
  [...bookings].sort((a, b) => place(a) - place(b) || a.from.localeCompare(b.from) * (isPast(a) ? -1 : 1));

type Props = { bookings: WebsiteBooking[]; onCancelled: (left: WebsiteBooking[], code: string) => void };

export default function Bookings({ bookings, onCancelled }: Props) {
  const [toCancel, setToCancel] = useState<WebsiteBooking | null>(null);

  if (bookings.length === 0) {
    return (
      <div className="mt-5 border rounded-2xl px-6 py-12 text-center">
        <h2 className="text-lg font-semibold text-slate-800">No website bookings yet</h2>
        <p className="mt-1 text-sm text-gray-600">Share the link with guests to get the first one.</p>
      </div>
    );
  }

  const cancelButton = (booking: WebsiteBooking) =>
    (lookOf(booking) === "missing" || lookOf(booking) === "confirmed") && (
      <Button data-needs="delete" variant="plain" color="danger" aria-label={`Cancel ${booking.code}`} className="min-h-[44px]" sx={{ px: 1, mx: -1 }} onClick={() => setToCancel(booking)}>
        Cancel
      </Button>
    );

  return (
    <>
      <div className="mt-5 border rounded-lg overflow-hidden max-[1339px]:hidden">
        <Table sx={{ "& th, & td": { px: "12px" }, "& tr > :first-child": { pl: "16px" }, "& thead th": { height: 48 }, "& tbody td": { height: 60 }, "& tbody tr:last-child > *": { borderBottom: 0 } }}>
          <thead>
            <tr>
              <th className="w-[86px]">Code</th>
              <th>Guest</th>
              <th className="w-[17%]">Room</th>
              <th className="w-[128px]">Check in</th>
              <th className="w-[102px]">Check out</th>
              <th className="w-[72px]">Guests</th>
              <th className="w-[94px]">To collect</th>
              <th className="w-[132px]">Status</th>
              <th className="w-[74px]">
                <span className="sr-only">Cancel</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {inOrder(bookings).map((booking) => (
              <tr key={booking.code}>
                <td className="font-semibold tracking-wider">{booking.code}</td>
                <td className="break-words">
                  {booking.name}
                  <Phone {...booking} />
                  <Unchecked {...booking} />
                </td>
                <td>
                  <Rooms {...booking} />
                  <div className="text-gray-600">{kindOf(booking)}</div>
                </td>
                <td>
                  <Arrives {...booking} />
                </td>
                <td className="whitespace-nowrap">{dayText(booking.to)}</td>
                <td>{booking.guests}</td>
                <td>{toCollect(booking)}</td>
                <td>
                  <Status {...booking} />
                </td>
                <td>{cancelButton(booking)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <ul className="min-[1340px]:hidden mt-4 grid gap-3 md:grid-cols-2">
        {inOrder(bookings).map((booking) => (
          <li key={booking.code} className="bg-white border rounded-2xl p-4">
            <div className="flex items-start justify-between gap-3">
              <b className="font-semibold text-lg leading-6 min-w-0 break-words">{booking.name}</b>
              <Status {...booking} />
            </div>
            <Phone {...booking} />
            <Unchecked {...booking} />
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              <Fact name="Code">
                <span className="font-semibold tracking-wider">{booking.code}</span>
              </Fact>
              <Fact name="Room">
                <Rooms {...booking} /> {kindOf(booking)}
              </Fact>
              <Fact name="Check in">
                <Arrives {...booking} />
              </Fact>
              <Fact name="Check out">{dayText(booking.to)}</Fact>
              <Fact name="Guests">{booking.guests}</Fact>
              <Fact name="To collect">{toCollect(booking)}</Fact>
            </dl>
            <div className="mt-1.5 -mb-2">{cancelButton(booking)}</div>
          </li>
        ))}
      </ul>

      {toCancel && (
        <DeleteDialog
          yes="Cancel booking"
          no="Keep it"
          onClose={() => setToCancel(null)}
          remove={async (password) => {
            const answer = await cancelWebsiteBooking(toCancel.code, password);
            if (!answer.ok) return { ok: false, message: answer.message ?? "Not cancelled. Check the internet and try again." };
            onCancelled(answer.data, toCancel.code);
            return { ok: true, message: "" };
          }}
          onDeleted={() => setToCancel(null)}
        >
          <p>
            Cancel{" "}
            <b>
              {toCancel.code}, {toCancel.name}
            </b>
            ?
          </p>
          <p className="mt-2 text-sm text-gray-600">
            {toCancel.rooms.length > 1 ? `Rooms ${listText(toCancel.rooms)} are` : `Room ${toCancel.rooms[0]} is`} free again{" "}
            {lookOf(toCancel) === "missing" ? `until ${longDay(toCancel.to)}` : `from ${daysText(toCancel.from, toCancel.to)}`}. The guest gets an email.
          </p>
        </DeleteDialog>
      )}
    </>
  );
}

const kindOf = ({ typeName, plan }: WebsiteBooking) => (plan === "breakfast" ? `${typeName}, breakfast` : typeName);
const toCollect = ({ state, total }: WebsiteBooking) => rupees(state === "cancelled" ? 0 : total);

const Phone = ({ phone }: { phone: string }) => (
  <div>
    <a href={`tel:${phone.replace(/\s/g, "")}`} className="text-gray-600 hover:underline">
      {phoneText(phone)}
    </a>
  </div>
);

// A car that fetches them, from where they told us.
const Arrives = ({ from, pickUp, state }: WebsiteBooking) => (
  <>
    <span className="whitespace-nowrap">{dayText(from)}</span>
    {pickUp && state !== "cancelled" && <div className="font-semibold">{pickUp} pick-up</div>}
  </>
);

const Unchecked = ({ unchecked, state }: WebsiteBooking) =>
  unchecked && state === "confirmed" ? (
    <div className="text-sm text-red-700">
      <span className="inline-block">Email not checked,</span> <span className="inline-block">please call</span>
    </div>
  ) : null;

function Status(booking: WebsiteBooking) {
  const { text, color } = LOOKS[lookOf(booking)];
  return (
    <Chip variant="outlined" color={color} className="flex-none">
      {text}
    </Chip>
  );
}

// To the room's page, where a stay is moved or changed.
function Rooms(booking: WebsiteBooking) {
  const { open } = useOpening();
  if (isPast(booking)) return <b className="font-semibold">{booking.rooms.join(", ")}</b>;
  return (
    <>
      {booking.rooms.map((room, index) => (
        <React.Fragment key={room}>
          {index > 0 && ", "}
          <Link
            href={`/admin/manage-rooms/${encodeURIComponent(room)}`}
            className="font-semibold hover:underline"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // a new tab or window
              event.preventDefault();
              open(`/admin/manage-rooms/${encodeURIComponent(room)}`, room);
            }}
          >
            {room}
          </Link>
        </React.Fragment>
      ))}
    </>
  );
}

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="min-w-0 break-words">
    <dt className="text-sm text-gray-600">{name}</dt>
    <dd>{children}</dd>
  </div>
);
