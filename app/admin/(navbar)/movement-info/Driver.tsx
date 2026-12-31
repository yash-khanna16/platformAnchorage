"use client";
import { deleteDriver } from "@/app/actions/api";
import type { DriverType, OpenTrips } from "@/app/actions/movement";
import { useMessages } from "@/app/components/messages/MessagesProvider";
import { NumberWindow } from "@/app/components/messages/NumberWindow";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import TripWarning from "./TripWarning";
import { Cancel, WarningRounded } from "@mui/icons-material";
import { Avatar, Badge, Button, DialogActions, DialogTitle, Divider, Modal, ModalDialog } from "@mui/joy";
import React, { useEffect, useState } from "react";

type PropsType = {
  driver: DriverType;
  token: string;
  onDeleted: () => void;
  onError: () => void;
};

const Driver: React.FC<PropsType> = ({ driver, token, onDeleted, onError }) => {
  const { name, status, number, phone } = driver;
  const { show } = useMessages();
  const changeNumber = () =>
    show(<NumberWindow title={name} hint="Guests get it with the driver details." driver={name} number={number ?? phone ?? ""} />);
  const [del, setDel] = useState(false);
  const [loading, setLoading] = useState(false)

  // What the staff member is warned about. The server refuses if there are more trips by then.
  const [warned, setWarned] = useState<OpenTrips>(driver);
  useEffect(() => setWarned(driver), [driver]);

  async function handleDelete() {
    if (sayViewOnly()) return;
    setLoading(true);
    try {
      const res = await deleteDriver(token, name, warned.trips ?? 0);
      if (res.trips) {
        setWarned({ trips: res.trips, next_trip: res.next_trip });
      } else if (res.message === "Driver deleted successfully!") {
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
    <div className="font-semibold gap-y-2 relative w-[128px] max-md:w-[116px] flex flex-col cursor-pointer items-center">
      <Badge
        color="warning"
        size="lg"
        sx={{
          "& .MuiBadge-badge": {
            backgroundColor: status === 1 ? "#079c34" : "#f01717",
            color: "#ffffff",
            width: "20px",
            height: "20px",
            fontSize: "1rem",
          },
        }}
        badgeInset="10px 20px 0 0"
      >
        <div
          onClick={(event) => {
            event.stopPropagation();
            setDel(true);
          }}
          className="absolute -right-[0px] rounded-full z-20 -bottom-[10px]  text-red-400 scale-[80%] hover:bg-red-50 p-2 "
        >
          <Cancel />
        </div>
        <Avatar
          onClick={changeNumber}
          sx={{
            width: "80px",
            height: "80px",
            fontSize: "2rem",
          }}
        />
      </Badge>
      <button type="button" aria-label={`Phone number of ${name}`} className="max-w-full max-md:min-h-[44px]" onClick={changeNumber}>
        <span className="block break-words leading-[22px]">{name}</span>
        {number ? <span className="block text-sm font-normal text-gray-600">{number}</span> : <span className="block text-sm text-waiting">Add number</span>}
      </button>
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
            Are you sure you want to delete driver <strong>{name}</strong>?
          </div>
          <TripWarning what="driver" open={warned} />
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

export default Driver;
