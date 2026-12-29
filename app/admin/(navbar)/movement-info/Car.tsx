"use client";
import { AccessTime, Cancel, WarningRounded } from "@mui/icons-material";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import car from "@/app/assets/car-white.webp";
import { roadIcon } from "@/assets/icons";
import { Button, DialogActions, DialogTitle, Divider, Modal, ModalDialog } from "@mui/joy";
import { deleteCar } from "@/app/actions/api";
import type { OpenTrips } from "@/app/actions/movement";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import TripWarning from "./TripWarning";

type PropsType = {
  name: string;
  distance: string;
  time: string;
  number: string;
  status: number;
  token: string;
  open: OpenTrips;
  onDeleted: () => void;
  onError: () => void;
};

const Car: React.FC<PropsType> = ({ name, distance, status, time, number, token, open, onDeleted, onError }) => {
  const [del, setDel] = useState(false);
  const [loading, setLoading] = useState(false);
  // What the staff member is warned about. The server refuses if there are more trips by then.
  const [warned, setWarned] = useState(open);
  useEffect(() => setWarned(open), [open]);

  async function handleDelete() {
    if (sayViewOnly()) return;
    setLoading(true);
    try {
      const res = await deleteCar(token, number, warned.trips ?? 0);
      if (res.trips) {
        setWarned({ trips: res.trips, next_trip: res.next_trip });
      } else if (res.message === "Car deleted successfully!") {
        setDel(false);
        onDeleted();
      } else {
        throw new Error(res.message);
      }
    } catch (error) {
      setDel(false);
      onError();
    }
    setLoading(false);
  }
  return (
    <div className="p-4 cursor-pointer relative shadow-md rounded-3xl bg-white border w-[300px]">
      <div
        onClick={(event) => {
          event.stopPropagation();
          setDel(true);
        }}
        className="absolute -right-[15px] rounded-full z-20 -top-[15px] text-slate-400 scale-[70%] hover:bg-red-50 p-2 "
      >
        <Cancel />
      </div>
      <div className="flex items-center justify-between">
        <div className=" flex flex-col justify-evenly gap-5 font-bold">
          <div >
            {status === 1 ? (
              <span className="text-free text-sm">Available</span>
            ) : (
              <span className="text-taken text-sm">Booked</span>
            )}
          </div>
          <div>{name}</div>
        </div>
        <Image width={140} height={140} src={car.src} alt="car" />
      </div>
      <div className="flex gap-x-5 mt-3">
        <div className="text-sm px-2 py-1 bg-plate rounded-3xl w-fit font-semibold flex gap-x-2 items-center text-slate-600">
          {/* <div>{roadIcon}</div> */}
          <div>{number}</div>
        </div>
        {/* <div className="text-sm px-2 py-1 bg-plate rounded-3xl w-fit font-semibold flex gap-x-1 items-center text-slate-600">
          <div>
            <AccessTime className="scale-[85%]" />
          </div>
          <div>{time}</div>
        </div> */}
      </div>
      <Modal
        open={del}
        onClose={() => {
          setDel(false);
        }}
      >
        <ModalDialog variant="outlined" size="md">
          <DialogTitle>
            <WarningRounded />
            Confirmation
          </DialogTitle>
          <Divider />
          <div>
            Are you sure you want to delete car{" "}
            <strong>
              {" "}
              {name}, {number}{" "}
            </strong>{" "}
            ?
          </div>
          <TripWarning what="car" open={warned} />
          <DialogActions>
            <Button variant="solid" color="danger" loading={loading} onClick={handleDelete}>
              Confirm
            </Button>
            <Button variant="plain" color="neutral" onClick={() => setDel(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </div>
  );
};

export default Car;
