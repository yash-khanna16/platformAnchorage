"use client";
import SnowText from "@/app/snow/SnowText";
import { Add } from "@mui/icons-material";
import { Alert, Button, Modal } from "@mui/joy";
import CouponCard from "./CouponCard";
import { useEffect, useState } from "react";
import { getAuthAdmin } from "@/app/actions/cookie";
import { fetchAllCoupons } from "@/app/actions/api";
import CouponForm from "./CouponForm";

export type Coupon = {
  coupon_id: string;
  code: string;
  description: string;
  coupon_type: "free_item" | "percentage_discount" | "flat_discount";
  discount_value: string | null;
  max_discount: number | null;
  min_order_value: number | null;
  start_date: string | null;
  end_date: string | null;
  usage_limit: number | null;
  is_active: boolean;
  created_at: string | null;
  modified_at: string | null;
  coupon_type_description: string;
  category_id: string;
  is_allowed: boolean | null;
  item_id: string | null;
  user_usage_limit: number | null;
  percentage_discount: number | null;
  applicable_items: {
    item_id: string;
    qty: number;
  }[];
  applicable_categories: string[];
  selectedGuests: string[];
  free_items: {
    item_id: string;
    qty: number;
    name: string;
    price: number;
    type: string;
    available: boolean;
    time_to_prepare: number;
    base_price: number;
  }[];
};

export type FreeItem = {
  coupon_id: string;
  item_id: string;
  qty: number;
  created_at: string | null;
  modified_at: string | null;
  name: string;
  description: string;
  price: number;
  type: string;
  category_id: string;
  category: string;
  available: boolean;
  time_to_prepare: number;
  base_price: number;
};

export default function Coupon() {
  const [token, setToken] = useState("");
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [addCoupon, setAddCoupon] = useState(false);
  const [reload, setReload] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getAuthAdmin().then((auth) => {
      if (auth) setToken(auth.value);
    });
  }, []);

  useEffect(() => {
    if (token !== "") {
      fetchAllCoupons(token)
        .then((coupons: Coupon[]) => {
          setCoupons(coupons);
          setFailed(false);
        })
        .catch(() => setFailed(true));
    }
  }, [token, reload]);

  return (
    <div className="m-10 max-xl:mx-5">
      <div className="flex justify-between">
        <div className="text-3xl font-semibold text-slate-800"><SnowText>Coupons</SnowText></div>
        <Button
          onClick={() => {
            setAddCoupon(true);
          }}
          variant="outlined"
          color="neutral"
          startDecorator={<Add />}
        >
          Add Coupon
        </Button>
      </div>
      {failed && (
        <Alert color="danger" className="mt-5">
          The coupons could not be loaded. Please reload the page.
        </Alert>
      )}
      <div className="my-5 flex flex-wrap gap-5">
        {coupons.map((coupon: Coupon) => (
          <CouponCard
            key={coupon.coupon_id}
            coupon={coupon}
            token={token}
            reload={reload}
            setReload={setReload}
          />
        ))}
      </div>

      <Modal open={addCoupon} onClose={() => setAddCoupon(false)}>
        <CouponForm
          token={token}
          onSaved={() => {
            setAddCoupon(false);
            setReload(!reload);
          }}
        />
      </Modal>
    </div>
  );
}
