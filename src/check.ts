// Checks what is typed before it is sent, in the same way as the server.
import { texts } from "./texts.ts";

const { wrong } = texts;

export const clean = (value: string): string => value.replace(/\s+/g, " ").trim();
export const COUNTRIES = ["+91", "+44", "+65", "+971", "+1"];

// "098765-43210" with India chosen is "+919876543210". A number that starts with a plus says its
// country itself.
export function fullPhone(country: string, typed: string): { phone: string; wrong: string } {
  let number = typed.replace(/[^\d+]/g, "").replace(/^00/, "+").replace(/(?!^)\+/g, "");
  const bad = (text: string) => ({ phone: "", wrong: text });
  if (!/\d/.test(number)) return bad(wrong.phone);
  if (!number.startsWith("+")) {
    if (country === "other") return bad(wrong.phoneCountry);
    number = country === "+91" ? `+91${number.replace(/^0?(91)?0?(?=\d{10}$)/, "")}` : `${country}${number.replace(/^0/, "")}`;
  }
  number = number.replace(/^\+910(?=\d{10}$)/, "+91");
  if (number.startsWith("+91")) return /^\+91[6-9]\d{9}$/.test(number) ? { phone: number, wrong: "" } : bad(wrong.phoneTen);
  return /^\+[1-9]\d{7,14}$/.test(number) ? { phone: number, wrong: "" } : bad(wrong.phoneOther);
}

export const checkName = (value: string): string => (clean(value).length < 2 ? wrong.name : "");
export const checkEmail = (value: string): string =>
  !clean(value) ? wrong.email : /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@.,;<>()"\d]{2,}$/.test(value.trim()) && !/\.\.|\.@|@\.|@-/.test(value) ? "" : wrong.emailCheck;

export const cleanGstin = (value: string): string => value.replace(/\s/g, "").toUpperCase();
export const checkGstin = (value: string): string => (/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(cleanGstin(value)) ? "" : wrong.gstin);

export const cleanCode = (value: string): string => value.replace(/[^a-z\d]/gi, "").toUpperCase();
export const checkCode = (value: string): string => (cleanCode(value).length === 5 ? "" : wrong.code);
export const checkRooms = (value: string): string => (/^\d{1,3}$/.test(value.trim()) && Number(value) > 0 ? "" : wrong.rooms);
export const checkSomething = (text: string) => (value: string): string => (clean(value) ? "" : text);
