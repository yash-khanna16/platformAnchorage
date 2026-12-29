import React, { memo } from "react";
import Image from "next/image";
import { Button, Checkbox, Chip, Input, Table } from "@mui/joy";
import { Add, Remove } from "@mui/icons-material";
import veg from "@/app/assets/veg.svg";
import nonveg from "@/app/assets/nonveg.svg";
import { Cell, countOf, Meal, MealDay, mealName, MEALS, Plates, Row } from "@/app/lib/meals";

export type Presses = {
  plates: (booking_id: string, meal: Meal, plates: Plates) => void;
  came: (booking_id: string, meal: Meal, came: boolean) => void;
};

const KINDS = [
  { kind: "veg", word: "veg", icon: veg },
  { kind: "nonveg", word: "non-veg", icon: nonveg },
] as const;
const statusColour = { Active: "success", Upcoming: "warning", Expired: "danger" } as const;

type Props = { list: MealDay; rows: Row[]; phone: boolean; presses: Presses };

export default function MealTable({ list, rows, phone, presses }: Props) {
  const padding = phone ? "10px 0 10px 6px" : "20px";
  const heads = [
    { name: "Room Number", width: phone ? "36%" : "22%" },
    ...(phone ? [] : [{ name: "Status", width: "100px" }]),
    ...MEALS.map((meal) => ({ name: mealName[meal], width: undefined })),
  ];
  // The meals where a tick stands beside the plates, as one text so that the rows can compare it.
  const begun = MEALS.filter((meal) => list.meals[meal].canCome).join(" ");
  return (
    <div className="border border-1">
      <Table borderAxis="bothBetween">
        <thead>
          <tr>
            {heads.map(({ name, width }) => (
              <th key={name} style={{ padding, width }}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <GuestRow key={row.booking_id} row={row} begun={begun} phone={phone} presses={presses} />
          ))}
        </tbody>
      </Table>
      {rows.length === 0 && <div className="px-4 py-10 text-center">No guest matches the search.</div>}
    </div>
  );
}

type RowProps = { row: Row; begun: string; phone: boolean; presses: Presses };

const GuestRow = memo(function GuestRow({ row, begun, phone, presses }: RowProps) {
  const { booking_id, room, name, company, status, line } = row;
  const state = status && (
    <>
      <Chip color={statusColour[status]} variant="outlined">
        {status}
      </Chip>
      {line && <div className="mt-1 whitespace-pre-line text-xs font-medium text-slate-500">{phone ? line : line.replace(" ", "\n")}</div>}
    </>
  );
  return (
    <tr data-row={booking_id}>
      <th scope="row" style={phone ? { padding: "8px 4px" } : undefined}>
        <div className={phone ? "" : "my-3 px-4"}>
          <div>{`${room} ${name}`.trim()}</div>
          <div className="text-slate-500">{company}</div>
          {phone && state && <div className="mt-1.5">{state}</div>}
        </div>
      </th>
      {!phone && <td className="text-center">{state}</td>}
      {MEALS.map((meal) => (
        <MealCell key={meal} who={name} booking_id={booking_id} meal={meal} cell={row.meals[meal]} canCome={begun.includes(meal)} phone={phone} presses={presses} />
      ))}
    </tr>
  );
});

type CellProps = { who: string; booking_id: string; meal: Meal; cell: Cell; canCome: boolean; phone: boolean; presses: Presses };

const MealCell = memo(function MealCell({ who, booking_id, meal, cell, canCome, phone, presses }: CellProps) {
  const set = (kind: keyof Plates, count: number) =>
    presses.plates(booking_id, meal, { veg: cell.veg, nonveg: cell.nonveg, [kind]: Math.min(Math.max(count, 0), 999) });
  const ink = (count: number) => (cell.state === "suggested" && count > 0 ? "text-slate-500" : "");
  const look = cell.state === "new" ? "!bg-tint-new" : ""; // stronger than the colour of the table
  const came = canCome && countOf(cell) > 0 && (
    <Checkbox
      color={cell.came !== null ? "success" : "neutral"}
      size={phone ? "sm" : "md"}
      checked={cell.came !== null}
      onChange={() => presses.came(booking_id, meal, cell.came === null)}
      label={cell.came ? cell.came.split(" ")[0] : "Came"}
      slotProps={{ input: { "aria-label": `${who} came` } }}
      sx={
        phone
          ? { minHeight: 44, alignItems: "center" }
          : { flexDirection: "column", alignItems: "center", gap: "5px", fontSize: 12, lineHeight: "16px", fontWeight: 500 }
      }
    />
  );

  if (phone) {
    return (
      <td className={look} style={{ padding: "4px 0", verticalAlign: "top" }}>
        {KINDS.map(({ kind, word, icon }) => (
          <div key={kind} className="flex h-11 items-center justify-center gap-1.5">
            <Image alt={word} width={20} height={20} src={icon.src} />
            <Input
              sx={{ width: 40 }}
              value={cell[kind]}
              // Only whole numbers, and an emptied field is 0
              onChange={(e) => set(kind, Number(e.target.value.replace(/\D/g, "")))}
              slotProps={{ input: { inputMode: "numeric", "aria-label": `${word} for ${who}`, className: ink(cell[kind]) } }}
            />
          </div>
        ))}
        <div className="flex justify-center">{came}</div>
      </td>
    );
  }
  return (
    <td className={look}>
      {/* On a narrow screen first the steps get smaller, then the tick goes below. */}
      <div className="flex flex-wrap items-center justify-center">
        <div className="min-w-[120px] flex-1 space-y-3 py-1.5">
          {KINDS.map(({ kind, word, icon }) => (
            <div key={kind} className="flex items-center">
              <Image alt={word} width={24} height={24} src={icon.src} />
              <div className="flex min-w-0 flex-1 justify-center">
                <Step icon={<Remove fontSize="small" />} label={`One ${word} less for ${who}`} onClick={() => cell[kind] > 0 && set(kind, cell[kind] - 1)} />
                <Input
                  sx={{ width: 48, flexShrink: 0 }}
                  value={cell[kind]}
                  readOnly
                  slotProps={{ input: { "aria-label": `${word} for ${who}`, className: ink(cell[kind]) } }}
                />
                <Step icon={<Add fontSize="small" />} label={`One ${word} more for ${who}`} onClick={() => set(kind, cell[kind] + 1)} />
              </div>
            </div>
          ))}
        </div>
        <div className="flex w-11 justify-center">{came}</div>
      </div>
    </td>
  );
});

const Step = ({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) => (
  <Button color="neutral" variant="plain" size="sm" aria-label={label} onClick={onClick} sx={{ width: 44, minWidth: 24, paddingInline: 0 }}>
    {icon}
  </Button>
);
