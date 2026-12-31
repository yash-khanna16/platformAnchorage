"use client";
import { Button } from "@mui/joy";
import React from "react";
import Bubble, { Paragraphs } from "@/app/components/messages/Bubble";
import type { Tried } from "./texts";

type Props = { tried: Tried | null; failed: boolean; isEmail: boolean; onCase: (one: string, isOn: boolean) => void };

// How a made-up guest gets the message, also when something is different about the guest.
export default function Preview({ tried, failed, isEmail, onCase }: Props) {
  return (
    <section aria-label="Preview">
      <h2 className="mb-2.5 text-[17px] font-semibold leading-8 text-slate-800">What Ravi Kumar gets</h2>
      {!tried && <div className="min-h-[200px] rounded-xl bg-[#ECEFF4] p-3.5 text-sm text-[#4B5563]">{failed && "This can't load. Check the internet."}</div>}
      {tried &&
        (isEmail ? (
          <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-[#FFFFFF] px-[18px] pb-5 pt-[18px] font-[Arial,sans-serif] text-[15px] leading-[22px] text-[#1F2937]">
            <Paragraphs text={tried.text} />
          </div>
        ) : (
          <Bubble text={tried.text} button={tried.button} className="!rounded-xl !pb-5" />
        ))}
      {tried && tried.cases.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {tried.cases.map(({ one, words, on }) => (
            <Button
              key={one}
              size="sm"
              variant={on ? "soft" : "outlined"}
              color={on ? "primary" : "neutral"}
              aria-pressed={on}
              className="!rounded-full !px-3.5 !text-sm !font-medium max-md:!min-h-[44px]"
              onClick={() => onCase(one, !on)}
            >
              {words}
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
