import React from "react";
import { ArrowDownward, ArrowUpward, UnfoldMore } from "@mui/icons-material";
import { Sort, SortKey } from "./sortFeedbacks";

// A column title that sorts the table. The first press on Date shows the newest on top.
function SortHeader({
  title,
  by,
  sort,
  onSort,
  width,
}: {
  title: string;
  by: SortKey;
  sort: Sort;
  onSort: (sort: Sort) => void;
  width?: string;
}) {
  const active = sort.by === by;
  const Icon = !active ? UnfoldMore : sort.down ? ArrowDownward : ArrowUpward;

  return (
    <th style={{ width }} aria-sort={!active ? "none" : sort.down ? "descending" : "ascending"}>
      <button
        type="button"
        className="flex w-full items-center gap-1 p-2 text-left"
        onClick={() => onSort({ by, down: active ? !sort.down : by === "last_modified" })}
      >
        {title}
        <Icon className={active ? "text-blue-600" : "text-gray-400"} style={{ fontSize: 18 }} />
      </button>
    </th>
  );
}

export default SortHeader;
