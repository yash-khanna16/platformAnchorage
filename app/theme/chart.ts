"use client";
import { dark, ink, surface } from "./colours";
import { useDark } from "./theme";

// Charts are drawn on a canvas, which cannot read the page's colours, so they ask here.
// In light mode the answers are what the charts always used.
export function useChartColours() {
  const isDark = useDark();
  return isDark
    ? { isDark, text: dark.textColor.gray[500], title: ink, grid: "rgba(230, 237, 243, 0.07)", dot: surface }
    : { isDark, text: "#666", title: "#666", grid: "rgba(165, 165, 165, 0.1)", dot: "white" };
}

// The area under a line: the line's own colour, fading out. The light one fades to white.
export const fadeBelow = (line: string) => (context: any) => {
  const { ctx, chartArea } = context.chart;
  if (!chartArea) return;
  const fill = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  fill.addColorStop(0, `${line}66`);
  fill.addColorStop(1, `${line}00`);
  return fill;
};
