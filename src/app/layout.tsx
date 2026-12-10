import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppStateProvider } from "@/context/app-state";
import { Shell, type ShortlistSummaryItem } from "@/components/shell";
import { LISTINGS } from "@/data/listings";
import { DISCOUNT_STORES } from "@/data/lifestyle";
import { calculateTrueCost, formatAed } from "@/lib/domain";

const LISTING_INDEX: Record<string, ShortlistSummaryItem> = Object.fromEntries(
  LISTINGS.map((item) => {
    const plan = item.conditions.acceptedCheques.includes(4)
      ? 4
      : item.conditions.acceptedCheques[0];
    const monthly = calculateTrueCost(item, plan).trueMonthlyAed;
    return [
      item.id,
      {
        id: item.id,
        title: item.title,
        subtitle: `${item.neighborhood} · ${formatAed(monthly)}/mo`,
        href: `/listings/${item.id}`,
      },
    ];
  })
);

const DEAL_INDEX: Record<string, ShortlistSummaryItem> = Object.fromEntries(
  DISCOUNT_STORES.map((deal) => [
    deal.id,
    {
      id: deal.id,
      title: deal.brand,
      subtitle: `${deal.discountLabel} (${deal.promoCode})`,
      href: "/lifestyle?tab=deals",
    },
  ])
);

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sakan — Verified UAE Housing, Roommates & Everyday Living",
  description:
    "Find verified student and young-professional housing across Dubai, Abu Dhabi, and Sharjah with upfront AED cost breakdowns, roommate matching, and transit guides.",
};

export const viewport: Viewport = {
  themeColor: "#FAF8F5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased">
        <AppStateProvider>
          <Shell listingIndex={LISTING_INDEX} dealIndex={DEAL_INDEX}>
            {children}
          </Shell>
        </AppStateProvider>
      </body>
    </html>
  );
}
