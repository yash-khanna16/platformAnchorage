"use client";
import { ContentCopy, WhatsApp } from "@mui/icons-material";
import { Button } from "@mui/joy";
import React, { useState } from "react";

// For a link that an owner sends on. `words` is the message in WhatsApp, with the link in it.
export default function ShareLink({ link, words }: { link: string; words: string }) {
  const [copied, setCopied] = useState("");

  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => setCopied("Link copied"),
      () => setCopied("Not copied. Use WhatsApp.")
    );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outlined" color="neutral" startDecorator={<ContentCopy />} className="max-md:min-h-[44px]" onClick={copy}>
        Copy link
      </Button>
      <Button
        component="a"
        href={`https://wa.me/?text=${encodeURIComponent(words)}`}
        target="_blank"
        rel="noreferrer"
        variant="outlined"
        color="neutral"
        startDecorator={<WhatsApp />}
        className="max-md:min-h-[44px]"
      >
        WhatsApp
      </Button>
      <span role="status" className="text-sm text-gray-600">
        {copied}
      </span>
    </div>
  );
}
