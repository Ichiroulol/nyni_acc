"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  Bookmark,
  Compass,
  Home,
  MessageCircle,
  Search,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAppState } from "@/context/app-state";

export interface ShortlistSummaryItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

const NAV_ITEMS = [
  { href: "/explore", label: "Explore", icon: Search },
  { href: "/roommates", label: "Roommates", icon: Users },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/lifestyle", label: "Lifestyle", icon: Compass },
] as const;

export function Shell({
  children,
  listingIndex = {},
  dealIndex = {},
}: {
  children: ReactNode;
  listingIndex?: Record<string, ShortlistSummaryItem>;
  dealIndex?: Record<string, ShortlistSummaryItem>;
}) {
  const pathname = usePathname() || "/";
  const {
    savedListingIds,
    savedDealIds,
    toggleSavedListing,
    toggleSavedDeal,
    unreadMessagesCount,
    isMobileThreadOpen,
    isShortlistOpen,
    setShortlistOpen,
  } = useAppState();

  const savedTotal = savedListingIds.length + savedDealIds.length;
  const isMessagesRoute = pathname.startsWith("/messages");
  const isListingDetail = pathname.startsWith("/listings/");
  const hideMobileChrome = isMobileThreadOpen;
  const hideBottomBar = isMobileThreadOpen || isListingDetail;

  useEffect(() => {
    if (!isShortlistOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShortlistOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isShortlistOpen, setShortlistOpen]);

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF8F5] text-[#14191F]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-[#0F5C5C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none"
      >
        Skip to main content
      </a>

      {/* Top Navigation: 72px on desktop/tablet, 56px on phone (hidden inside active mobile DM thread) */}
      <header
        className={`${
          hideMobileChrome ? "hidden md:block" : "block"
        } sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FAF8F5]/95 backdrop-blur-sm`}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:h-[72px] md:px-8">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#14191F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F5C5C] rounded"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F5C5C] text-white">
                <Home className="h-4 w-4" aria-hidden="true" />
              </span>
              <span translate="no">Sakan</span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-2">
              {NAV_ITEMS.map((item) => {
                const active = pathname.startsWith(item.href);
                const isMessages = item.href === "/messages";
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`btn-tactile relative inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C] ${
                      active
                        ? "bg-[#EFECE6] text-[#14191F] font-semibold"
                        : "text-[#4A525D] hover:bg-[#F2EEE8] hover:text-[#14191F]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isMessages && unreadMessagesCount > 0 && (
                      <span className="tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0F5C5C] px-1.5 font-mono text-[11px] font-semibold text-white">
                        {unreadMessagesCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            aria-label="Saved shortlist"
            onClick={() => setShortlistOpen(true)}
            className="btn-tactile inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-3.5 py-2 text-sm font-medium text-[#14191F] hover:border-[#0F5C5C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
          >
            <Bookmark className="h-4 w-4 text-[#0F5C5C]" aria-hidden="true" />
            <span>Saved</span>
            <span className="tabular-nums rounded-full bg-[#F2EEE8] px-2 py-0.5 font-mono text-xs font-semibold text-[#14191F]">
              {savedTotal}
            </span>
          </button>
        </div>
      </header>

      <main
        id="main-content"
        className={`flex-1 min-w-0 ${hideBottomBar ? "" : "pb-20 md:pb-0"}`}
      >
        {children}
      </main>

      {!isMessagesRoute && (
        <footer className="hidden md:block border-t border-[#E5E0D8] bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-8 py-12 md:grid-cols-3">
            <div>
              <p className="text-base font-bold text-[#14191F]" translate="no">
                Sakan UAE
              </p>
              <p className="mt-2 max-w-xs text-sm leading-6 text-[#4A525D]">
                Verified housing, true AED monthly cost breakdowns, roommate matching, and everyday
                UAE student resources.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#14191F]">Explore</p>
              <ul className="mt-3 space-y-2 text-sm text-[#4A525D]">
                <li>
                  <Link href="/explore" className="hover:text-[#14191F]">
                    Verified accommodations
                  </Link>
                </li>
                <li>
                  <Link href="/roommates" className="hover:text-[#14191F]">
                    Roommate compatibility
                  </Link>
                </li>
                <li>
                  <Link href="/messages" className="hover:text-[#14191F]">
                    Real-time messages
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#14191F]">UAE Living</p>
              <ul className="mt-3 space-y-2 text-sm text-[#4A525D]">
                <li>
                  <Link href="/lifestyle?tab=transit" className="hover:text-[#14191F]">
                    Metro, Tram &amp; Bus routes
                  </Link>
                </li>
                <li>
                  <Link href="/lifestyle?tab=food" className="hover:text-[#14191F]">
                    Affordable meals
                  </Link>
                </li>
                <li>
                  <Link href="/lifestyle?tab=deals" className="hover:text-[#14191F]">
                    Student &amp; youth discounts
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-[#E5E0D8] px-8 py-4 text-xs text-[#6E7781] max-w-7xl mx-auto flex justify-between">
            <span>Prototype build — curated UAE sample listings</span>
            <span>Dubai · Abu Dhabi · Sharjah</span>
          </div>
        </footer>
      )}

      {/* Mobile Fixed Bottom Tab Bar */}
      {!hideBottomBar && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E0D8] bg-white/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-4 px-2 py-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              const isMessages = item.href === "/messages";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`btn-tactile relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-[#0F5C5C] ${
                    active ? "text-[#0F5C5C] font-semibold" : "text-[#4A525D]"
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {isMessages && unreadMessagesCount > 0 && (
                      <span
                        aria-label={`${unreadMessagesCount} unread messages`}
                        className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0F5C5C] px-1 font-mono text-[10px] font-semibold text-white"
                      >
                        {unreadMessagesCount}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {/* Responsive Shortlist Drawer (Slide-over on PC, Bottom Sheet on Mobile) */}
      {isShortlistOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end md:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label="Saved shortlist"
        >
          <div
            aria-hidden="true"
            onClick={() => setShortlistOpen(false)}
            className="motion-scrim fixed inset-0 bg-[#14191F]/40"
          />
          <div className="motion-sheet-up md:motion-drawer-right relative z-10 flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-white shadow-flat-card md:max-h-none md:w-[400px] md:rounded-none md:border-l md:border-[#E5E0D8]">
            <div className="flex items-center justify-between border-b border-[#E5E0D8] px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-[#14191F]">Saved Shortlist</h2>
                <p className="text-xs text-[#6E7781]">
                  {savedTotal} {savedTotal === 1 ? "item" : "items"} saved on this device
                </p>
              </div>
              <button
                type="button"
                aria-label="Close shortlist"
                onClick={() => setShortlistOpen(false)}
                className="btn-tactile flex h-11 w-11 items-center justify-center rounded-lg text-[#4A525D] hover:bg-[#F2EEE8] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-6">
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E7781]">
                  Saved Homes ({savedListingIds.length})
                </h3>
                {savedListingIds.length === 0 ? (
                  <p className="mt-2 text-sm text-[#4A525D]">
                    No saved homes yet.{" "}
                    <Link
                      href="/explore"
                      onClick={() => setShortlistOpen(false)}
                      className="font-medium text-[#0F5C5C] underline"
                    >
                      Browse listings
                    </Link>
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {savedListingIds.map((id) => {
                      const info = listingIndex[id];
                      return (
                        <li
                          key={id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <Link
                              href={info?.href ?? `/listings/${id}`}
                              onClick={() => setShortlistOpen(false)}
                              className="block truncate text-sm font-semibold text-[#14191F] hover:text-[#0F5C5C]"
                            >
                              {info?.title ?? id}
                            </Link>
                            {info?.subtitle && (
                              <p className="truncate text-xs text-[#4A525D]">{info.subtitle}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${info?.title ?? id} from shortlist`}
                            onClick={() => toggleSavedListing(id)}
                            className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#6E7781] hover:bg-white hover:text-[#14191F]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E7781]">
                  Saved Student Deals ({savedDealIds.length})
                </h3>
                {savedDealIds.length === 0 ? (
                  <p className="mt-2 text-sm text-[#4A525D]">
                    No saved deals yet.{" "}
                    <Link
                      href="/lifestyle?tab=deals"
                      onClick={() => setShortlistOpen(false)}
                      className="font-medium text-[#0F5C5C] underline"
                    >
                      View discounts
                    </Link>
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {savedDealIds.map((id) => {
                      const info = dealIndex[id];
                      return (
                        <li
                          key={id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] p-3"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <Tag className="h-4 w-4 shrink-0 text-[#C86D4B]" aria-hidden="true" />
                            <div className="min-w-0">
                              <Link
                                href={info?.href ?? "/lifestyle?tab=deals"}
                                onClick={() => setShortlistOpen(false)}
                                className="block truncate text-sm font-semibold text-[#14191F] hover:text-[#0F5C5C]"
                              >
                                {info?.title ?? id}
                              </Link>
                              {info?.subtitle && (
                                <p className="truncate text-xs text-[#4A525D]">{info.subtitle}</p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${info?.title ?? id} deal`}
                            onClick={() => toggleSavedDeal(id)}
                            className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#6E7781] hover:bg-white hover:text-[#14191F]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
