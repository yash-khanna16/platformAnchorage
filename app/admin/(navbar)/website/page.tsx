"use client";
import { InsertLink } from "@mui/icons-material";
import { Button, Snackbar, Tab, TabList, TabPanel, Tabs } from "@mui/joy";
import React, { useEffect, useState } from "react";
import { useAnswer, Waiting } from "@/app/components/useAnswer";
import { fetchCompanies, fetchCustomers, fetchWebsiteBookings, fetchWebsiteSettings } from "@/app/lib/website";
import SnowText from "@/app/snow/SnowText";
import Bookings from "./Bookings";
import Companies from "./Companies";
import Customers from "./Customers";
import Settings from "./Settings";
import ShareDialog from "./ShareDialog";

export default function Website() {
  const bookings = useAnswer(fetchWebsiteBookings);
  const customers = useAnswer(fetchCustomers);
  const settings = useAnswer(fetchWebsiteSettings);
  const companies = useAnswer(fetchCompanies);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");

  // Guests book while this page is open.
  const loadBookings = bookings.load;
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === "visible") loadBookings();
    };
    const everyMinute = setInterval(look, 60 * 1000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(everyMinute);
      document.removeEventListener("visibilitychange", look);
    };
  }, [loadBookings]);

  return (
    // Room at the end on the phone: a message at the bottom must not cover the Save button.
    <div className="m-10 max-xl:mx-5 max-md:mx-4 max-md:my-5 max-md:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 min-h-[44px]">
        <h1 className="font-semibold text-slate-800 text-3xl max-md:text-[28px]"><SnowText>Website</SnowText></h1>
        <Button
          variant="outlined"
          color="neutral"
          startDecorator={<InsertLink />}
          className="max-md:min-h-[44px]"
          disabled={!settings.data}
          onClick={() => setSharing(true)}
        >
          Share a booking link
        </Button>
      </div>

      <Tabs defaultValue="bookings" className="mt-5 max-md:mt-3" sx={{ bgcolor: "transparent" }}>
        <TabList
          sx={{
            "& [role=tab]": { minHeight: 44, fontWeight: 600, color: "text.tertiary" },
            "@media (max-width: 767px)": { "& [role=tab]": { px: "6px", fontSize: 15 } },
            "& [role=tab][aria-selected=true]": { color: "primary.plainColor", bgcolor: "transparent" },
          }}
        >
          <Tab value="bookings">Bookings</Tab>
          {/* Four names in a row need shorter ones on the phone. */}
          <Tab value="customers">
            <span className="max-md:hidden">Potential customers</span>
            <span className="md:hidden">Customers</span>
          </Tab>
          <Tab value="rooms">
            <span className="max-md:hidden">Rooms and prices</span>
            <span className="md:hidden">Rooms</span>
          </Tab>
          <Tab value="companies">Companies</Tab>
        </TabList>
        <TabPanel value="bookings" sx={{ p: 0 }}>
          {bookings.data ? (
            <Bookings
              bookings={bookings.data}
              onCancelled={(left, code) => {
                bookings.setData(left);
                setMessage(`${code} cancelled`);
              }}
            />
          ) : (
            <Waiting failed={bookings.failed} text="The bookings could not be loaded." again={bookings.load} />
          )}
        </TabPanel>
        <TabPanel value="customers" sx={{ p: 0 }}>
          {customers.data ? (
            <Customers customers={customers.data} onChange={customers.setData} say={setMessage} />
          ) : (
            <Waiting failed={customers.failed} text="The potential customers could not be loaded." again={customers.load} />
          )}
        </TabPanel>
        {/* Stays while the bookings are open, so that nothing half typed is lost. */}
        <TabPanel value="rooms" keepMounted sx={{ p: 0 }}>
          {settings.data ? (
            <Settings settings={settings.data} onChange={settings.setData} say={setMessage} />
          ) : (
            <Waiting failed={settings.failed} text="The rooms and prices could not be loaded." again={settings.load} />
          )}
        </TabPanel>
        <TabPanel value="companies" sx={{ p: 0 }}>
          {companies.data ? (
            <Companies companies={companies.data} onChange={companies.setData} say={setMessage} />
          ) : (
            <Waiting failed={companies.failed} text="The companies could not be loaded." again={companies.load} />
          )}
        </TabPanel>
      </Tabs>

      {sharing && settings.data && <ShareDialog {...settings.data.links} onClose={() => setSharing(false)} />}
      {/* In the middle: on the right it would cover the Save button. */}
      <Snackbar open={message !== ""} autoHideDuration={4000} color="success" anchorOrigin={{ vertical: "bottom", horizontal: "center" }} onClose={() => setMessage("")}>
        {message}
      </Snackbar>
    </div>
  );
}
