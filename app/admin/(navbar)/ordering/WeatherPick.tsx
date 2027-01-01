import type { OrderingSettings } from "@/app/actions/api";
import React from "react";

type Weather = NonNullable<OrderingSettings["weather"]>;
type Season = Exclude<Weather, "month">;

const SEASONS: { key: Season; name: string; months: string }[] = [
  { key: "snow", name: "Snow", months: "Dec to Feb" },
  { key: "summer", name: "Summer", months: "Mar to Jun" },
  { key: "monsoon", name: "Monsoon", months: "Jul to Sep" },
  { key: "autumn", name: "Autumn", months: "Oct to Nov" },
];

type Props = { value: Weather; isBusy: boolean; onPick: (weather: Weather, name: string) => void };

export default function WeatherPick({ value, isBusy, onPick }: Props) {
  const tile = (key: Weather, name: string, line: string, picture: React.ReactNode) => (
    <button
      key={key}
      type="button"
      aria-pressed={value === key}
      disabled={isBusy}
      onClick={() => value !== key && onPick(key, name)}
      className={`overflow-hidden rounded-xl border text-left max-sm:first:col-span-2 ${
        value === key ? "border-blue-600 ring-1 ring-blue-600" : "border-gray-300 hover:border-gray-400"
      }`}
    >
      <span className="flex h-20 dark:brightness-90">{picture}</span>
      <span className="block px-3 py-2">
        <span className="block text-sm font-semibold text-slate-800">{name}</span>
        <span className="block text-xs text-gray-600">{line}</span>
      </span>
    </button>
  );
  return (
    <div role="group" aria-label="Which weather" className="grid grid-cols-5 gap-3 max-sm:grid-cols-2">
      {tile("month", "By month", "Changes by itself", SEASONS.map(({ key }) => <Picture key={key} of={key} isSlice />))}
      {SEASONS.map(({ key, name, months }) => tile(key, name, months, <Picture of={key} />))}
    </div>
  );
}

// `isSlice`: a part of the picture that fits beside the three others.
const Picture = ({ of, isSlice }: { of: Season; isSlice?: boolean }) => (
  <svg viewBox="0 0 200 120" preserveAspectRatio={`${isSlice ? SIDE[of] : "xMid"}YMid slice`} aria-hidden="true" className="block h-full w-full min-w-0 flex-1">
    {PICTURES[of]}
  </svg>
);
const SIDE: Record<Season, string> = { snow: "xMin", summer: "xMax", monsoon: "xMid", autumn: "xMid" };

const FLAKES = [[28, 26, 4], [62, 52, 2.6], [92, 20, 3], [128, 44, 5], [160, 22, 2.8], [178, 58, 3.6], [44, 76, 3], [104, 70, 2.4], [146, 74, 2.6]];
const LEAF = "M0-8.4C-2.2-10.6-9.4-9-9-2.4-8.7 2.6-2.6 4-1 8.4Q-.3 11 1.2 14.6.7 11 1 8.4C2.6 4 8.7 2.6 9-2.4 9.4-9 2.2-10.6 0-8.4Z";
const VEINS = "M0-7.6V8M0-3Q3-3.6 6.2-6M0-3Q-3-3.6-6.2-6M0 .6Q3 0 6.4-2M0 .6Q-3 0-6.4-2";
const LEAVES: [string, string][] = [
  ["translate(46 40) rotate(28) scale(1.9)", "#dd9a44"],
  ["translate(112 66) rotate(-34) scale(2.3)", "#c2603a"],
  ["translate(166 34) rotate(50) scale(1.6)", "#e2ae58"],
  ["translate(28 96) rotate(96) scale(1.4)", "#a89850"],
];

const PICTURES: Record<Season, React.ReactNode> = {
  snow: (
    <>
      <rect width="200" height="120" fill="#cfdff0" />
      {FLAKES.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity=".85" />)}
      <path d="M0 96Q50 74 104 92T200 82V120H0Z" fill="#e5eef8" />
      <path d="M0 106Q60 90 116 104T200 100V120H0Z" fill="#fff" />
    </>
  ),
  summer: (
    <>
      <rect width="200" height="120" fill="#fff0c2" />
      <g transform="translate(150 30)">
        <circle r="44" fill="#ffdf85" opacity=".6" />
        <g stroke="#ffb92e" strokeWidth="5" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, n) => <path key={n} d="M0-33V-42" transform={`rotate(${n * 30})`} />)}
        </g>
        <circle r="25" fill="#ffc53d" />
      </g>
      <path d="M0 92Q60 78 120 92T200 88V120H0Z" fill="#fbe0a6" />
      <g transform="translate(58 98) rotate(8) scale(1.35)">
        <path d="M0 0V-49" stroke="#a98a63" strokeWidth="2" />
        <path d="M0-47C-16-47-26-38-27-27Q0-32 27-27C26-38 16-47 0-47Z" fill="#ec5f4e" />
        <path d="M0-47C-11-47-17-38-18-28.3Q-13-30.5-8-29.2C-8-38-5-47 0-47ZM0-47C11-47 17-38 18-28.3Q13-30.5 8-29.2C8-38 5-47 0-47Z" fill="#fff8ec" />
      </g>
      <path d="M0 104Q50 90 110 102T200 98V120H0Z" fill="#f2cb85" />
      <circle cx="126" cy="93" r="10" fill="#fff8ec" stroke="#d3a95f" />
      <path d="M126 93V83A10 10 0 0 1 134.7 88ZM126 93L134.7 98A10 10 0 0 1 126 103ZM126 93L117.3 98A10 10 0 0 1 117.3 88Z" fill="#3fa7c9" />
    </>
  ),
  monsoon: (
    <>
      <rect width="200" height="120" fill="#c6dbe6" />
      <path d="M36 14l-3 20M74 34l-3 18M112 10l-3 20M150 30l-3 20M178 8l-3 18M20 54l-3 16M182 58l-3 14" stroke="#7fa9c2" strokeWidth="2.4" strokeLinecap="round" opacity=".7" />
      <g transform="translate(104 88) scale(1.7)" stroke="#8daabd" strokeWidth=".7" strokeLinejoin="round">
        <path d="M0-19-9-4H0Z" fill="#dbe6ee" />
        <path d="M0-19 9-4H0Z" fill="#fff" />
        <path d="M-18-9-10 4H10L18-9 0-2Z" fill="#fff" />
      </g>
      <path d="M0 96Q25 88 50 94T100 94 150 94 200 92V120H0Z" fill="#8bb8cf" />
    </>
  ),
  autumn: (
    <>
      <rect width="200" height="120" fill="#f6dfc6" />
      {LEAVES.map(([place, colour]) => (
        <g key={place} transform={place}>
          <path d={LEAF} fill={colour} />
          <path d={VEINS} fill="none" stroke="#fff3df" strokeOpacity=".6" strokeLinecap="round" strokeWidth=".8" />
        </g>
      ))}
    </>
  ),
};
