"use client";
import React from "react";

type Props = { label: string; options: readonly string[]; value: string; onPick: (option: string) => void };

// One tap instead of a list to open. Tapping the chosen one again takes it back.
export default function Choice({ label, options, value, onPick }: Props) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            className={`rounded-full border px-4 py-2 max-md:min-h-[44px] text-sm font-medium ${value === option ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 bg-white text-gray-700"}`}
            onClick={() => onPick(value === option ? "" : option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
