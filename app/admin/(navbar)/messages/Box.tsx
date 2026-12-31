import React from "react";

type Props = { title: string; end?: React.ReactNode; wrong?: string; children: React.ReactNode };

// One part of a message, or of the rules. What is not right stands at its foot.
export default function Box({ title, end, wrong, children }: Props) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white px-5 pb-[18px] pt-4 max-md:px-4">
      <div className="mb-2.5 flex min-h-[32px] items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold leading-6 text-slate-800">{title}</h2>
        {end}
      </div>
      {children}
      <Wrong>{wrong}</Wrong>
    </section>
  );
}

export const Wrong = ({ children }: { children?: string }) =>
  children ? (
    <p role="alert" className="mt-2 text-sm text-red-700">
      {children}
    </p>
  ) : null;

// The fields of this page: high enough for a finger on a phone, and with letters that an iPhone doesn't zoom into.
export const FIELD = "!min-h-[40px] !text-[15px] max-md:!min-h-[44px] max-md:!text-base";
