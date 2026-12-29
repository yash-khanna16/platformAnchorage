import React from "react";
import logo from "@/app/assets/anchorage_logo1.png";
import logoDark from "@/app/assets/anchorage_logo_dark.png";

// `className` is its height.
export default function Logo({ className }: { className: string }) {
  return (
    <>
      <img src={logo.src} alt="Anchorage" className={`${className} dark:hidden`} />
      <img src={logoDark.src} alt="Anchorage" className={`hidden ${className} dark:block`} />
    </>
  );
}
