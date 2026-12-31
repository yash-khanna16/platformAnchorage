"use client";
import { Add, Close, UnfoldMore } from "@mui/icons-material";
import { Autocomplete, Button, IconButton, Input, Option, Select } from "@mui/joy";
import React from "react";
import Box, { FIELD } from "./Box";
import { Condition, MessagesPage, momentOf, Text } from "./texts";

const MOST = 3;
const SELECT = `${FIELD} max-md:!text-[15px]`;
const STARTS = { text: "", rooms: "", number: "2", times: "22:00-06:00" };

type Props = { page: MessagesPage; message: Text; wrong?: string; onChange: (who: Condition[]) => void };

// Who gets a message: everybody, or only the guests that every condition fits.
export default function Conditions({ page, message, wrong, onChange }: Props) {
  const { who } = message;
  const { car } = momentOf(message, page);
  const free = page.conditions.filter(({ what }) => !who.some((one) => one.what === what) && !(car && what === "car"));
  const start = (what: string): Condition => {
    const { answers, value } = page.conditions.find((one) => one.what === what)!;
    return { what, is: Object.keys(answers)[0], value: value ? STARTS[value] : "" };
  };
  const put = (index: number, change: Partial<Condition>) => onChange(who.map((one, i) => (i === index ? { ...one, ...change } : one)));

  return (
    <Box
      title="For whom"
      wrong={wrong}
      end={
        who.length < MOST &&
        free.length > 0 && (
          <Button size="sm" variant="outlined" color="neutral" className="max-md:!min-h-[44px]" startDecorator={<Add />} onClick={() => onChange([...who, start(free[0].what)])}>
            {who.length > 0 || car ? "Add a condition" : "Only some guests"}
          </Button>
        )
      }
    >
      {(car || who.length === 0) && <p className="text-[15px] leading-[22px]">{car ? "Guests with a hotel car" : "Everybody"}</p>}
      {who.map((condition, i) => {
        const { what, is } = condition;
        const { answers, value: typed } = page.conditions.find((one) => one.what === what)!;
        return (
          <div key={what} className="mt-2.5 flex flex-wrap items-center gap-2.5 first:mt-0 max-md:gap-1.5">
            <Select value={what} className={`${SELECT} w-[114px] max-md:w-auto max-md:flex-[1_1_100px]`} slotProps={{ button: { "aria-label": "Condition" } }} onChange={(_, what) => what && put(i, start(what))}>
              {page.conditions
                .filter((one) => one.what === what || free.includes(one))
                .map(({ what, words }) => (
                  <Option key={what} value={what}>
                    {words}
                  </Option>
                ))}
            </Select>
            <Select value={is} className={`${SELECT} w-[150px] max-md:w-auto max-md:flex-[1_1_136px]`} slotProps={{ button: { "aria-label": "Is or is not" } }} onChange={(_, is) => is && put(i, { is })}>
              {Object.entries(answers).map(([is, [words]]) => (
                <Option key={is} value={is}>
                  {words}
                </Option>
              ))}
            </Select>
            {typed && <Value kind={typed} condition={condition} companies={page.companies} onChange={(value) => put(i, { value })} />}
            <IconButton variant="plain" color="neutral" aria-label="Take this condition away" className="!h-10 !w-10 max-md:!-mr-1.5 max-md:!h-11" onClick={() => onChange(who.filter((_, index) => index !== i))}>
              <Close sx={{ fontSize: 20 }} />
            </IconButton>
          </div>
        );
      })}
    </Box>
  );
}

type ValueProps = { kind: keyof typeof STARTS; condition: Condition; companies: string[]; onChange: (value: string) => void };

// What is typed behind a condition. On a phone it gets a line of its own.
function Value({ kind, condition: { value }, companies, onChange }: ValueProps) {
  const wide = "min-w-[150px] flex-1 max-md:order-1 max-md:min-w-full";
  if (kind === "text") {
    return (
      <Autocomplete
        freeSolo
        forcePopupIcon
        popupIcon={<UnfoldMore />}
        options={companies}
        inputValue={value}
        className={`${FIELD} ${wide}`}
        slotProps={{ input: { "aria-label": "Which", maxLength: 200 } }}
        onInputChange={(_, value) => onChange(value)}
      />
    );
  }
  if (kind === "times") {
    const times = value.split("-");
    const time = (at: 0 | 1, name: string) => (
      <Input
        type="time"
        value={times[at]}
        className={`${FIELD} w-[112px] md:!text-sm max-md:w-[132px]`}
        sx={{ "--Input-paddingInline": "8px" }}
        slotProps={{ input: { "aria-label": name } }}
        onChange={(event) => onChange((at === 0 ? [event.target.value, times[1]] : [times[0], event.target.value]).join("-"))}
      />
    );
    return (
      <span className="flex items-center gap-2 text-[15px] max-md:order-1 max-md:w-full">
        {time(0, "From")} and {time(1, "To")}
      </span>
    );
  }
  const isNumber = kind === "number";
  return (
    <Input
      value={value}
      placeholder={isNumber ? "" : "401, 402"}
      className={`${FIELD} ${isNumber ? "w-[72px]" : wide}`}
      slotProps={{ input: { "aria-label": "Which", maxLength: isNumber ? 3 : 200, inputMode: isNumber ? "numeric" : "text" } }}
      onChange={(event) => onChange(isNumber ? event.target.value.replace(/\D/g, "") : event.target.value)}
    />
  );
}
