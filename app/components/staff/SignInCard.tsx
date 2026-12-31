"use client";
import SnowText from "@/app/snow/SnowText";
import { Link } from "@mui/joy";
import NextLink from "next/link";
import React from "react";
import type { Brand } from "@/app/lib/brand";
import Companies from "../brand/Companies";
import Logo from "../Logo";

// The email moves along from the login page to "Forgot password?" and back.
export const typed = { email: "" };

export function CardLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link component={NextLink} href={href} level="title-sm" className={`min-h-[44px] px-3 ${className}`}>
      {children}
    </Link>
  );
}

type Props = { title: string; onSubmit?: () => void; brand?: Brand | null; children: React.ReactNode };

const FORM = "flex flex-col items-stretch space-y-7 md:space-y-8";
const PAGE = "flex justify-center items-center min-h-[100vh] max-[450px]:min-h-[100dvh]";
const CARD =
  // On a phone the card is the page. Its "shadow" carries its colour on behind the buttons of an iPhone's Safari.
  "bg-white rounded-3xl shadow-xl border shadow-slate-400 dark:shadow-black max-[450px]:rounded-none max-[450px]:border-0 max-[450px]:w-full max-[450px]:min-h-[100dvh] max-[450px]:[box-shadow:0_98px_rgb(var(--bg-white))] w-[470px] max-w-full";

// The white card of the login page and the pages around it. With `brand` it also says whose house
// this is and who stays here: beside the form on a computer, around it on a phone.
export default function SignInCard({ title, onSubmit, brand, children }: Props) {
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit?.();
  };
  const heading = <h1 className="text-[32px] leading-10 font-medium text-center"><SnowText>{title}</SnowText></h1>;

  if (!brand) {
    return (
      <div className={PAGE}>
        <form noValidate onSubmit={submit} className={`${FORM} ${CARD} pt-16 pb-10 px-10 max-[450px]:pt-10 max-[450px]:px-6`}>
          <div className="flex justify-center -mb-3 md:-mb-4">
            <Logo className="h-20" />
          </div>
          {heading}
          {children}
        </form>
      </div>
    );
  }

  const { name, since, companies } = brand;
  return (
    <div className={`${PAGE} lg:p-6`}>
      <div className={`${CARD} grid grid-cols-1 grid-rows-[auto_auto_1fr] overflow-hidden lg:w-[960px] lg:min-h-[560px] lg:grid-cols-2 lg:grid-rows-[1fr_auto]`}>
        <div className="flex flex-col items-center justify-center pt-10 max-[450px]:pt-8 lg:bg-slate-50 lg:p-10">
          {/* The light picture has a white ground, which must not show on the grey. */}
          <Logo className="h-16 lg:h-24 mix-blend-multiply dark:mix-blend-normal" />
          <p className="mt-3 text-xl font-semibold text-slate-800 lg:mt-6 lg:text-[32px] lg:leading-10"><SnowText>{name}</SnowText></p>
          {since && <p className="text-gray-600 lg:mt-1 lg:text-lg">Since {since}</p>}
        </div>
        <form noValidate onSubmit={submit} className={`${FORM} justify-center px-10 pt-7 pb-8 max-[450px]:px-6 lg:row-span-2 lg:py-12`}>
          {heading}
          {children}
        </form>
        {companies.length > 0 && (
          <section className="min-w-0 self-end pb-8 pt-2 lg:bg-slate-50 lg:pb-10">
            <h2 className="mb-3 text-center text-sm text-gray-600">Companies that stay with us</h2>
            <Companies companies={companies} />
          </section>
        )}
      </div>
    </div>
  );
}
