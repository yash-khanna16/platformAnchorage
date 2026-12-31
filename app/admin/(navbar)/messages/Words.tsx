"use client";
import { Add } from "@mui/icons-material";
import { Dropdown, Menu, MenuButton, MenuItem } from "@mui/joy";
import React, { useEffect, useLayoutEffect, useRef } from "react";
import Box from "./Box";
import type { MessagesPage } from "./texts";

// Both layers have to break their lines at the same places. An iPhone adds 3 px to the sides of a field.
const LAYER = "whitespace-pre-wrap p-3 text-[15px] leading-6 [grid-area:1/1] [overflow-wrap:anywhere] max-md:text-base max-md:leading-6";
const PIECE = /(\{[^{}]*\})/;

type Props = { page: MessagesPage; text: string; wrong?: string; onChange: (text: string) => void };

// The text with its fill-ins, which show up coloured. A field can't have colours, so they lie behind it.
export default function Words({ page, text, wrong, onChange }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<number | null>(null);

  // As high as its text. The layer behind it keeps the place meanwhile, so that the page doesn't jump.
  useLayoutEffect(() => {
    const field = area.current;
    if (!field) return;
    field.style.height = "0";
    field.style.height = `${field.scrollHeight}px`;
  }, [text]);

  // After Insert the next letter goes on right behind it.
  useEffect(() => {
    if (caret.current === null) return;
    const at = caret.current;
    caret.current = null;
    const wait = setTimeout(() => {
      area.current?.focus();
      area.current?.setSelectionRange(at, at);
    }, 50); // the menu gives the focus back to its button first
    return () => clearTimeout(wait);
  }, [text]);

  const put = (piece: string, from: number, to: number) => {
    caret.current = from + piece.length;
    onChange(text.slice(0, from) + piece + text.slice(to));
  };
  const insert = (word: string) => {
    const { selectionStart: from, selectionEnd: to } = area.current!;
    put(`${/\S$/.test(text.slice(0, from).replace(/[*("“]$/, "")) ? " " : ""}{${word}}${/^[\p{L}\d{]/u.test(text.slice(to)) ? " " : ""}`, from, to);
  };
  const onlyFor = (line: string) => {
    const from = text.lastIndexOf("\n", area.current!.selectionStart - 1) + 1;
    const before = /^\s*(\{only [^{}]*\}\s*)?/.exec(text.slice(from).split("\n")[0])![0]; // it takes the place of another one
    put(`{${line}} `, from, from + before.length);
  };

  // Both menus end where the box ends, so that the text stays in sight.
  const tools = useRef<HTMLSpanElement>(null);
  const toTheEnd = [{ name: "offset", options: { offset: ({ reference }: { reference: { width: number } }) => [(tools.current?.offsetWidth ?? 0) - reference.width, 4] } }];

  const button = "!text-sm max-md:!min-h-[44px]";
  const menu = "max-h-[396px] max-w-[calc(100vw-28px)] overflow-y-auto";
  const entry = "!min-h-[34px] !text-sm max-md:!min-h-[44px]";
  return (
    <Box
      title="Text"
      wrong={wrong}
      end={
        <span ref={tools} className="flex gap-2">
          <Dropdown>
            <MenuButton size="sm" className={button} startDecorator={<Add />}>
              Insert
            </MenuButton>
            <Menu placement="bottom-end" modifiers={toTheEnd} className={`${menu} w-[400px] max-md:w-[342px]`}>
              {page.fill_ins.map(({ word, label, example }) => (
                <MenuItem key={word} className={`${entry} !justify-between !gap-3.5`} onClick={() => insert(word)}>
                  <span className="shrink-0 font-medium">{label}</span>
                  <span className="min-w-0 truncate text-gray-600">{example}</span>
                </MenuItem>
              ))}
            </Menu>
          </Dropdown>
          <Dropdown>
            <MenuButton size="sm" className={button}>
              Only for some<span className="max-md:hidden">&nbsp;guests</span>
            </MenuButton>
            <Menu placement="bottom-end" className={`${menu} w-[260px]`} aria-label="This line only for guests">
              <li role="presentation" className="px-3 pb-1.5 pt-1 text-[13px] leading-[18px] text-gray-600">
                This line only for guests
              </li>
              {page.lines.map(({ word, label }) => (
                <MenuItem key={word} className={`${entry} !font-medium`} onClick={() => onlyFor(word)}>
                  {label}
                </MenuItem>
              ))}
            </Menu>
          </Dropdown>
        </span>
      }
    >
      <div className="grid rounded-lg border border-gray-300 bg-white focus-within:outline focus-within:outline-2 focus-within:outline-[#0B6BCB]">
        <div aria-hidden="true" className={`${LAYER} min-h-[200px] text-transparent supports-[-webkit-touch-callout:none]:px-[15px]`}>
          {text.split(PIECE).map((piece, i) =>
            PIECE.test(piece) ? (
              <span key={i} className={`rounded ${piece.startsWith("{only ") ? "bg-tint-new" : "bg-tint-when"}`}>
                {piece}
              </span>
            ) : (
              piece
            )
          )}
          {"\u200b"}
        </div>
        <textarea
          ref={area}
          aria-label="Text"
          value={text}
          onChange={(event) => onChange(event.target.value)}
          className={`${LAYER} relative m-0 min-h-full w-full resize-none overflow-hidden border-0 bg-transparent text-ink outline-none`}
        />
      </div>
      {!wrong && <p className="mt-2 text-sm text-gray-600">A line is left out when we don&apos;t know what belongs in it, for example the car.</p>}
    </Box>
  );
}
