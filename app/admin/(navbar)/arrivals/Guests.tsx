"use client";
import { Table } from "@mui/joy";
import React, { useContext } from "react";
import { clock, date, dayOf, dayWord, Guest } from "@/app/lib/messages";
import { AddPickUp, ArrivedCell, ChooseDriver, IdCell, nobodyDrives, PageContext, pickUpAt, Two, useIsOrange, WhatsAppCell, whatMatters } from "./parts";

const LOOK = {
  "& th, & td": { p: "10px" },
  "& thead th": { py: "12px", height: "auto" },
  "& tbody tr:last-child > *": { borderBottom: 0 },
};
const Box = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-5 overflow-hidden rounded-lg border max-[1339px]:hidden">
    <Table sx={LOOK}>{children}</Table>
  </div>
);
const Cards = ({ children }: { children: React.ReactNode }) => <ul className="mt-5 grid gap-3 min-[1340px]:hidden md:grid-cols-2">{children}</ul>;

type CardProps = { guest: Guest; about: React.ReactNode; right: React.ReactNode; below: React.ReactNode; children?: React.ReactNode };
function Card({ guest: { name, company }, about, right, below, children }: CardProps) {
  return (
    <li className="overflow-hidden rounded-xl border bg-white">
      <div className="flex items-start gap-3 px-3.5 pb-2 pt-3">
        <div className="min-w-0 flex-1">
          <b className="block break-words font-semibold leading-[22px]">{name}</b>
          <span className="block text-sm text-gray-600">{company}</span>
          <span className="block text-sm text-gray-600">{about}</span>
        </div>
        <div className="text-right">
          <b className="block font-semibold leading-[22px]">{right}</b>
          <span className="block text-sm text-gray-600">{below}</span>
        </div>
      </div>
      {children}
    </li>
  );
}
const Strip = ({ children, isOrange = false }: { children: React.ReactNode; isOrange?: boolean }) => (
  <div className={`min-h-[60px] border-t border-gray-200 px-3.5 py-2 ${isOrange ? "bg-tint-new" : ""}`}>{children}</div>
);
const Row = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-[44px] items-center justify-between gap-2.5">{children}</div>;

// Who comes on this day, or later and has something to do already.
export function Coming({ guests }: { guests: Guest[] }) {
  const page = useContext(PageContext);
  const isOrange = useIsOrange();
  const otherDay = ({ arrives }: Guest) => (dayOf(arrives) === page.day ? undefined : date(arrives));
  const all = guests.map((guest) => ({ guest, needsDriver: nobodyDrives(guest.trip) && whatMatters(guest, page) !== "driver" }));
  return (
    <>
      <Box>
        <thead>
          <tr>
            <th className="w-[9.2%]">Arrives</th>
            <th className="w-[17%]">Guest</th>
            <th className="w-[6.6%]">Room</th>
            <th className="w-[20.4%]">Pick-up</th>
            <th className="w-[25.2%]">WhatsApp</th>
            <th className="w-[12.4%]">Check-in</th>
            <th className="w-[9.2%]">
              <span className="sr-only">Arrived</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {all.map(({ guest, needsDriver }) => {
            const { booking_id, name, company, room, arrives, trip, ordered, arrived_at } = guest;
            return (
              <tr key={booking_id}>
                <td>
                  <Two line={otherDay(guest)}>{clock(arrives)}</Two>
                </td>
                <td>
                  <Two line={company}>{name}</Two>
                </td>
                <td>{room}</td>
                <td>
                  {trip ? (
                    <Two line={pickUpAt(trip, arrives)} className={trip.driver ? "" : "text-waiting"}>
                      {trip.driver ? [trip.driver, trip.car].filter(Boolean).join(", ") : "No driver yet"}
                    </Two>
                  ) : ordered ? (
                    <Two line={`${ordered} pick-up ordered`} className="text-waiting">
                      No car entered
                    </Two>
                  ) : (
                    <span className="block text-sm text-gray-600">No car entered</span>
                  )}
                  {(needsDriver || (!trip && !arrived_at)) && <div className="mt-1.5">{trip ? <ChooseDriver trip={trip} /> : <AddPickUp booking_id={booking_id} />}</div>}
                </td>
                <td className={isOrange(guest) ? "!bg-tint-new" : ""}>
                  <WhatsAppCell guest={guest} />
                </td>
                <td>
                  <IdCell guest={guest} />
                </td>
                <td>
                  <ArrivedCell guest={guest} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </Box>
      <Cards>
        {all.map(({ guest, needsDriver }) => {
          const { booking_id, room, arrives, trip, ordered, arrived_at, front } = guest;
          return (
            <Card
              key={booking_id}
              guest={guest}
              about={trip ? `${trip.driver ?? "No driver yet"}, ${pickUpAt(trip, arrives)}` : ordered && `${ordered} pick-up ordered`}
              right={clock(arrives)}
              below={[otherDay(guest), `Room ${room}`].filter(Boolean).join(", ")}
            >
              {(needsDriver || (!trip && !arrived_at)) && (
                <Strip>
                  <Row>
                    <span className="text-sm text-gray-600">{trip ? "No driver yet" : "No car entered"}</span>
                    {trip ? <ChooseDriver trip={trip} /> : <AddPickUp booking_id={booking_id} />}
                  </Row>
                </Strip>
              )}
              <Strip isOrange={isOrange(guest)}>
                <WhatsAppCell guest={guest} />
              </Strip>
              {(front || arrived_at) && (
                <Strip>
                  <Row>
                    {front ? <IdCell guest={guest} /> : <span />}
                    <span className="text-right">
                      <ArrivedCell guest={guest} />
                    </span>
                  </Row>
                </Strip>
              )}
            </Card>
          );
        })}
      </Cards>
    </>
  );
}

// Who is here and gets a message on this day.
export function Here({ guests }: { guests: Guest[] }) {
  const isOrange = useIsOrange();
  const leaves = ({ checkout }: Guest) => `${dayWord(checkout)}, ${clock(checkout, true)}`;
  return (
    <>
      <Box>
        <thead>
          <tr>
            <th className="w-[26.2%]">Guest</th>
            <th className="w-[6.6%]">Room</th>
            <th className="w-[20.4%]">Check-out</th>
            <th>WhatsApp</th>
          </tr>
        </thead>
        <tbody>
          {guests.map((guest) => (
            <tr key={guest.booking_id}>
              <td>
                <Two line={guest.company}>{guest.name}</Two>
              </td>
              <td>{guest.room}</td>
              <td>{leaves(guest)}</td>
              <td className={isOrange(guest) ? "!bg-tint-new" : ""}>
                <WhatsAppCell guest={guest} />
              </td>
            </tr>
          ))}
        </tbody>
      </Box>
      <Cards>
        {guests.map((guest) => (
          <Card key={guest.booking_id} guest={guest} about="" right={`Room ${guest.room}`} below={<>Check-out<br />{leaves(guest)}</>}>
            <Strip isOrange={isOrange(guest)}>
              <WhatsAppCell guest={guest} />
            </Strip>
          </Card>
        ))}
      </Cards>
    </>
  );
}
