"use client";
import { Check, ContentCopy } from "@mui/icons-material";
import { Alert, Button, DialogTitle, FormControl, FormLabel, Input, Modal, ModalClose, ModalDialog, Option, Select } from "@mui/joy";
import dayjs from "dayjs";
import React, { useState } from "react";
import type { WebsiteSettings } from "@/app/actions/website";

const day = (from: string | undefined, later: number) => dayjs(from).add(later, "day").format("YYYY-MM-DD");

type Props = WebsiteSettings["links"] & { onClose: () => void };

export default function ShareDialog({ website, guests: mostGuests, nights, daysAhead, onClose }: Props) {
  const [stay, setStay] = useState({ from: "", to: "", guests: 2 });
  const [copied, setCopied] = useState<boolean | null>(null);
  const { from, to, guests } = stay;
  const change = (part: Partial<typeof stay>) => {
    setStay({ ...stay, ...part });
    setCopied(null);
  };

  const today = day(undefined, 0);
  // A link the website would only answer with a question is no help to the guest.
  const problem =
    !from && !to ? ""
    : !from || !to ? "Choose both days, or leave both empty."
    : from < today ? "This check-in day is over."
    : from > day(today, daysAhead) ? `Guests can book up to ${daysAhead} days ahead.`
    : to <= from ? "Check-out has to be after check-in."
    : to > day(from, nights) ? `Guests can book up to ${nights} nights.`
    : "";
  const link = from ? `${website}/rooms?in=${from}&out=${to}&guests=${guests}` : website;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal open onClose={onClose}>
      <ModalDialog variant="outlined" sx={{ width: 600, maxWidth: "calc(100vw - 20px)" }}>
        <ModalClose aria-label="Close" />
        <DialogTitle level="h3">Share a booking link</DialogTitle>
        <div className="mt-3 grid grid-cols-2 md:grid-cols-[1fr_1fr_90px] gap-3">
          <FormControl>
            <FormLabel>Check in</FormLabel>
            <Input
              type="date"
              className="max-md:min-h-[44px]"
              value={from}
              onChange={({ target }) => change({ from: target.value, to: target.value && target.value >= to ? day(target.value, 1) : to })}
              slotProps={{ input: { min: today, max: day(today, daysAhead) } }}
            />
          </FormControl>
          <FormControl>
            <FormLabel>Check out</FormLabel>
            <Input
              type="date"
              className="max-md:min-h-[44px]"
              value={to}
              onChange={({ target }) => change({ to: target.value })}
              slotProps={{ input: { min: day(from || today, 1), max: day(from || today, nights) } }}
            />
          </FormControl>
          <FormControl>
            <FormLabel>Guests</FormLabel>
            <Select value={guests} className="max-md:min-h-[44px]" onChange={(_, picked) => picked && change({ guests: picked })}>
              {Array.from({ length: mostGuests }, (_, index) => (
                <Option key={index} value={index + 1}>
                  {index + 1}
                </Option>
              ))}
            </Select>
          </FormControl>
        </div>
        {problem ? (
          <Alert color="danger" role="alert">
            {problem}
          </Alert>
        ) : (
          <>
            <p className="text-sm text-gray-600">Leave the dates empty for the first page of the website.</p>
            <div className="border rounded-md bg-gray-50 px-3 py-2.5 text-sm break-all select-all">{link.replace("https://", "")}</div>
          </>
        )}
        <Button size="lg" startDecorator={copied ? <Check /> : <ContentCopy />} disabled={!!problem} onClick={copy}>
          {copied ? "Copied" : "Copy link"}
        </Button>
        {copied === false && (
          <p role="alert" className="text-sm text-red-600">
            Not copied. Mark the link and copy it yourself.
          </p>
        )}
      </ModalDialog>
    </Modal>
  );
}
