"use client";
import { fetchAllItems, saveCoupon, searchAllGuests } from "@/app/actions/api";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import {
  Alert,
  Autocomplete,
  Button,
  createFilterOptions,
  DialogTitle,
  FormControl,
  FormHelperText,
  FormLabel,
  Input,
  ModalClose,
  ModalDialog,
  Option,
  Select,
  Switch,
} from "@mui/joy";
import React, { useEffect, useMemo, useState } from "react";
import { Coupon } from "./page";

type Pick = { item_id: string; qty: string };
type Item = { item_id: string; name: string; category: string; category_id: string };
type Guest = { email: string; name: string; room: string };

const TYPES = [
  { value: "free_item", name: "Free item" },
  { value: "flat_discount", name: "Flat discount" },
  { value: "percentage_discount", name: "Percentage discount" },
];

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));
const picks = (list: { item_id: string; qty: number }[] = []): Pick[] =>
  list.map(({ item_id, qty }) => ({ item_id, qty: text(qty || 1) }));

const startForm = (coupon?: Coupon) => ({
  code: text(coupon?.code),
  coupon_type: text(coupon?.coupon_type) || "free_item",
  coupon_type_description: text(coupon?.coupon_type_description),
  description: text(coupon?.description),
  discount_value: text(coupon?.discount_value),
  percentage_discount: text(coupon?.percentage_discount),
  max_discount: text(coupon?.max_discount),
  min_order_value: text(coupon?.min_order_value),
  start_date: text(coupon?.start_date),
  end_date: text(coupon?.end_date),
  usage_limit: text(coupon?.usage_limit),
  user_usage_limit: text(coupon?.user_usage_limit),
  is_active: coupon ? coupon.is_active : true,
});
type Texts = Exclude<keyof ReturnType<typeof startForm>, "is_active">;

const searchGuests = createFilterOptions<Guest>({
  limit: 50,
  stringify: (guest) => `${guest.room} ${guest.name} ${guest.email}`,
});

// One form for a new coupon and for changing one. The server checks what is typed and says what is wrong.
export default function CouponForm({ token, coupon, onSaved }: { token: string; coupon?: Coupon; onSaved: () => void }) {
  const [form, setForm] = useState(() => startForm(coupon));
  const [freeItems, setFreeItems] = useState(() => picks(coupon?.free_items));
  const [onlyItems, setOnlyItems] = useState(() => picks(coupon?.applicable_items));
  const [onlyCategories, setOnlyCategories] = useState<string[]>(coupon?.applicable_categories ?? []);
  // Hand-picked guests are kept by email, so they stay on the coupon after their booking has ended.
  const [emails, setEmails] = useState<string[]>(coupon?.selectedGuests ?? []);
  const [everyone, setEveryone] = useState(emails.length === 0);
  const [items, setItems] = useState<Item[] | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    fetchAllItems(token)
      .then(setItems)
      .catch(() => setProblem("The menu could not be loaded. Please close this and try again."));
    searchAllGuests(token)
      .then((rows) => Array.isArray(rows) && setGuests(onePerEmail(rows)))
      .catch(() => setProblem("The list of guests could not be loaded. Please close this and try again."));
  }, [token]);

  const categoryIds = useMemo(() => new Map((items ?? []).map((item) => [item.category, item.category_id])), [items]);
  const nameOf = (id: string) =>
    items?.find((item) => item.item_id === id)?.name ?? coupon?.free_items.find((item) => item.item_id === id)?.name ?? "Deleted item";
  const guestOf = (email: string): Guest => guests.find((guest) => same(guest.email, email)) ?? { email, name: email, room: "" };

  const field = (name: Texts, label: string, props: React.ComponentProps<typeof Input> = {}, help?: string) => (
    <FormControl>
      <FormLabel>{label}</FormLabel>
      <Input name={name} value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} {...props} />
      {help && <FormHelperText>{help}</FormHelperText>}
    </FormControl>
  );

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!items || saving) return;
    if (!everyone && emails.length === 0) return setProblem("Please choose at least one guest, or let everyone use it.");
    const gone = onlyCategories.find((category) => !categoryIds.has(category));
    if (gone) return setProblem(`The category ${gone} has no items any more. Please remove it.`);
    if (sayViewOnly()) return;

    setSaving(true);
    setProblem("");
    try {
      const answer = await saveCoupon(token, {
        ...(coupon ? { coupon_id: coupon.coupon_id } : {}),
        ...form,
        free_items: freeItems,
        applicable_items: onlyItems,
        applicable_categories: onlyCategories.map((category) => categoryIds.get(category) as string),
        selectedGuests: everyone ? [] : emails.map((email) => ({ email })),
      });
      if (answer.ok) return onSaved();
      setProblem(answer.message);
    } catch {
      setProblem("The coupon was not saved. Please check the internet and try again.");
    }
    setSaving(false);
  };

  const dishes = (label: string, list: Pick[], setList: (list: Pick[]) => void, help: string) => (
    <FormControl className="sm:col-span-2">
      <FormLabel>{label}</FormLabel>
      <Autocomplete
        multiple
        options={(items ?? []).map((item) => item.item_id)}
        value={list.map((pick) => pick.item_id)}
        getOptionLabel={nameOf}
        onChange={(_, ids) => setList(ids.map((id) => list.find((pick) => pick.item_id === id) ?? { item_id: id, qty: "1" }))}
      />
      <FormHelperText>{help}</FormHelperText>
      {list.map((pick) => (
        <div key={pick.item_id} className="flex items-center justify-between mt-2 text-sm text-slate-700">
          <span>{nameOf(pick.item_id)}</span>
          <Input
            size="sm"
            type="number"
            startDecorator="Quantity"
            sx={{ width: 150 }}
            slotProps={{ input: { min: 1, "aria-label": `Quantity of ${nameOf(pick.item_id)}` } }}
            value={pick.qty}
            onChange={(event) => setList(list.map((other) => (other === pick ? { ...pick, qty: event.target.value } : other)))}
          />
        </div>
      ))}
    </FormControl>
  );

  return (
    <ModalDialog sx={{ width: 700, maxWidth: "95vw", overflowY: "auto" }}>
      <DialogTitle>
        <span className="font-semibold text-2xl">{coupon ? "Change Coupon" : "Add Coupon"}</span>
      </DialogTitle>
      <ModalClose />
      <form onSubmit={save} className="mt-4 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          {field("code", "Coupon Code", {
            required: true,
            placeholder: "WELCOME50",
            onChange: (event) => setForm({ ...form, code: event.target.value.toUpperCase() }),
          }, "Only staff see the code.")}
          <FormControl>
            <FormLabel>Coupon Type</FormLabel>
            <Select value={form.coupon_type} onChange={(_, value) => value && setForm({ ...form, coupon_type: value })}>
              {TYPES.map((type) => (
                <Option key={type.value} value={type.value}>
                  {type.name}
                </Option>
              ))}
            </Select>
          </FormControl>
          {field("coupon_type_description", "Title", { required: true, placeholder: "₹50 off your first order" }, "Guests see this.")}
          {field("description", "Text under the title", { required: true, placeholder: "On orders above ₹299" }, "Guests see this.")}

          {form.coupon_type === "free_item" && dishes("Free Items", freeItems, setFreeItems, "The guest gets these for free.")}
          {form.coupon_type === "flat_discount" && field("discount_value", "Discount", { required: true, placeholder: "₹50" })}
          {form.coupon_type === "percentage_discount" && (
            <>
              {field("percentage_discount", "Percentage", { required: true, placeholder: "10%" })}
              {field("max_discount", "Highest Discount", { placeholder: "No limit" })}
            </>
          )}
          {field("min_order_value", "Minimum Order", { placeholder: "No minimum" }, "Compared with the total in the cart, with GST.")}

          <FormControl className="sm:col-span-2">
            <FormLabel>Only for these categories</FormLabel>
            <Autocomplete
              multiple
              options={Array.from(categoryIds.keys())}
              value={onlyCategories}
              onChange={(_, value) => setOnlyCategories(value)}
            />
          </FormControl>
          {dishes("Only for these items", onlyItems, setOnlyItems, "The order needs one of these items, in this quantity or more, or one of the categories. Leave both empty for the whole menu.")}

          {field("start_date", "Start Date", { type: "date" }, "Empty: starts now.")}
          {field("end_date", "End Date", { type: "date" }, "Empty: no end. This day is included.")}
          {field("usage_limit", "Uses in total", { placeholder: "No limit" })}
          {field("user_usage_limit", "Uses per guest", { placeholder: "No limit" })}

          <FormControl>
            <FormLabel>Who can use it</FormLabel>
            <Select value={everyone ? "everyone" : "guests"} onChange={(_, value) => value && setEveryone(value === "everyone")}>
              <Option value="everyone">Everyone</Option>
              <Option value="guests">Only chosen guests</Option>
            </Select>
          </FormControl>
          <FormControl orientation="horizontal" sx={{ alignItems: "center", gap: 1.5, alignSelf: "end", minHeight: 36 }}>
            <Switch
              checked={form.is_active}
              onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
              slotProps={{ input: { "aria-label": "Coupon is on" } }}
            />
            <span className="text-sm text-slate-700">{form.is_active ? "The coupon is on" : "The coupon is off"}</span>
          </FormControl>
          {!everyone && (
            <FormControl className="sm:col-span-2">
              <FormLabel>Guests</FormLabel>
              <Autocomplete
                multiple
                placeholder="Search by name, room or email"
                options={guests}
                filterOptions={searchGuests}
                value={emails.map(guestOf)}
                isOptionEqualToValue={(a, b) => same(a.email, b.email)}
                getOptionKey={(guest) => guest.email}
                getOptionLabel={(guest) => `${guest.room} ${guest.name}`.trim()}
                onChange={(_, value) => setEmails(value.map((guest) => guest.email))}
              />
            </FormControl>
          )}
        </div>
        {problem && (
          <Alert color="danger" role="alert">
            {problem}
          </Alert>
        )}
        <div className="flex justify-end">
          <Button type="submit" loading={saving} disabled={!items}>
            Save
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// A guest can have several bookings. The running or latest one gives the room.
function onePerEmail(rows: any[]): Guest[] {
  const now = Date.now();
  const rank = (row: any) => (new Date(row.checkin).getTime() <= now && new Date(row.checkout).getTime() >= now ? Infinity : new Date(row.checkin).getTime());
  const guests = new Map<string, Guest>();
  [...rows]
    .filter((row) => row.guest_email)
    .sort((a, b) => (rank(a) === rank(b) ? 0 : rank(b) > rank(a) ? 1 : -1))
    .forEach((row) => {
      const key = row.guest_email.trim().toLowerCase();
      if (!guests.has(key)) guests.set(key, { email: row.guest_email, name: row.name ?? "", room: row.room ?? "" });
    });
  return Array.from(guests.values());
}
