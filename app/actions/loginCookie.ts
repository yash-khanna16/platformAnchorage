// How a staff login is kept: 30 days, counted again whenever the server hands out a new token,
// once a day in use. Without an end date phones forget it whenever they close the browser.
export const loginCookie = {
  path: "/",
  maxAge: 30 * 24 * 60 * 60,
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const;
