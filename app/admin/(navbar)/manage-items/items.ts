// An item on Manage Items: a dish, or a service that guests can ask the front desk for.
import { insist } from "@/app/lib/insist";
import { isService, SERVICES } from "@/app/lib/orders/rules";

export type Service = {
  group: string; // the heading it stands under
  place: number | null; // the order on the guest's page, the lowest first
  icon: string;
  many: boolean; // the guest says how many
  ask: string; // the question above the choices
  choices: string[];
  time: boolean; // the guest says when
  now: boolean; // and can also choose "Now"
  hours: { from: string; to: string } | null; // null is day and night
};

export type MenuItem = {
  available: boolean;
  category: string;
  description: string;
  item_id: string;
  name: string;
  price: number;
  time_to_prepare: number;
  type: string;
  base_price: number;
  category_id: string;
  sequence: number;
  day_and_night?: boolean;
  service?: Service | null; // null for a dish
};

// Always the same order of the fields, so that two of them can be compared as text.
export const serviceOf = ({ service }: Pick<MenuItem, "service">): Service => ({
  group: service?.group ?? "More",
  place: service?.place ?? null,
  icon: service?.icon ?? "bell",
  many: service?.many ?? false,
  ask: service?.ask ?? "",
  choices: service?.choices ?? [],
  time: service?.time ?? false,
  now: service?.now ?? false,
  hours: service?.hours ? { from: service.hours.from, to: service.hours.to } : null,
});

// As on the guest's page.
const LAST = Number.MAX_SAFE_INTEGER;
export function byGroup(items: MenuItem[]) {
  const place = (item: MenuItem) => serviceOf(item).place ?? LAST;
  const sorted = [...items].sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name));
  const names = Array.from(new Set(sorted.map((item) => serviceOf(item).group)));
  return names.map((name) => ({ name, items: sorted.filter((item) => serviceOf(item).group === name) }));
}

// The server knows the services by the name of their category. People read and type "Services".
export const categoryName = (category: string) => (isService({ category }) ? "Services" : category);
export function toCategory(typed: string, all: string[]) {
  const name = typed.trim();
  return /^services?$/i.test(name) ? all.find((category) => isService({ category })) ?? SERVICES : name;
}

// Sends only what was changed, with what this page showed before. A page with an older list can then
// never put back a price that somebody changed meanwhile, and the same change can safely go out twice.
export async function saveChange(item: MenuItem, now: Partial<MenuItem>): Promise<{ item: MenuItem; clash: boolean }> {
  const was = Object.fromEntries(Object.keys(now).map((field) => [field, item[field as keyof MenuItem]]));
  const { status, answer } = await insist(async (signal) => {
    const response = await fetch("/admin/menu-item", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: item.item_id, was, now }),
      cache: "no-store",
      signal,
    });
    if (response.status === 504) throw new Error("The server did not answer");
    return { status: response.status, answer: await response.json() };
  }).catch(() => ({ status: 0, answer: null }));
  if (status === 200) return answer;
  if (status === 0) throw new Error("No connection, so this may not be saved. Please check the list and try again.");
  throw new Error(`Not saved. ${status < 500 && answer.message ? answer.message : "Please try again."}`);
}
