"use client";
import { LockOutlined } from "@mui/icons-material";
import { Button } from "@mui/joy";
import Link from "next/link";
import React from "react";
import { PAGES } from "@/app/lib/staff/access";
import { useAccess } from "@/app/lib/staff/useAccess";

export default function NoAccess() {
  const may = useAccess();
  const page = PAGES.find(({ needs }) => may(needs));
  return (
    <div className="flex flex-col items-center gap-3 px-6 pt-24 lg:pt-60 text-center">
      <LockOutlined className="text-gray-500" sx={{ fontSize: 44 }} />
      <h1 className="mt-1 text-2xl font-semibold text-slate-800">You don&apos;t have access to this page</h1>
      <p className="mb-3 text-gray-600">Ask your manager if you need it.</p>
      {page && (
        <Button component={Link} href={`/admin/${page.route}`} size="lg">
          Go to {page.name}
        </Button>
      )}
    </div>
  );
}
