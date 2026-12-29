"use client";
import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Logout } from "@mui/icons-material";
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
import { deleteAuthAdmin, getAuthAdmin } from "../actions/cookie";
import { parseJwt } from "../actions/utils";
import logo from "../assets/anchorage_logo1.png";
import logoDark from "../assets/anchorage_logo_dark.png";
import OrdersBadge from "../components/orders/OrdersBadge";
import LowRatingsBadge from "../components/feedbacks/LowRatingsBadge";
import Link from "next/link";
import ThemeSwitch from "../theme/ThemeSwitch";

const Logo = () => (
  <>
    <img src={logo.src} alt="logo" className="h-10 dark:hidden" />
    <img src={logoDark.src} alt="logo" className="hidden h-10 dark:block" />
  </>
);

function Navbar() {
  const [token, setToken] = useState("");
  const [admin, setAdmin] = useState(false);

  const router = useRouter();
  const params = usePathname();

  const path = (params as string).split("/")[2];

  async function handleLogout() {
    await deleteAuthAdmin();
    router.push("/");
  }

  useEffect(() => {
    getAuthAdmin().then((auth) => {
      if (auth) setToken(auth.value);
    });
  }, []);

  useEffect(() => {
    const getAdmin = async () => {
      const payload = await parseJwt(token);
      if (payload.role === "superadmin") {
        setAdmin(true);
      }
    };
    if (token) {
      getAdmin();
    }
  }, [token]);

  const options = [
    { icon: searchIcon, route: "search-guests", value: "Search Reservations" },
    { icon: addNewBooking, route: "add-booking", value: "Add Booking" },
    { icon: calenderIcon, route: "manage-rooms", value: "Manage Rooms" },
    { icon: mealIcon, route: "manage-meals", value: "Manage Meals" },
    { icon: addMovementIcon, route: "add-movement", value: "Add Movement" },
    { icon: table, route: "manage-movement", value: "Manage Movement" },
    { icon: cabIcon, route: "movement-info", value: "Movement Info" },
    { icon: analyticsIcon, route: "analytics", value: "Analytics" },
    { icon: tableIcon, route: "master-table", value: "Master Table" },
    { icon: addPersonIcon, route: "add-guest", value: "Add Guest" },
    { icon: foodIcon, route: "orders", value: "Orders" },
    { icon: manageItems, route: "manage-items", value: "Manage Items" },
    { icon: clockIcon, route: "ordering", value: "Ordering" },
    { icon: couponIcon, route: "coupons", value: "Coupons" },
    { icon: mailIcon, route: "emails", value: "Emails" },
    { icon: searchIcon, route: "check-logs", value: "Check Logs" },
    { icon: feedbackIcon, route: "feedbacks", value: "Feedbacks" },
    { icon: auditLogs, route: "audit-logs", value: "Audit Logs" },
  ];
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
    <div className="fixed overflow-scroll bg-white z-50 flex flex-col items-center space-y-5 top-0 left-0 h-screen w-80 max-xl:w-60 border px-10 py-5 max-lg:px-3 max-xl:px-3 max-lg:h-20 max-lg:w-screen max-lg:flex-row max-lg:py-3 max-lg:space-y-1 max-lg:justify-between">
      <div className="flex items-center font-medium text-xl max-lg:w-full">
        <Logo />
        <span className="ml-3 max-lg:text-lg">Anchorage Admin</span>
      </div>
      <div className="text-sm space-y-2 w-full px-2 max-lg:hidden">
        {options.map((option, index) => {
          if (option.value === "Analytics" && !admin) {
            return null;
          }
          return (
            <Link
            href={`/admin/${option.route}`}
              key={index}
              onClick={() => {
                router.push(`/admin/${option.route}`);
              }}
              className={`flex space-x-3 font-medium rounded-xl ${
                option.route === path ? "bg-picked" : ""
              } cursor-pointer items-center px-3  py-2 max-lg:hidden`}
            >
              {option.icon}
              <div className="flex space-x-3  items-center">
                <div>{option.value}</div>{" "}
                {option.value === "Orders" && <OrdersBadge />}
                {option.value === "Feedbacks" && <LowRatingsBadge />}
              </div>
            </Link>
          );
        })}
        <div className="flex items-center justify-between max-lg:hidden">
          <div
            onClick={handleLogout}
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
        </button>
      </div>
      <Drawer size="md" variant="outlined" open={open} onClose={toggleDrawer(false)}>
        <div className="p-2">
          <div className="flex items-center my-3 font-medium text-xl max-lg:flex max-lg:items-center">
            <Logo />
            <span className="ml-3">Anchorage Admin</span>
          </div>
          <div className="text-sm space-y-3 mt-10">
            {options.map((option, index) => {
              if (option.value === "Analytics" && !admin) {
                return null;
              }
              return (
                <div
                  key={index}
                  onClick={() => {
                    router.push(`/admin/${option.route}`);
                    setOpen(false);
                  }}
                  className={`flex space-x-3 font-medium rounded-xl ${
                    option.route === path ? "bg-picked" : ""
                  } cursor-pointer items-center px-3 py-2 `}
                >
                  {option.icon}
                  <div>{option.value}</div>
                  {option.value === "Orders" && <OrdersBadge />}
                  {option.value === "Feedbacks" && <LowRatingsBadge />}
                </div>
              );
            })}
            <div
              onClick={handleLogout}
              className="flex space-x-3 font-medium rounded-xl text-red-600 cursor-pointer items-center px-3 py-2 "
            >
              <Logout />
              <div>Logout</div>
            </div>
          </div>
        </div>
      </Drawer>
    </div>
  );
}

export default Navbar;
