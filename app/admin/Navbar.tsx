"use client";
import SnowText, { SnowLedge } from "@/app/snow/SnowText";
import StaffSnow from "@/app/snow/StaffSnow";
import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { FlightLand, Language, Logout, ManageAccounts, Sms } from "@mui/icons-material";
import Drawer from "@mui/joy/Drawer";
import {
  addNewBooking,
  addPersonIcon,
  analyticsIcon,
  cabIcon,
  calenderIcon,
  mailIcon,
  searchIcon,
  addMovementIcon,
  table,
  mealIcon,
  tableIcon,
  auditLogs,
  foodIcon,
  manageItems,
  feedbackIcon,
  couponIcon,
  clockIcon,
} from "../../assets/icons";
import { deleteAuthAdmin } from "../actions/cookie";
import { PAGES, Route } from "../lib/staff/access";
import { stopAsking } from "../lib/staff/useAccess";
import Logo from "../components/Logo";
import OrdersBadge from "../components/orders/OrdersBadge";
import LowRatingsBadge from "../components/feedbacks/LowRatingsBadge";
import WaitingBadge, { WaitingDot } from "../components/messages/WaitingBadge";
import Link from "next/link";
import ThemeSwitch from "../theme/ThemeSwitch";
import { useOpening } from "../components/Opening";
import { Button, DialogActions, DialogContent, DialogTitle, Modal, ModalDialog } from "@mui/joy";

const icons: Record<Route, React.ReactNode> = {
  "search-guests": searchIcon,
  arrivals: <FlightLand sx={{ fontSize: 22 }} />,
  "add-booking": addNewBooking,
  "manage-rooms": calenderIcon,
  website: <Language sx={{ fontSize: 22 }} />,
  "manage-meals": mealIcon,
  "add-movement": addMovementIcon,
  "manage-movement": table,
  "movement-info": cabIcon,
  analytics: analyticsIcon,
  "master-table": tableIcon,
  "add-guest": addPersonIcon,
  orders: foodIcon,
  "manage-items": manageItems,
  ordering: clockIcon,
  coupons: couponIcon,
  messages: <Sms sx={{ fontSize: 22 }} />,
  emails: mailIcon,
  "check-logs": searchIcon,
  feedbacks: feedbackIcon,
  "audit-logs": auditLogs,
  "manage-staff": <ManageAccounts sx={{ fontSize: 22 }} />,
};

// Stands under the name for somebody who only looks.
const ViewOnly = () => (
  <span data-needs="view" className="mt-0.5 block w-fit rounded-full border border-gray-300 px-2 py-px text-xs font-medium text-gray-600">
    View only
  </span>
);

function Navbar() {
  const params = usePathname();

  const { open: openPage, address } = useOpening();
  // The page that is on its way is already the picked one.
  const path = (address ?? (params as string)).split("/")[2];
  const [askLogout, setAskLogout] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);

  async function handleLogout() {
    setLeaving(true);
    setLogoutFailed(false);
    stopAsking();
    try {
      await deleteAuthAdmin();
      // A full page load, so that nothing of this person stays in the browser's memory.
      window.location.assign("/admin/login");
    } catch {
      setLeaving(false);
      setLogoutFailed(true);
    }
  }

  const [open, setOpen] = React.useState(false);

  const toggleDrawer = (inOpen: boolean) => (event: React.KeyboardEvent | React.MouseEvent) => {
    if (
      event.type === "keydown" &&
      ((event as React.KeyboardEvent).key === "Tab" || (event as React.KeyboardEvent).key === "Shift")
    ) {
      return;
    }

    setOpen(inOpen);
  };

  return (
    <div data-snow-low="12" className="fixed overflow-scroll bg-white z-50 flex flex-col items-center space-y-5 top-0 left-0 h-screen w-80 max-xl:w-60 border px-10 py-5 max-lg:px-3 max-xl:px-3 max-lg:h-20 max-lg:w-screen max-lg:flex-row max-lg:py-3 max-lg:space-y-1 max-lg:justify-between">
      <div className="flex items-center font-medium text-xl max-lg:w-full">
        <Logo className="h-10" />
        <span className="ml-3 max-lg:text-lg"><SnowText>Anchorage Admin</SnowText><ViewOnly /></span>
      </div>
      {/* On a low window the entries move together, so that the last ones stay in view. Each needs 38 px. */}
      <div
        className="flex flex-col text-sm w-full px-2 max-lg:hidden"
        style={{ gap: `clamp(0px, calc((100vh - ${100 + PAGES.length * 38}px) / ${PAGES.length}), 8px)` }}
      >
        {PAGES.map(({ route, name, needs }) => (
          <Link
            href={`/admin/${route}`}
            key={route}
            data-needs={needs}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // a new tab or window
              event.preventDefault();
              openPage(`/admin/${route}`, name);
            }}
            className={`flex space-x-3 font-medium rounded-xl ${
              route === path ? "bg-picked" : ""
            } cursor-pointer items-center px-3  py-2 max-lg:hidden`}
          >
            {icons[route]}
            <div className="flex space-x-3  items-center">
              <div>{name}</div>{" "}
              {route === "arrivals" && <WaitingBadge />}
              {route === "orders" && <OrdersBadge />}
              {route === "feedbacks" && <LowRatingsBadge />}
            </div>
          </Link>
        ))}
        <div className="flex items-center justify-between max-lg:hidden">
          <div
            onClick={() => setAskLogout(true)}
            className="flex flex-1 space-x-3 font-medium rounded-xl text-red-600 cursor-pointer items-center px-3 py-2"
          >
            <Logout />
            <div>Logout</div>
          </div>
          <ThemeSwitch />
        </div>
      </div>
      <div className="hidden max-lg:flex pr-4">
        <ThemeSwitch />
      </div>
      <div className="hidden max-lg:flex w-10 items-center justify-center">
        <button className="relative -top-1 right-2 w-10 h-10" onClick={toggleDrawer(true)} aria-label="Menu">
          <div
            className={`absolute top-1/2 left-1/2 w-8 h-1 bg-black transition-transform duration-300 ease-in-out ${
              open ? "rotate-45" : "-translate-y-2"
            } transform origin-center`}
          ></div>
          <div
            className={`absolute top-1/2 left-1/2 w-8 h-1 bg-black transition-opacity duration-300 ease-in-out ${
              open ? "opacity-0" : ""
            }`}
          ></div>
          <div
            className={`absolute top-1/2 left-1/2 w-8 h-1 bg-black transition-transform duration-300 ease-in-out ${
              open ? "-rotate-45" : "translate-y-2"
            } transform origin-center`}
          ></div>
          <WaitingDot />
        </button>
      </div>
      <Drawer size="md" variant="outlined" open={open} onClose={toggleDrawer(false)}>
        <div className="min-h-0 flex-1 overflow-auto p-2 pb-8">
          <div className="flex items-center my-3 font-medium text-xl max-lg:flex max-lg:items-center">
            <Logo className="h-10" />
            <span className="ml-3"><SnowText>Anchorage Admin</SnowText><ViewOnly /></span>
          </div>
          <div className="text-sm space-y-3 mt-10">
            {PAGES.map(({ route, name, needs }) => (
              <div
                key={route}
                data-needs={needs}
                onClick={() => {
                  openPage(`/admin/${route}`, name);
                  setOpen(false);
                }}
                className={`flex space-x-3 font-medium rounded-xl ${
                  route === path ? "bg-picked" : ""
                } cursor-pointer items-center px-3 py-2 `}
              >
                {icons[route]}
                <div>{name}</div>
                {route === "arrivals" && <WaitingBadge />}
                {route === "orders" && <OrdersBadge />}
                {route === "feedbacks" && <LowRatingsBadge />}
              </div>
            ))}
            <div
              onClick={() => {
                setOpen(false);
                setAskLogout(true);
              }}
              className="flex space-x-3 font-medium rounded-xl text-red-600 cursor-pointer items-center px-3 py-2 "
            >
              <Logout />
              <div>Logout</div>
            </div>
          </div>
        </div>
        {open && <StaffSnow menu />}
      </Drawer>
      <SnowLedge className="lg:!hidden" />
      <Modal open={askLogout} onClose={() => !leaving && setAskLogout(false)}>
        <ModalDialog variant="outlined" size="md">
          <DialogTitle>Log out?</DialogTitle>
          {logoutFailed && <DialogContent>That did not work. Please try again.</DialogContent>}
          <DialogActions>
            <Button variant="solid" color="danger" loading={leaving} onClick={handleLogout}>
              Log out
            </Button>
            <Button variant="plain" color="neutral" disabled={leaving} onClick={() => setAskLogout(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </div>
  );
}

export default Navbar;
