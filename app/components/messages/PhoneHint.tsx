"use client";
import { Warning } from "@mui/icons-material";
import React, { useEffect, useState } from "react";
import { checkNumber, NumberProblem } from "@/app/lib/messages";

const WORDS: Record<NumberProblem, string> = {
  company: "Looks like the company's number. No WhatsApp messages go to it.",
  short: "A digit is missing. No WhatsApp messages go to this number.",
  long: "There is a digit too many. No WhatsApp messages go to this number.",
  unclear: "This doesn't look like a mobile number. No WhatsApp messages go to it.",
};
const AFTER = 800; // since the last digit

// Under a guest's phone number: whether WhatsApp can use it. It can be saved in any case.
export default function PhoneHint({ phone }: { phone: string }) {
  const [problem, setProblem] = useState<NumberProblem | null>(null);
  useEffect(() => {
    setProblem(null);
    if (!phone.trim()) return;
    let isOver = false;
    const timer = setTimeout(async () => {
      const answer = await checkNumber(phone);
      if (!isOver && answer.ok) setProblem(answer.data.problem);
    }, AFTER);
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [phone]);

  if (!problem) return null;
  return (
    <p role="alert" className="!mt-1.5 flex items-center gap-1.5 text-sm font-medium text-waiting">
      <Warning sx={{ fontSize: 18 }} />
      {WORDS[problem]}
    </p>
  );
}
