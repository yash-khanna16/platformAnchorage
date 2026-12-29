"use client";
import { Add, Close } from "@mui/icons-material";
import { Button, IconButton, Input, Option, Select } from "@mui/joy";
import dayjs from "dayjs";
import React, { useRef } from "react";
import type { Days } from "@/app/actions/website";
import { Form, newKey } from "./form";
import Price from "./Price";

type Props = Pick<Form, "other" | "closed"> & { roomTypes: { id: string; name: string }[]; onChange: (change: Partial<Form>) => void };

// Days with other prices, and days without website bookings.
export default function OtherDays({ other, closed, roomTypes, onChange }: Props) {
  const addDays = useRef<HTMLButtonElement>(null);
  const changeOther = (key: number, change: Partial<Form["other"][number]>) => onChange({ other: other.map((one) => (one.key === key ? { ...one, ...change } : one)) });
  const changeClosed = (key: number, change: Partial<Days>) => onChange({ closed: closed.map((one) => (one.key === key ? { ...one, ...change } : one)) });

  return (
    <>
      {other.length + closed.length > 0 && (
        <div aria-hidden className={`${COLUMNS} max-md:hidden !mb-[-8px] text-sm font-semibold text-gray-600`}>
          <span>From</span>
          <span>To</span>
          {other.length > 0 && ["Type", "A night costs"].map((name) => <span key={name}>{name}</span>)}
        </div>
      )}
      {other.map(({ key, from, to, type, amount, less }, index) => (
        <div key={key} role="group" aria-label={`Other prices ${index + 1}`} className={LINE}>
          <TwoDays from={from} to={to} onChange={(days) => changeOther(key, days)} />
          <Select value={type} onChange={(_, picked) => picked && changeOther(key, { type: picked })} slotProps={{ button: { "aria-label": "Type" } }} className="max-md:min-h-[44px]">
            {roomTypes.map(({ id, name }) => (
              <Option key={id} value={id}>
                {name}
              </Option>
            ))}
          </Select>
          <div className="max-md:order-1 max-md:col-span-full">
            <span aria-hidden className="md:hidden block mb-1 text-sm text-gray-600">
              A night costs
            </span>
            <div className="grid grid-cols-2 gap-3 md:max-lg:gap-x-2">
              <Price label="How much more or less" value={amount} onChange={(value) => changeOther(key, { amount: value })} />
              <Select value={less ? "less" : "more"} onChange={(_, picked) => picked && changeOther(key, { less: picked === "less" })} slotProps={{ button: { "aria-label": "More or less" } }} className="max-md:min-h-[44px]">
                <Option value="more">more</Option>
                <Option value="less">less</Option>
              </Select>
            </div>
          </div>
          <Remove
            onClick={() => {
              onChange({ other: other.filter((one) => one.key !== key) });
              addDays.current?.focus();
            }}
          />
        </div>
      ))}
      {closed.map(({ key, from, to }, index) => (
        <div key={key} role="group" aria-label={`Closed days ${index + 1}`} className={LINE}>
          <TwoDays from={from} to={to} onChange={(days) => changeClosed(key, days)} />
          <span className="md:col-span-2 whitespace-nowrap">No website bookings</span>
          <Remove
            onClick={() => {
              onChange({ closed: closed.filter((one) => one.key !== key) });
              addDays.current?.focus();
            }}
          />
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        <Button
          ref={addDays}
          variant="outlined"
          color="neutral"
          startDecorator={<Add />}
          className="max-md:min-h-[44px]"
          onClick={() => onChange({ other: [...other, { key: newKey(), from: "", to: "", type: roomTypes[0].id, amount: "", less: false }] })}
        >
          Add days
        </Button>
        <Button variant="outlined" color="neutral" className="max-md:min-h-[44px]" onClick={() => onChange({ closed: [...closed, { key: newKey(), from: "", to: "" }] })}>
          Close the website on some days
        </Button>
      </div>
    </>
  );
}

const COLUMNS = "grid items-center gap-3 md:max-lg:gap-x-2 grid-cols-2 max-[359px]:grid-cols-1 md:grid-cols-[138px_138px_minmax(0,1fr)_216px_40px]";
const LINE = `${COLUMNS} max-md:border-t max-md:border-gray-200 max-md:pt-4`;

function TwoDays({ from, to, onChange }: Days & { onChange: (days: Partial<Days>) => void }) {
  const today = dayjs().format("YYYY-MM-DD");
  return (
    <>
      <Day name="From" value={from} min={today} autoFocus={!from} onChange={(day) => onChange(day > to ? { from: day, to: day } : { from: day })} />
      <Day name="To" value={to} min={from || today} onChange={(day) => onChange({ to: day })} />
    </>
  );
}

type DayProps = { name: string; value: string; min: string; autoFocus?: boolean; onChange: (day: string) => void };
const Day = ({ name, value, min, autoFocus, onChange }: DayProps) => (
  <div>
    <span aria-hidden className="md:hidden block mb-1 text-sm text-gray-600">
      {name}
    </span>
    <Input
      type="date"
      value={value}
      autoFocus={autoFocus}
      onChange={({ target }) => onChange(target.value)}
      slotProps={{ input: { min, "aria-label": name } }}
      className="max-md:min-h-[44px]"
      sx={{ "--Input-paddingInline": "8px" }}
    />
  </div>
);

const Remove = ({ onClick }: { onClick: () => void }) => (
  <IconButton aria-label="Remove" title="Remove" className="max-md:min-h-[44px] max-md:min-w-[44px] max-md:justify-self-end" onClick={onClick}>
    <Close />
  </IconButton>
);
