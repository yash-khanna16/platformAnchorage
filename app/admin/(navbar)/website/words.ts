import dayjs from "dayjs";

// "07-01-2027"
export const dayText = (day: string) => dayjs(day).format("DD-MM-YYYY");

// "7 January"
export const longDay = (day: string) => dayjs(day).format("D MMMM");

// "7 to 10 January", "30 January to 2 February"
export const daysText = (from: string, to: string) =>
  `${dayjs(from).isSame(to, "month") ? dayjs(from).format("D") : longDay(from)} to ${longDay(to)}`;

// "201, 202 and 203"
export const listText = (parts: string[]) => parts.join(", ").replace(/, ([^,]*)$/, " and $1");

// Indian numbers without the country code: "98765 43210"
export const phoneText = (phone: string) => phone.replace(/^\+91\s*(\d{5})\s*(\d{5})$/, "$1 $2");

export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
