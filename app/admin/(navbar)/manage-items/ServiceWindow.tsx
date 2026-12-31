"use client";
import React, { useState } from "react";
import {
  Autocomplete, Button, Checkbox, DialogContent, DialogTitle, FormControl, FormHelperText, FormLabel, IconButton, Input, Modal, ModalDialog, Radio, RadioGroup,
} from "@mui/joy";
import { UnfoldMore } from "@mui/icons-material";
import { putItem } from "@/app/actions/api";
import ServiceIcon, { ICONS } from "@/app/components/orders/ServiceIcon";
import { sayViewOnly } from "@/app/lib/staff/useAccess";
import { MenuItem, saveChange, Service, serviceOf } from "./items";

type Props = {
  item: MenuItem; // as the page shows it. A new one has no id yet.
  groups: string[];
  category?: React.ReactNode; // the field of the Add window, which leads back to food
  token: string;
  onClose: () => void;
  onSaved: (message: string, item?: MenuItem) => void;
  onProblem: (message: string) => void;
};

// As it is typed.
const fieldsOf = (item: MenuItem) => {
  const { group, icon, many, ask, choices, time, now, hours } = serviceOf(item);
  const number = (value: number) => (item.item_id || value ? String(value) : ""); // a new one starts empty
  return {
    name: item.name,
    price: number(item.price),
    base_price: number(item.base_price),
    time_to_prepare: number(item.time_to_prepare),
    description: item.description ?? "",
    group: item.item_id ? group : "",
    icon,
    many,
    ask,
    choices: choices.join(", "),
    time,
    now,
    limited: hours !== null,
    from: hours?.from ?? "09:00",
    to: hours?.to ?? "18:00",
  };
};
type Fields = ReturnType<typeof fieldsOf>;

function read(fields: Fields, item: MenuItem) {
  const service: Service = {
    group: fields.group.trim(),
    place: serviceOf(item).place,
    icon: fields.icon,
    many: fields.many,
    ask: fields.ask.trim(),
    choices: Array.from(new Set(fields.choices.split(",").map((choice) => choice.trim()).filter(Boolean))),
    time: fields.time,
    now: fields.time && fields.now,
    hours: fields.limited ? { from: fields.from, to: fields.to } : null,
  };
  return {
    name: fields.name.trim(),
    price: Number(fields.price),
    base_price: Number(fields.base_price),
    time_to_prepare: Number(fields.time_to_prepare),
    description: fields.description.trim(),
    service,
  };
}

// Only what is different from what the page shows.
function changesOf(fields: Fields, item: MenuItem): Partial<MenuItem> {
  const before = { ...item, description: item.description ?? "", service: serviceOf(item) };
  return Object.fromEntries(Object.entries(read(fields, item)).filter(([field, value]) => JSON.stringify(value) !== JSON.stringify(before[field as keyof MenuItem])));
}

// Everything about one service: what it costs, what the guest is asked, when it is there.
export default function ServiceWindow({ item: opened, groups, category, token, onClose, onSaved, onProblem }: Props) {
  const isNew = !opened.item_id;
  const [item, setItem] = useState(opened);
  const [fields, setFields] = useState(() => fieldsOf(opened));
  const [busy, setBusy] = useState(false);
  const type = (change: Partial<Fields>) => setFields((now) => ({ ...now, ...change }));
  const changed = Object.keys(changesOf(fields, item)).length > 0;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || sayViewOnly()) return;
    if (fields.limited && fields.from === fields.to) return onProblem("The two times are the same.");
    if (!isNew && !changed) return onClose();
    setBusy(true);
    try {
      if (isNew) {
        const { service, ...rest } = read(fields, item);
        await putItem(token, { ...item, ...rest, service, type: "veg" });
        onSaved(`${rest.name} added`);
      } else {
        const { item: saved, clash } = await saveChange(item, changesOf(fields, item));
        if (clash) {
          // Shows what is saved now. What was typed is not kept, so that nobody saves over it unseen.
          setItem({ ...item, ...saved });
          setFields(fieldsOf({ ...item, ...saved }));
          onProblem("Not saved. Somebody else just changed this. These are the values now.");
        } else onSaved(`${saved.name} saved`, saved);
      }
    } catch (error) {
      onProblem(isNew ? "Not added. Please check the list and try again." : (error as Error).message); // the window stays open with what was typed
    }
    setBusy(false);
  };

  const text = (field: "name" | "description" | "ask" | "choices", more: object = {}) => (
    <Input name={field} value={fields[field]} onChange={(event) => type({ [field]: event.target.value })} {...more} />
  );
  const number = (field: "price" | "base_price" | "time_to_prepare") => (
    <Input
      name={field}
      type="number"
      required
      slotProps={{ input: { min: 0, step: 1 } }}
      onWheel={(event) => (event.target as HTMLElement).blur()}
      value={fields[field]}
      onChange={(event) => type({ [field]: event.target.value })}
    />
  );
  const time = (field: "from" | "to") => (
    <Input
      name={field}
      type="time"
      required
      value={fields[field]}
      onChange={(event) => type({ [field]: event.target.value })}
      slotProps={{ input: { "aria-label": `Hours, ${field}` } }}
      sx={{ width: 136, "--Input-paddingInline": "8px" }}
    />
  );

  return (
    <Modal
      open
      onClose={() => {
        if (busy) return;
        // A tap beside the window must not throw away what was typed without a word.
        if (isNew ? fields.name || fields.price : changed) return onProblem(`Not saved yet. Press ${isNew ? "Add Item" : "Save"} or Cancel.`);
        onClose();
      }}
    >
      <ModalDialog size="lg" sx={{ width: 800, maxWidth: "calc(100vw - 24px)", padding: 3 }}>
        <DialogTitle>
          <span className="text-2xl">{isNew ? "Add New Item" : "Edit Item"}</span>
        </DialogTitle>
        <DialogContent>
          <form onSubmit={save} className="pt-2">
            <div className="grid grid-cols-2 gap-x-5 gap-y-4 max-sm:grid-cols-1">
              <FormControl size="lg">
                <FormLabel>Item Name</FormLabel>
                {text("name", { required: true, autoFocus: !isNew || !item.name, placeholder: "Fresh towels" })}
              </FormControl>
              {category}
              <FormControl size="lg">
                <FormLabel>Group</FormLabel>
                <Autocomplete
                  name="group"
                  freeSolo
                  forcePopupIcon
                  popupIcon={<UnfoldMore />}
                  required
                  placeholder="For your room"
                  options={groups}
                  inputValue={fields.group}
                  onInputChange={(_, group) => type({ group })}
                  slotProps={{ input: { maxLength: 40 } }}
                />
              </FormControl>
              <FormControl size="lg">
                <FormLabel>Item Price</FormLabel>
                {number("price")}
                <FormHelperText>0 means free</FormHelperText>
              </FormControl>
              <FormControl size="lg">
                <FormLabel>Base Price</FormLabel>
                {number("base_price")}
              </FormControl>
              <div>
                <div className="mb-3 text-base font-medium text-ink">Ask the guest</div>
                <div className="flex flex-wrap gap-x-7 gap-y-3">
                  <Checkbox label="How many" checked={fields.many} onChange={(event) => type({ many: event.target.checked })} />
                  <Checkbox label="Time" checked={fields.time} onChange={(event) => type({ time: event.target.checked })} />
                  <Checkbox label="or “Now”" disabled={!fields.time} checked={fields.time && fields.now} onChange={(event) => type({ now: event.target.checked })} />
                </div>
              </div>
              <FormControl size="lg">
                <FormLabel>Time needed (in mins)</FormLabel>
                {number("time_to_prepare")}
                {fields.time && <FormHelperText>Rings again this long before the time</FormHelperText>}
              </FormControl>
              <FormControl size="lg">
                <FormLabel>Question</FormLabel>
                {text("ask", { placeholder: "Which one?", slotProps: { input: { maxLength: 60 } } })}
              </FormControl>
              <FormControl size="lg">
                <FormLabel>Choices</FormLabel>
                {text("choices", { placeholder: "Terminal 1, Terminal 2" })}
              </FormControl>
              <div className="sm:col-span-2">
                <div id="service-hours" className="mb-1 text-base font-medium text-ink">Hours</div>
                <div className="flex min-h-10 flex-wrap items-center gap-x-7 gap-y-3">
                  <RadioGroup
                    orientation="horizontal"
                    aria-labelledby="service-hours"
                    name="hours"
                    value={fields.limited ? "limited" : "always"}
                    onChange={(event) => type({ limited: event.target.value === "limited" })}
                    sx={{ gap: 3.5 }}
                  >
                    <Radio value="always" label="Day and night" />
                    <Radio value="limited" label="From, to" />
                  </RadioGroup>
                  {fields.limited && (
                    <div className="flex items-center gap-3">
                      {time("from")} to {time("to")}
                    </div>
                  )}
                </div>
              </div>
              <FormControl size="lg" className="sm:col-span-2">
                <FormLabel>Description</FormLabel>
                {text("description", { placeholder: "A few words for the guest, if needed" })}
              </FormControl>
              <div className="sm:col-span-2">
                <div className="mb-2 text-base font-medium text-ink">Icon</div>
                <div className="flex flex-wrap gap-1.5">
                  {ICONS.map((icon) => (
                    <IconButton
                      key={icon}
                      size="lg"
                      variant={icon === fields.icon ? "soft" : "outlined"}
                      color={icon === fields.icon ? "primary" : "neutral"}
                      aria-label={icon[0].toUpperCase() + icon.slice(1)}
                      aria-pressed={icon === fields.icon}
                      onClick={() => type({ icon })}
                    >
                      <ServiceIcon name={icon} size={24} />
                    </IconButton>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button size="lg" variant="outlined" color="neutral" disabled={busy} onClick={onClose}>
                Cancel
              </Button>
              <Button size="lg" loading={busy} type="submit" sx={{ minWidth: 120 }}>
                {isNew ? "Add Item" : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </ModalDialog>
    </Modal>
  );
}
