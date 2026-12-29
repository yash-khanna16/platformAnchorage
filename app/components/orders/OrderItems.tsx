import Image from "next/image";
import { OrderType, getOrderLines } from "@/app/admin/(navbar)/orders/orderTotals";
import veg from "@/app/assets/veg.svg";
import nonveg from "@/app/assets/nonveg.svg";

// `scroll` is for the popup: five and a half rows, so a longer list is seen to go on
// while the total and the buttons stay in view.
export default function OrderItems({ order, scroll = false }: { order: OrderType; scroll?: boolean }) {
  const { amounts, offer, gst, fee, total } = getOrderLines(order);
  return (
    <>
      <div className={scroll ? "max-h-[225px] overflow-y-auto" : ""}>
        {order.items.map((item, index) => (
          <div key={index} className="flex justify-between items-center w-full">
            <div className="p-2 flex gap-x-3">
              <Image width={16} height={16} alt={item.type === "veg" ? "veg" : "nonveg"} src={item.type === "veg" ? veg.src : nonveg.src} />
              <div>
                {item.qty} x {item.name}
              </div>
            </div>
            <div className="pr-2">₹{amounts[index]}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 pt-4 px-2 border-t space-y-2">
        {offer > 0 && <Line name="Offer" amount={`−₹${offer}`} />}
        {gst > 0 && <Line name="GST" amount={`₹${gst}`} />}
        {fee > 0 && <Line name="Platform fee" amount={`₹${fee}`} />}
        <Line name="Total Bill:" amount={`₹${total}`} />
      </div>
    </>
  );
}

const Line = ({ name, amount }: { name: string; amount: string }) => (
  <div className="flex w-full justify-between">
    <div>{name}</div>
    <div>{amount}</div>
  </div>
);
