import React from "react";
import type { ArrivalsDay } from "@/app/lib/messages";
import { NOTE } from "./NumberNote";

const TROUBLE = {
  balance: "The balance at WhatsApp is used up, so nothing goes out by itself. Please top it up at Meta.",
  connection: "The connection to WhatsApp does not work right now. Until it does, please send with “Change in WhatsApp”.",
};

// Why nothing goes out through the connected number.
export default function TroubleNote({ trouble }: Pick<ArrivalsDay, "trouble">) {
  return trouble && <div className={`${NOTE} mt-4`}>{TROUBLE[trouble]}</div>;
}
