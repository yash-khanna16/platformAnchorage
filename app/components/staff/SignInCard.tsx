"use client";
import { Link } from "@mui/joy";
import NextLink from "next/link";
import React from "react";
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

type Props = { title: string; onSubmit?: () => void; children: React.ReactNode };

// The white card of the login page and the pages around it.
export default function SignInCard({ title, onSubmit, children }: Props) {
  return (
    <div className="flex justify-center items-center min-h-[100vh] max-[450px]:min-h-[100dvh]">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.();
        }}
        className="flex flex-col bg-white rounded-3xl shadow-xl border max-[450px]:rounded-none max-[450px]:border-0 shadow-slate-400 dark:shadow-black items-stretch space-y-7 md:space-y-8 pt-16 pb-10 px-10 max-[450px]:pt-10 max-[450px]:px-6 max-[450px]:w-full max-[450px]:min-h-[100dvh] w-[470px] max-w-full"
      >
        <div className="flex justify-center -mb-3 md:-mb-4">
          <Logo className="h-20" />
        </div>
        <h1 className="text-[32px] leading-10 font-medium text-center">{title}</h1>
        {children}
      </form>
    </div>
  );
}
