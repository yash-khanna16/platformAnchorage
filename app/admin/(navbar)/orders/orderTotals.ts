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

// The lines staff see, which always add up to the total. Dishes have the price the guest
// sees, with GST. Older orders rounded their GST in another way or had none: those keep
// the price before GST, with the GST on a line of its own.
export const getOrderLines = (order: OrderType) => {
  const total = getOrderTotal(order);
  const gst = Number(order.gst) || 0;
  const discount = Number(order.discount) || 0;
  const fee = (Number(order.platform_fee) || 0) + (Number(order.platform_fee_gst) || 0);
  const withGst = order.items.reduce((sum, item) => sum + finalPrice(item.price) * item.qty, 0);
  const saving = tidy(withGst + fee - total);
  const guestPrices = gst > 0 && (discount > 0 ? saving > 0 : saving === 0);
  return {
    amounts: order.items.map((item) => (guestPrices ? finalPrice(item.price) : Number(item.price)) * item.qty),
    offer: guestPrices ? saving : tidy(discount),
    gst: guestPrices ? 0 : tidy(gst),
    fee: tidy(fee),
    total: tidy(total),
  };
};
