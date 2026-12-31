// Who may open what in the staff app. The server decides that (service/staff/access.ts there).
// This is the same for the screens: the menu, the first page, and the ticks on Manage Staff.

export const TICKS = [
  { key: "bookings", name: "Bookings" },
  { key: "meals", name: "Meals" },
  { key: "transport", name: "Transport" },
  { key: "orders", name: "Orders" },
  { key: "menu", name: "Menu and offers" },
  { key: "reports", name: "Reports" },
] as const;

// In the order of the menu. `needs` is a tick, or "staff", which only comes with full access.
export const PAGES = [
  { route: "search-guests", name: "Search Reservations", needs: "bookings" },
  { route: "arrivals", name: "Arrivals", needs: "bookings" },
  { route: "add-booking", name: "Add Booking", needs: "bookings" },
  { route: "manage-rooms", name: "Manage Rooms", needs: "bookings" },
  { route: "website", name: "Website", needs: "bookings" },
  { route: "manage-meals", name: "Manage Meals", needs: "meals" },
  { route: "add-movement", name: "Add Movement", needs: "transport" },
  { route: "manage-movement", name: "Manage Movement", needs: "transport" },
  { route: "movement-info", name: "Drivers and Cars", needs: "transport" },
  { route: "analytics", name: "Analytics", needs: "reports" },
  { route: "master-table", name: "Master Table", needs: "bookings" },
  { route: "orders", name: "Orders", needs: "orders" },
  { route: "manage-items", name: "Manage Items", needs: "menu" },
  { route: "ordering", name: "Ordering", needs: "orders" },
  { route: "coupons", name: "Coupons", needs: "menu" },
  { route: "messages", name: "Messages", needs: "menu" },
  { route: "feedbacks", name: "Feedbacks", needs: "reports" },
  { route: "audit-logs", name: "Audit Logs", needs: "reports" },
  { route: "manage-staff", name: "Manage Staff", needs: "staff" },
] as const;

export type Route = (typeof PAGES)[number]["route"];

// Not in the menu, because it opens from another page. It is closed for the same people as before.
const INSIDE = [{ route: "emails", needs: "menu" }] as const;
export const pageAt = (route?: string) => [...PAGES, ...INSIDE].find((page) => page.route === route);

// Everything that is open with this access, as the screens look it up. The marks `data-needs`
// in the pages use the same words, see globals.css. "view" is somebody with "View only": everything
// is open for them, and the last step of a change stops, see sayViewOnly in useAccess.ts.
const ALL = [...TICKS.map(({ key }) => key), "delete", "staff"];
export const openWith = (access: string[]) => (access.includes("full") ? ALL : access.includes("view") ? [...ALL, "view"] : access);

export const firstPage = (open: string[]) => PAGES.find(({ needs }) => open.includes(needs));
