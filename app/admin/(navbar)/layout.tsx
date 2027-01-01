import React from "react";
import Navbar from "../Navbar";
import { MealNewsProvider } from "@/app/components/meals/MealNewsProvider";
import { MessagesProvider } from "@/app/components/messages/MessagesProvider";
import { LiveOrdersProvider } from "@/app/components/orders/LiveOrdersProvider";
import LinkTrouble from "@/app/components/orders/LinkTrouble";
import { OpeningProvider } from "@/app/components/Opening";
import OrderAlerts from "@/app/components/orders/OrderAlerts";
import AccessWatcher from "@/app/components/staff/AccessWatcher";
import ViewOnlyNote from "@/app/components/staff/ViewOnlyNote";
import StaffWeather from "@/app/weather/StaffWeather";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <LiveOrdersProvider>
      <AccessWatcher />
      <OpeningProvider>
        <MessagesProvider>
          <section className="max-lg:flex max-lg:flex-col">
            <Navbar />
            <div className="ml-80 max-xl:ml-60 max-lg:mt-20 max-lg:ml-0">
              <LinkTrouble />
              {children}
            </div>
          </section>
          <StaffWeather spacer />
          <MealNewsProvider>
            <OrderAlerts />
          </MealNewsProvider>
        </MessagesProvider>
        <ViewOnlyNote />
      </OpeningProvider>
    </LiveOrdersProvider>
  );
}
