"use client";
import { deleteDriver } from "@/app/actions/api";
import type { OpenTrips } from "@/app/actions/movement";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import TripWarning from "./TripWarning";
import { Cancel, WarningRounded } from "@mui/icons-material";
import { Avatar, Badge, Button, DialogActions, DialogTitle, Divider, Modal, ModalDialog, Typography } from "@mui/joy";
import React, { useEffect, useState } from "react";

type PropsType = {
  name: string;
  status: string;
  token: string;
  open: OpenTrips;
  onDeleted: () => void;
  onError: () => void;
};

const Driver: React.FC<PropsType> = ({ name, status, token, open, onDeleted, onError }) => {
  const [del, setDel] = useState(false);
  const [loading, setLoading] = useState(false)

  // What the staff member is warned about. The server refuses if there are more trips by then.
  const [warned, setWarned] = useState(open);
  useEffect(() => setWarned(open), [open]);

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
    <div className="font-semibold  gap-y-2 relative w-[100px] flex flex-col cursor-pointer items-center  ">
      <Badge
        color="warning"
        size="lg"
        sx={{
          "& .MuiBadge-badge": {
            backgroundColor: status === "green" ? "#079c34" : status === "red" ? "#f01717" : "#fa9a6e",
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
          sx={{
            width: "80px",
            height: "80px",
            fontSize: "2rem",
          }}
        />
      </Badge>
      <Typography textAlign="center">{name}</Typography>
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
