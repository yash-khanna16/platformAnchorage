// The dark look, in one place.
//
// Light mode keeps every colour the app always had, so this file only says what those colours
// turn into in dark mode. It is split by use, because the same colour can need opposite answers:
// `bg-white` is a card and turns dark, `text-white` sits on a coloured button and stays white.
//
// tailwind.config.ts reads this list and lets the classes follow it. A screen that uses the
// classes below is right in both looks without any extra work.

export const page = "#0d1117"; // behind everything
export const surface = "#161b22"; // cards, bars, forms
export const raised = "#1c2230"; // menus that open on top
export const ink = "#e6edf3"; // main text

// Tailwind's own colours: what each becomes in dark mode.
export const dark = {
  backgroundColor: {
    white: surface,
    black: ink,
    gray: { 50: "#1a2029", 100: "#212833", 200: "#2a323e" },
    slate: { 50: "#1a2029", 100: "#212833", 200: "#2a323e" },
    red: { 50: "#2d1a1d", 100: "#3b2024", 500: "#cf3636", 600: "#cf3636", 700: "#b32d2d" },
    green: { 50: "#13261b", 100: "#183324", 600: "#1c7c3a", 700: "#176931" },
    blue: { 50: "#16253a", 600: "#2563eb" },
  },
  textColor: {
    black: ink,
    gray: { 400: "#8b96a3", 500: "#9aa6b2", 600: "#aeb9c4", 700: "#c6d0d9", 800: "#dbe3ea", 900: ink },
    slate: { 400: "#8b96a3", 500: "#9aa6b2", 600: "#aeb9c4", 700: "#c6d0d9", 800: "#dbe3ea", 900: ink },
    red: { 400: "#f87171", 500: "#f87171", 600: "#f87171", 700: "#fa8f8f", 800: "#fcb1b1" },
    orange: { 500: "#f0954a" },
    yellow: { 500: "#e3b341", 600: "#e3b341" },
    green: { 500: "#46c263", 600: "#46c263", 700: "#6fd48a", 800: "#94e0a8" },
    blue: { 500: "#6cb0ff", 600: "#6cb0ff", 700: "#8cc2ff" },
  },
  borderColor: {
    gray: { 200: "#2b333f", 300: "#3d4756" },
    red: { 300: "#7a3539", 500: "#d25757" },
    green: { 300: "#2b5f3c", 500: "#2f9e4c", 600: "#2f9e4c" },
  },
};

// Colours of our own: [light, dark].
export const own = {
  backgroundColor: {
    page: ["#ffffff", page],
    picked: ["#E8EDF5", "#232c39"], // the chosen menu item, the search box
    "close-hover": ["#f3eded", "#2a323e"],
    plate: ["#eeeeee", "#262e3a"], // a car's number
    "order-bar": ["#538cee", "#22406f"],
    "order-bar-done": ["#256fef", "#2563eb"],
    "tint-room": ["#e3e6ff", "#23264a"],
    "tint-meal": ["#ffe9cc", "#3a2c14"],
    "tint-breakfast": ["#cfebff", "#133049"],
    "tint-profit": ["#c8ffd8", "#14351f"],
    "tint-app": ["#ffc8bc", "#43201c"],
    "tint-new": ["#fdf0e1", "#33250f"], // a meal somebody has to decide about
    "tint-timeline": ["#ddddf8", "#2a2450"],
    "tint-when": ["#e3effb", "#152c47"], // the time a guest wants something
    "coupon-flat": ["#f5f3ff", "#2a2147"],
    "coupon-percent": ["#f0f9ff", "#102c42"],
  },
  textColor: {
    ink: ["#0D141C", ink],
    "order-text": ["#636363", "#b4bec8"],
    "order-quiet": ["#7a7a7a", "#9aa6b2"],
    "order-title": ["#7c7c7c", "#9aa6b2"],
    "tab-off": ["#b9b9b9", "#8b96a3"],
    "tab-on": ["#ef4f5f", "#f77482"],
    "link-quiet": ["#637587", "#9aa6b2"],
    room: ["#4754cf", "#a3acff"],
    meal: ["#d3a122", "#e8bb4b"],
    breakfast: ["#2497ea", "#63b8f7"],
    profit: ["#197a26", "#5cc873"],
    app: ["#b8453d", "#f08a80"],
    timeline: ["#6a46eb", "#ae99ff"],
    up: ["#27c29d", "#35d0ab"],
    down: ["#cd3e3e", "#f87171"],
    free: ["#079c34", "#46c263"],
    taken: ["#f01717", "#f87171"],
    "coupon-flat": ["#7c3aed", "#b79bfb"],
    "coupon-percent": ["#0284c7", "#54b4ee"],
    waiting: ["#9a5b13", "#f0c27f"],
    when: ["#12467b", "#b5d6fa"],
    "when-now": ["#492b08", "#f2cd94"], // on tint-new
    "form-error": ["#ff0000", "#f87171"],
    search: ["#4A789C", "#8fb4d0"],
  },
};
