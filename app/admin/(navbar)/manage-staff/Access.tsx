import { Chip } from "@mui/joy";
import React from "react";
import { TICKS } from "@/app/lib/staff/access";
import { Anyone, isCaretaker } from "./person";

export default function Access({ person }: { person: Anyone }) {
  if (isCaretaker(person)) {
    return (
      <Chip variant="outlined" color="neutral">
        Today&apos;s meal list
      </Chip>
    );
  }
  const { access } = person;
  return (
    <div className="flex flex-wrap gap-1.5">
      {access.includes("full") && (
        <Chip variant="soft" color="primary">
          Full access
        </Chip>
      )}
      {access.includes("view") && (
        <Chip variant="outlined" color="neutral">
          View only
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
