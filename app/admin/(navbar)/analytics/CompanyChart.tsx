import React, { useState } from "react";

export type Company = { company: string; bookings: number; nights: number; typed: string[] };
type Measure = "nights" | "bookings";

// On phones and small screens the list starts with this many companies.
const FIRST_ROWS = 8;

// "1 to 28 December" for the month, "1 October to 28 December" for the quarter.
function period(graphType: "month" | "quarter" | "year" | null, today: Date) {
  const month = today.getMonth();
  const start = new Date(
    today.getFullYear(),
    graphType === "year" ? 0 : graphType === "quarter" ? month - (month % 3) : month,
    1
  );
  const day = (date: Date) => date.toLocaleDateString("en-IN", { day: "numeric", month: "long" });
  if (day(start) === day(today)) return day(today);
  return `${start.getMonth() === month ? 1 : day(start)} to ${day(today)}`;
}

function CompanyChart({
  title,
  chartData,
  graphType,
}: {
  title: string;
  chartData: Company[] | null;
  graphType: "month" | "quarter" | "year" | null;
}) {
  const [today] = useState(() => new Date());
  const [sortBy, setSortBy] = useState<Measure>("nights");
  const [showAll, setShowAll] = useState(false);

  // Bookings without a company always come last.
  const rows = [...(chartData ?? [])].sort(
    (a, b) => +!a.company - +!b.company || b[sortBy] - a[sortBy]
  );
  const most = Math.max(...rows.map((row) => row[sortBy]));

  const header = (measure: Measure, label: string) => (
    <th
      className="xl:sticky top-0 z-10 bg-white p-0 text-right font-medium"
      aria-sort={sortBy === measure ? "descending" : undefined}
    >
      <button
        className={`whitespace-nowrap py-2 pl-4 ${sortBy === measure ? "text-[#353738] dark:text-gray-900" : "text-gray-500 hover:text-[#353738] dark:hover:text-gray-900"}`}
        onClick={() => setSortBy(measure)}
      >
        {label}
        {sortBy === measure && " ↓"}
      </button>
    </th>
  );
  const number = (row: Company, measure: Measure) => (
    <td className={`pl-4 text-right ${sortBy === measure ? "font-semibold" : "text-gray-500"}`}>
      {row[measure].toLocaleString("en-IN")}
    </td>
  );
  const total = (measure: Measure) => (
    <td className="xl:sticky bottom-0 bg-white border-t py-2 pl-4 text-right">
      {rows.reduce((sum, row) => sum + row[measure], 0).toLocaleString("en-IN")}
    </td>
  );

  return (
    <div className="h-full flex flex-col text-[#353738] dark:text-gray-900">
      <div className="text-lg max-xl:text-center w-full font-bold capitalize">{title}</div>
      <div className="text-sm text-gray-500 max-xl:text-center">{period(graphType, today)}</div>
      {rows.length === 0 && (
        <div className="flex-1 flex items-center justify-center py-10 text-sm text-gray-500">
          {chartData ? "No bookings yet" : "Something went wrong. Please try again."}
        </div>
      )}
      {rows.length > 0 && (
        <div className="flex-1 min-h-0 mt-2 xl:-mr-3 xl:overflow-y-auto xl:pr-2">
          <table className="w-full border-separate border-spacing-0 text-sm tabular-nums">
            <thead className="text-xs">
              <tr>
                <th className="xl:sticky top-0 z-10 bg-white text-left font-medium text-gray-500">Company</th>
                {header("nights", "Nights")}
                {header("bookings", "Bookings")}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={row.company}
                  title={row.typed.join(", ")}
                  className={index >= FIRST_ROWS && !showAll ? "max-xl:hidden" : ""}
                >
                  <td className="w-full max-w-0 py-0.5">
                    <div className="relative px-2 py-1">
                      <div
                        className={`absolute inset-y-0 left-0 min-w-0.5 rounded ${row.company ? "bg-[#28b1b1]/30" : "bg-gray-500/20"}`}
                        style={{ width: `${(row[sortBy] / most) * 100}%` }}
                      />
                      <div className={`relative truncate ${row.company ? "" : "text-gray-500"}`}>
                        {row.company || "No company"}
                      </div>
                    </div>
                  </td>
                  {number(row, "nights")}
                  {number(row, "bookings")}
                </tr>
              ))}
              {rows.length > FIRST_ROWS && (
                <tr className="xl:hidden">
                  <td colSpan={3}>
                    <button className="w-full py-3 font-medium" onClick={() => setShowAll(!showAll)}>
                      {showAll ? "Show less" : `Show ${rows.length - FIRST_ROWS} more`}
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="font-semibold">
              <tr>
                <td className="xl:sticky bottom-0 bg-white border-t py-2">Total</td>
                {total("nights")}
                {total("bookings")}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

export default CompanyChart;
