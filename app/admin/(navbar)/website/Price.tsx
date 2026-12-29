"use client";
import { Input } from "@mui/joy";
import React from "react";

type Props = {
  label: string; // for people who hear the page: what it is the price of
  value: string;
  empty?: string; // what an empty field means
  onChange: (value: string) => void;
};

export default function Price({ label, value, empty, onChange }: Props) {
  return (
    <Input
      value={value}
      placeholder={empty}
      startDecorator="₹"
      onChange={({ target }) => onChange(target.value.replace(/[^\d.]/g, "").slice(0, 8))}
      slotProps={{ input: { inputMode: "numeric", autoComplete: "off", "aria-label": label } }}
      className="max-md:min-h-[44px]"
      sx={{ "--Input-paddingInline": "10px", minWidth: 0 }}
    />
  );
}
