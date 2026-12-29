import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "./theme/library-dark.css";
import favicon from '@/app/favicon.png'
import LibraryColours from "./theme/LibraryColours";
import { startTheme } from "./theme/startTheme";
import { startAccess } from "./lib/staff/startAccess";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Anchorage",
  description: "A hotel Management website",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
      <link rel="icon" href={favicon.src} />
      <script dangerouslySetInnerHTML={{ __html: startTheme }} />
      <script dangerouslySetInnerHTML={{ __html: startAccess }} />
      </head>
      <body className={inter.className}><LibraryColours>{children}</LibraryColours></body>

    </html>
  );
}
