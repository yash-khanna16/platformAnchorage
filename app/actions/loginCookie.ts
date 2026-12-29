// How a staff login is kept: 30 days, counted again from each time the portal is loaded
// (middleware.ts). Without an end date phones forget it whenever they close the browser.
export const loginCookie = {
  path: "/",
  maxAge: 30 * 24 * 60 * 60,
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const;
