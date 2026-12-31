import React from "react";

// *Bold*, as in WhatsApp.
const bold = (text: string) => text.split(/\*([^*\n]+)\*/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

export const Paragraphs = ({ text }: { text: string }) => (
  <>
    {text.split("\n\n").map((paragraph, i) => (
      <p key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
        {bold(paragraph)}
      </p>
    ))}
  </>
);

// A message the way the guest gets it. Always light, as the chat is for most people.
export default function Bubble({ text, button, className = "" }: { text: string; button?: string | null; className?: string }) {
  return (
    <div className={`overflow-y-auto rounded-lg bg-[#ECEFF4] p-3.5 ${className}`}>
      <div className="w-[360px] max-w-full overflow-hidden rounded-[4px_16px_16px_16px] bg-[#FFFFFF] text-[15px] leading-[21px] text-[#1F2937] shadow-[0_1px_1px_rgba(31,41,55,.10)]">
        <div className="flex flex-col gap-2.5 px-[13px] pb-3 pt-2.5">
          <Paragraphs text={text} />
        </div>
        {button && <div className="flex h-[46px] items-center justify-center border-t border-[#1F293721] font-semibold text-[#0B57A4]">{button}</div>}
      </div>
    </div>
  );
}
