"use client";
import { Add, Edit } from "@mui/icons-material";
import { Button } from "@mui/joy";
import React, { useState } from "react";
import { Mark } from "@/app/components/brand/Companies";
import type { Company } from "@/app/lib/brand";
import CompanyForm from "./CompanyForm";

type Props = { companies: Company[]; onChange: (companies: Company[]) => void; say: (message: string) => void };

// A wide logo gets smaller in a narrow place, and a long name gets a second line.
export const LOGO = "flex items-center justify-center [&_img]:h-auto [&_img]:max-w-full [&_span]:min-w-0 [&_span]:whitespace-normal [&_span]:break-words";

export default function Companies({ companies, onChange, say }: Props) {
  const [open, setOpen] = useState<Company | "new" | null>(null);
  const done = (now: Company[], message: string) => {
    onChange(now);
    say(message);
    setOpen(null);
  };

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">Shown on the website and on the login page.</p>
        <Button variant="outlined" color="neutral" startDecorator={<Add />} className="max-md:min-h-[44px]" onClick={() => setOpen("new")}>
          Add company
        </Button>
      </div>

      {companies.length === 0 ? (
        <div className="mt-4 border rounded-2xl px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-slate-800">No companies yet</h2>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {companies.map((company) => (
            <li key={company.id}>
              <button
                type="button"
                className="relative w-full h-full overflow-hidden bg-white border border-gray-200 hover:bg-gray-50 rounded-2xl px-3 pt-6 pb-3 text-center"
                onClick={() => setOpen(company)}
              >
                <Edit className="absolute right-2.5 top-2.5 text-gray-400" sx={{ fontSize: 16 }} />
                <span aria-hidden={!!company.logo} className={`min-h-[56px] ${LOGO}`}>
                  <Mark {...company} />
                </span>
                <span className="mt-3 block text-sm text-gray-600 break-words">{company.logo ? company.name : "No logo yet"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && <CompanyForm company={open === "new" ? undefined : open} onSaved={done} onClose={() => setOpen(null)} />}
    </div>
  );
}
