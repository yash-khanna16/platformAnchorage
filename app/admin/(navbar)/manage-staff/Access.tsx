import { Chip } from "@mui/joy";
import React from "react";
import type { Person } from "@/app/actions/staff";
import { TICKS } from "@/app/lib/staff/access";

export default function Access({ person: { access } }: { person: Person }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {access.includes("full") && (
        <Chip variant="soft" color="primary">
          Full access
        </Chip>
      )}
      {TICKS.filter(({ key }) => access.includes(key)).map(({ key, name }) => (
        <Chip key={key} variant="outlined" color="neutral">
          {name}
        </Chip>
      ))}
      {access.includes("delete") && (
        <Chip variant="outlined" color="danger">
          Can delete
        </Chip>
      )}
    </div>
  );
}
