"use client";
import { Add, Search } from "@mui/icons-material";
import { Button, Chip, FormControl, FormLabel, Input, Option, Select, Table } from "@mui/joy";
import dayjs from "dayjs";
import React, { useState } from "react";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { Customer, CustomerState, moveCustomer, stopCustomer } from "@/app/lib/website";
import Confirm from "../manage-staff/Confirm";
import Choice from "./Choice";
import CustomerForm from "./CustomerForm";
import { dayText, daysText, phoneText } from "./words";

const KINDS = {
  offers: { one: "Offers", all: "Offers", color: "success", act: "Stop offers" },
  company: { one: "Company", all: "Companies", color: "primary", act: "Remove" },
  demo: { one: "Demo", all: "Demos", color: "warning", act: "Remove" },
} as const;
type Kind = Customer["kind"];
const STATES: Record<CustomerState, string> = { new: "New", called: "Called", offered: "Offer sent", won: "Won", lost: "Lost" };
const REASONS = ["Too expensive", "No room free", "Went elsewhere", "No answer"];
const foundText = ({ found }: Customer) => found ?? "Not known";

const PLAIN = /[\s-]/g; // so that "98765 43210" and "9876543210" are the same
const has = ({ name, company, phone, email }: Customer, text: string) =>
  [name, company ?? "", phone ?? "", email ?? ""].some((part) => part.toLowerCase().includes(text.toLowerCase().trim()) || part.replace(PLAIN, "").includes(text.replace(PLAIN, "") || "\n"));

type Props = { customers: Customer[]; onChange: (left: Customer[]) => void; say: (message: string) => void };

export default function Customers({ customers, onChange, say }: Props) {
  const [only, setOnly] = useState<Kind | null>(null);
  const [text, setText] = useState("");
  const [found, setFound] = useState("");
  const [toStop, setToStop] = useState<Customer | null>(null);
  const [toLose, setToLose] = useState<Customer | null>(null);
  const [adding, setAdding] = useState(false);

  const addButton = (
    <Button variant="outlined" color="neutral" startDecorator={<Add />} className="max-md:min-h-[44px]" onClick={() => setAdding(true)}>
      Add
    </Button>
  );
  const form = adding && (
    <CustomerForm
      onClose={() => setAdding(false)}
      onSaved={(left, message) => {
        onChange(left);
        say(message);
        setAdding(false);
      }}
    />
  );

  if (customers.length === 0) {
    return (
      <div className="mt-5 border rounded-2xl px-6 py-12 text-center">
        <h2 className="text-lg font-semibold text-slate-800">Nobody yet</h2>
        <p className="mt-1 mb-4 text-sm text-gray-600 text-balance">Here you find guests who agreed to offers, companies that asked for a rate and guest houses that asked for a demo.</p>
        {addButton}
        {form}
      </div>
    );
  }

  const sources = Array.from(new Set(customers.map(foundText))).sort();
  const shown = customers.filter((one) => (!only || one.kind === only) && (!found || foundText(one) === found) && (!text.trim() || has(one, text)));
  const move = async (one: Customer, state: CustomerState, reason?: string) => {
    const answer = await moveCustomer(one.id, state, reason);
    if (!answer.ok) return answer.message ?? "Not changed. Check the internet and try again.";
    onChange(answer.data);
  };
  const pick = async (one: Customer, state: CustomerState | null) => {
    if (!state || state === one.state || sayViewOnly()) return;
    if (state === "lost") return setToLose(one);
    const trouble = await move(one, state);
    if (trouble) say(trouble);
  };
  const chip = (on: boolean) => `rounded-full border px-4 max-md:px-3 py-2 max-md:min-h-[44px] text-sm font-medium ${on ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 bg-white text-gray-700"}`;
  const stopButton = (one: Customer) => (
    <Button variant="plain" color="danger" aria-label={`${KINDS[one.kind].act}: ${one.name}`} className="min-h-[44px]" sx={{ px: 1, mx: -1, whiteSpace: "nowrap" }} onClick={() => setToStop(one)}>
      {KINDS[one.kind].act}
    </Button>
  );

  // How far we are with a company or a demo. A guest who gets offers has no such steps.
  const stateOf = (one: Customer) =>
    one.state && (
      <>
        <Select
          value={one.state}
          color={one.state === "won" ? "success" : one.state === "new" ? "primary" : "neutral"}
          slotProps={{ button: { "aria-label": `State: ${one.name}` } }}
          sx={{ width: 136, minHeight: 40, fontSize: 14, fontWeight: 500 }}
          className="max-md:min-h-[44px]"
          onChange={(_, state) => pick(one, state)}
        >
          {(Object.keys(STATES) as CustomerState[]).map((state) => (
            <Option key={state} value={state}>
              {STATES[state]}
            </Option>
          ))}
        </Select>
        {one.state === "lost" && one.reason && <div className="mt-1 text-gray-600">{one.reason}</div>}
      </>
    );

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {(Object.keys(KINDS) as Kind[]).map((kind) => (
          <button key={kind} type="button" aria-pressed={only === kind} className={chip(only === kind)} onClick={() => setOnly(only === kind ? null : kind)}>
            {KINDS[kind].all} ({customers.filter((one) => one.kind === kind).length})
          </button>
        ))}
        <Input
          className="md:ml-auto w-full md:w-[250px] max-md:order-first max-md:mb-1"
          sx={{ minHeight: 42 }}
          startDecorator={<Search />}
          placeholder="Name, phone or email"
          slotProps={{ input: { "aria-label": "Search", type: "search" } }}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Select value={found} slotProps={{ button: { "aria-label": "Where they found us" } }} sx={{ minHeight: 42 }} className="max-md:grow max-md:min-w-[60%] max-md:min-h-[44px] md:w-[172px]" onChange={(_, picked) => setFound(picked ?? "")}>
          <Option value="">Found us: all</Option>
          {sources.map((source) => (
            <Option key={source} value={source}>
              {source}
            </Option>
          ))}
        </Select>
        {addButton}
      </div>

      {shown.length === 0 && <p className="mt-10 text-center text-gray-600">Nobody found.</p>}

      {shown.length > 0 && (
        <div className="mt-4 border rounded-lg overflow-hidden max-[1339px]:hidden">
          <Table sx={{ "& th, & td": { px: "12px" }, "& tr > :first-child": { pl: "16px" }, "& thead th": { height: 48 }, "& tbody td": { height: 60 }, "& tbody tr:last-child > *": { borderBottom: 0 } }}>
            <thead>
              <tr>
                <th className="w-[19%]">Name</th>
                <th className="w-[23%]">Contact</th>
                <th>Details</th>
                <th className="w-[128px]">Found us</th>
                <th className="w-[156px]">State</th>
                <th className="w-[108px]">
                  <span className="sr-only">Stop</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((one) => (
                <tr key={one.id}>
                  <td className="break-words">
                    <Who {...one} />
                  </td>
                  <td className="break-words">
                    <Contact {...one} />
                  </td>
                  <td className="break-words">
                    <What {...one} />
                    <div className="mt-1">
                      <About {...one} />
                    </div>
                  </td>
                  <td>
                    {foundText(one)}
                    <div className="text-gray-600 whitespace-nowrap">{dayText(one.since)}</div>
                  </td>
                  <td>{stateOf(one)}</td>
                  <td>{stopButton(one)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      <ul className="min-[1340px]:hidden mt-4 grid gap-3 md:grid-cols-2">
        {shown.map((one) => (
          <li key={one.id} className="bg-white border rounded-2xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 break-words">
                <Who {...one} />
              </div>
              <What {...one} />
            </div>
            <div className="mt-2 break-words">
              <Contact {...one} />
            </div>
            <div className="mt-2 break-words">
              <About {...one} />
            </div>
            <div className="mt-2 text-sm text-gray-600">
              {foundText(one)}, {dayText(one.since)}
            </div>
            <div className={`mt-2 flex items-center gap-3 ${one.state ? "justify-between" : "-mb-2"}`}>
              {one.state && <div>{stateOf(one)}</div>}
              {stopButton(one)}
            </div>
          </li>
        ))}
      </ul>

      {form}
      {toLose && (
        <Lost
          name={toLose.name}
          onClose={() => setToLose(null)}
          onSave={async (reason) => {
            const trouble = await move(toLose, "lost", reason);
            if (!trouble) setToLose(null);
            return trouble;
          }}
        />
      )}
      {toStop && (
        <Confirm
          danger
          yes={KINDS[toStop.kind].act}
          onClose={() => setToStop(null)}
          onYes={async () => {
            const answer = await stopCustomer(toStop.id);
            if (!answer.ok) return answer.message ?? "Not changed. Check the internet and try again.";
            onChange(answer.data);
            say(toStop.kind === "offers" ? `No more offers for ${toStop.name}` : "Removed");
            setToStop(null);
          }}
        >
          {toStop.agreed ? (
            <>
              <p>
                Stop offers for <b>{toStop.name}</b>?
              </p>
              <p className="mt-2 text-sm text-gray-600">They get no more offers and leave this list.</p>
              <p className="mt-2 text-sm text-gray-600">
                Agreed on {dayjs(toStop.since).format("D MMMM YYYY, h:mm a")}: “{toStop.agreed.words}”, {toStop.agreed.ticked ? "ticked by the guest" : "ticked from the start"}.
              </p>
            </>
          ) : (
            <>
              <p>
                Remove <b>{[toStop.name, toStop.company].filter(Boolean).join(", ")}</b> from this list?
              </p>
              <p className="mt-2 text-sm text-gray-600">{toStop.byDesk ? "You can add them again." : "The email with their request stays in your mailbox."}</p>
            </>
          )}
        </Confirm>
      )}
    </>
  );
}

// Why it is lost: one tap, or a few words.
function Lost({ name, onSave, onClose }: { name: string; onSave: (reason: string) => Promise<string | void>; onClose: () => void }) {
  const [reason, setReason] = useState("");
  return (
    <Confirm yes="Save" onYes={() => onSave(reason.trim())} onClose={onClose}>
      <p className="mb-3">
        <b>{name}</b> is lost.
      </p>
      <Choice label="Why?" options={REASONS} value={reason} onPick={setReason} />
      <FormControl className="mt-3">
        <FormLabel>Or in your words</FormLabel>
        <Input value={REASONS.includes(reason) ? "" : reason} slotProps={{ input: { maxLength: 120 } }} onChange={(event) => setReason(event.target.value)} />
      </FormControl>
    </Confirm>
  );
}

const Who = ({ name, company }: Customer) => (
  <>
    <b className="font-semibold">{name}</b>
    {company && <div className="text-gray-600">{company}</div>}
  </>
);

const Contact = ({ phone, email }: Customer) => (
  <>
    {phone && (
      <div>
        <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:underline">
          {phoneText(phone)}
        </a>
      </div>
    )}
    {email && (
      <div>
        <a href={`mailto:${email}`} className="text-gray-600 hover:underline">
          {email}
        </a>
      </div>
    )}
  </>
);

const What = ({ kind }: Customer) => (
  <Chip variant="outlined" color={KINDS[kind].color} className="flex-none">
    {KINDS[kind].one}
  </Chip>
);

const About = ({ about, stay }: Customer) =>
  stay ? (
    <>
      {stay.typeName}, {daysText(stay.from, stay.to)}
      {stay.count > 1 && <div className="text-gray-600">{stay.count} bookings</div>}
    </>
  ) : (
    <>{about}</>
  );
