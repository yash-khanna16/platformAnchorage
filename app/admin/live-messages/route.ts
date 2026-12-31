// The messages to guests, and the small steps around a trip that belong to them.
import { NextRequest } from "next/server";
import { askServer, say } from "@/app/lib/staff/askServer";

export const dynamic = "force-dynamic";

const READ = {
  waiting: "admin/messages/fetchWaiting",
  number: "admin/messages/checkNumber",
  arrivals: "admin/messages/fetchArrivals",
  guest: "admin/messages/fetchGuest",
  message: "admin/messages/fetchMessage",
  texts: "admin/messages/fetchTexts",
  choices: "movement/fetchChoices",
  places: "movement/fetchPlaces",
} as const;
const CHANGE = {
  send: "admin/messages/send",
  by_hand: "admin/messages/noteByHand",
  arrived: "admin/messages/arrived",
  photo: "admin/messages/askForPhoto",
  number: "admin/messages/saveNumber",
  quiet: "admin/messages/quiet",
  try: "admin/messages/tryText",
  save: "admin/messages/saveText",
  switch: "admin/messages/switchText",
  delete: "admin/messages/deleteText",
  setting: "admin/messages/changeSetting",
  driver: "movement/chooseDriver",
  driver_phone: "movement/saveDriverPhone",
} as const;

// ?what=guest&booking_id=...: the rest goes to the server as it is, which checks it.
export async function GET(request: NextRequest) {
  const { what, ...rest } = Object.fromEntries(request.nextUrl.searchParams);
  if (!Object.hasOwn(READ, what ?? "")) return say(400, "What do you want to see?");
  return askServer(`${READ[what as keyof typeof READ]}?${new URLSearchParams(rest)}`);
}

// { step, ... }, in the same way.
export async function POST(request: NextRequest) {
  const { step, ...body } = await request.json().catch(() => ({}));
  if (!Object.hasOwn(CHANGE, step ?? "")) return say(400, "That is not something the messages can do.");
  return askServer(CHANGE[step as keyof typeof CHANGE], body);
}
