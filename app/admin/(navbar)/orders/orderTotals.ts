export type ItemType = {
  item_id: string;
  name: string;
  description: string;
  price: number;
  qty: number;
  type: "veg" | "nonveg";
  category: string;
  available: boolean;
  time_to_prepare: number;
  icon?: string | null; // of a service
  many?: boolean; // the guest said how many
  needs_time?: boolean; // the guest has to say when
};

export type OrderType = {
  order_id: string;
  booking_id: string;
  room: string;
  remarks: string;
  created_at: number;
  total_time_to_prepare: number;
  delay: number;
  discount: number;
  platform_fee?: number;
  gst?: number;
  platform_fee_gst?: number;
  status: string;
  guest_name: string;
  guest_phone?: string | null; // only of a request
  wanted_at?: string | null; // when a guest wants a service
  accepted_at?: string | null;
  items: ItemType[];
};

export const getOrderTotal = (order: OrderType) => {
  const subtotal = order.items.reduce((total, item) => total + item.price * item.qty, 0);
  const discount = order.discount || 0;
  const platformFee = order.platform_fee || 0;
  const gst = order.gst || 0;
  const platformFeeGst = order.platform_fee_gst || 0;
  return subtotal - discount + gst + platformFee + platformFeeGst;
};

// GST is rounded to whole rupees on each unit, the same as `finalPrice` on the server.
const finalPrice = (price: number) => Number(price) + Math.round((Number(price) * 5) / 100);
const tidy = (amount: number) => Math.round(amount * 100) / 100;

// The lines staff see, the same as the guest's, which always add up to the total: dishes before GST as
// on the menu, the GST, the offer. An order keeps its discount without GST, but guests read the whole
// saving, so the GST is that of the dishes before the offer. Older orders rounded their GST in another
// way or had none: those show what was saved with them.
export const getOrderLines = (order: OrderType) => {
  const total = getOrderTotal(order);
  const gst = Number(order.gst) || 0;
  const discount = Number(order.discount) || 0;
  const fee = (Number(order.platform_fee) || 0) + (Number(order.platform_fee_gst) || 0);
  const withGst = order.items.reduce((sum, item) => sum + finalPrice(item.price) * item.qty, 0);
  const saving = tidy(withGst + fee - total);
  const offer = gst > 0 && discount > 0 && saving > 0 ? saving : tidy(discount);
  return {
    amounts: order.items.map((item) => Number(item.price) * item.qty),
    offer,
    gst: tidy(gst + offer - discount),
    fee: tidy(fee),
    total: tidy(total),
  };
};
