import React from "react";
import ServiceIcon from "@/app/components/orders/ServiceIcon";
import ItemActions, { ItemActionsProps } from "./ItemActions";
import { byGroup, MenuItem, serviceOf } from "./items";

const rupees = (amount: number) => `₹${Number(amount).toLocaleString("en-IN")}`;

// "09:00" is 9 am, "17:30" is 5:30 pm
function hour(text: string) {
  const [hours, minutes] = text.split(":").map(Number);
  return `${hours % 12 || 12}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""} ${hours < 12 ? "am" : "pm"}`;
}

function asksFor(item: MenuItem) {
  const { many, time, now, choices } = serviceOf(item);
  return [many && "How many", time && (now ? "Now or a time" : "Time"), ...choices].filter(Boolean).join(", ");
}

// What guests can ask the front desk for, group by group as on their own page.
export default function ServicesTable({ items, ...actions }: ItemActionsProps & { items: MenuItem[] }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="font-bold border-b">
          <th className="w-[24%] min-w-52 px-4 py-2 text-left">Item Name</th>
          <th className="w-[9%] px-4 py-2 text-left">Price</th>
          <th className="w-[10%] px-4 py-2 text-left">Base Price</th>
          <th className="w-[23%] min-w-48 px-4 py-2 text-left">Asks for</th>
          <th className="w-[13%] min-w-32 px-4 py-2 text-left">Hours</th>
          <th className="w-[9%] px-4 py-2 text-left">Time needed</th>
          <th className="w-[12%] px-4 py-2 text-center">Actions</th>
        </tr>
      </thead>
      <tbody>
        {byGroup(items).map((group) => (
          <React.Fragment key={group.name}>
            <tr className="border-b">
              <th colSpan={7} scope="colgroup" className="px-4 pb-2 pt-5 text-left font-semibold text-slate-800">
                {group.name}
              </th>
            </tr>
            {group.items.map((item) => {
              const { icon, hours } = serviceOf(item);
              return (
                <tr key={item.item_id} className={`border-b ${item.available ? "" : "text-slate-500"}`}>
                  <td className="px-4 py-2 font-medium">
                    <div className="flex items-center gap-3">
                      <span className="flex text-slate-500">
                        <ServiceIcon name={icon} size={22} />
                      </span>
                      {item.name}
                    </div>
                  </td>
                  <td className="px-4 py-2">{item.price > 0 ? rupees(item.price) : "Free"}</td>
                  <td className="px-4 py-2">{rupees(item.base_price)}</td>
                  <td className="px-4 py-2">{asksFor(item)}</td>
                  <td className="px-4 py-2">{hours ? `${hour(hours.from)} to ${hour(hours.to)}` : "Day and night"}</td>
                  <td className="px-4 py-2">{item.time_to_prepare} mins</td>
                  <td className="px-4 py-2">
                    <ItemActions item={item} {...actions} />
                  </td>
                </tr>
              );
            })}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  );
}
