"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  Bookmark,
  Compass,
  MessageCircle,
  PlusSquare,
  Search,
  Tag,
  Trash2,
  User,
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
    authUser,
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
    <div className="min-h-dvh flex flex-col bg-[#FDF6EE] text-[#2B2732]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#0B5D5D] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none"
      >
        Skip to main content
      </a>

      {/* Top Nav: standard bar on mobile, sculpted puffy clay capsule on PC anchored cleanly at sticky top-0 */}
      <header
        className={`${
          hideMobileChrome ? "hidden md:block" : "block"
        } sticky top-0 z-40 border-b border-[#EAE0D5] bg-white/95 backdrop-blur-md md:border-b-0 md:bg-transparent md:px-6 md:pt-3 md:pb-2 md:backdrop-blur-none md:pointer-events-none`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:pointer-events-auto md:h-16 md:max-w-6xl md:rounded-[28px] md:bg-white/95 md:px-5 md:clay-pill">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 rounded-full pl-1 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D]"
          >
            <img
              src="/brand/propsearch-logo.png"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 rounded-full bg-white object-cover shadow-flat-card"
            />
            <span
              translate="no"
              className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-[#2B2732]"
            >
              PropSearch
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:inline-flex items-center gap-1 rounded-full bg-[#F7EFE6] p-1 shadow-[inset_2px_2px_5px_rgba(176,146,118,0.16),inset_-2px_-2px_5px_rgba(255,255,255,0.8)]"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname.startsWith(item.href);
              const isMessages = item.href === "/messages";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`btn-tactile inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D] ${
                    active
                      ? "clay-teal font-semibold text-white"
                      : "font-medium text-[#4B4554] hover:bg-white hover:text-[#2B2732]"
                  }`}
                >
                  <span>{item.label}</span>
                  {isMessages && unreadMessagesCount > 0 && (
                    <span
                      className={`tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-full px-2 font-mono text-[11px] font-semibold ${
                        active ? "bg-white text-[#0B5D5D]" : "bg-[#0B5D5D] text-white"
                      }`}
                    >
                      {unreadMessagesCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/host"
              className="btn-tactile hidden lg:inline-flex h-9 items-center gap-2 rounded-full bg-[#F7EFE6] px-3 text-sm font-semibold whitespace-nowrap text-[#2B2732] shadow-flat-card hover:bg-[#DFF4EC] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D]"
            >
              <PlusSquare className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
              <span>List home</span>
            </Link>

            <Link
              href="/account"
              aria-label="Account"
              className="btn-tactile inline-flex h-9 items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold whitespace-nowrap text-[#2B2732] shadow-flat-card hover:bg-[#E2F1FA] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D]"
            >
              {authUser ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full clay-teal text-xs font-semibold text-white">
                  {authUser.name[0]?.toUpperCase() ?? "U"}
                </span>
              ) : (
                <User className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {authUser ? authUser.name.split(" ")[0] : "Account"}
              </span>
            </Link>

            <button
              type="button"
              aria-label="Saved shortlist"
              onClick={() => setShortlistOpen(true)}
              className="btn-tactile inline-flex h-9 items-center gap-2 rounded-full bg-white px-3 sm:px-4 text-sm font-semibold whitespace-nowrap text-[#2B2732] shadow-flat-card hover:bg-[#FFE8D9] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D]"
            >
              <Bookmark className="h-4 w-4 text-[#C24D32]" aria-hidden="true" />
              <span className="hidden sm:inline">Saved</span>
              <span className="tabular-nums rounded-full bg-[#FFE8D9] px-2 py-0 font-mono text-xs font-semibold leading-5 text-[#2B2732]">
                {savedTotal}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className={`flex-1 min-w-0 ${hideBottomBar ? "" : "pb-20 md:pb-0"}`}
      >
        {children}
      </main>

      {!isMessagesRoute && (
        <footer className="hidden md:block border-t border-[#EBEBEB] bg-[#F7F7F5]">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-8 py-12 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3">
                <img
                  src="/brand/propsearch-logo.png"
                  alt=""
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-lg border border-[#E6E4DF] bg-white object-cover"
                />
                <p className="text-base font-semibold tracking-[-0.02em] text-[#111827]" translate="no">
                  PropSearch Dubai
                </p>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-6 text-[#4B5563]">
                Verified housing, true AED monthly cost breakdowns, roommate matching, and everyday
                Dubai student resources.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827]">Explore</p>
              <ul className="mt-3 space-y-2 text-sm text-[#4B5563]">
                <li>
                  <Link href="/explore" className="hover:text-[#111827]">
                    Verified accommodations
                  </Link>
                </li>
                <li>
                  <Link href="/roommates" className="hover:text-[#111827]">
                    Roommate compatibility
                  </Link>
                </li>
                <li>
                  <Link href="/messages" className="hover:text-[#111827]">
                    Real-time messages
                  </Link>
                </li>
                <li>
                  <Link href="/host" className="hover:text-[#111827]">
                    List a Dubai property
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827]">Dubai Living</p>
              <ul className="mt-3 space-y-2 text-sm text-[#4B5563]">
                <li>
                  <Link href="/lifestyle?tab=transit" className="hover:text-[#111827]">
                    Metro, Tram &amp; Bus routes
                  </Link>
                </li>
                <li>
                  <Link href="/lifestyle?tab=food" className="hover:text-[#111827]">
                    Affordable meals
                  </Link>
                </li>
                <li>
                  <Link href="/lifestyle?tab=deals" className="hover:text-[#111827]">
                    Student &amp; youth discounts
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-[#EBEBEB] px-8 py-4 text-xs text-[#6B7280] max-w-7xl mx-auto flex justify-between">
            <span>PropSearch Dubai · Verified sample &amp; host listings</span>
            <span>JLT · Marina · Business Bay · DIFC · DSO</span>
          </div>
        </footer>
      )}

      {/* Mobile Fixed Bottom Tab Bar */}
      {!hideBottomBar && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[#EBEBEB] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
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
                  className={`btn-tactile relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                    active ? "text-[#0B5D5D] font-semibold" : "text-[#4B5563]"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-[2px] w-8 rounded-full bg-[#0B5D5D]"
                    />
                  )}
                  <span className="relative">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {isMessages && unreadMessagesCount > 0 && (
                      <span
                        aria-label={`${unreadMessagesCount} unread messages`}
                        className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0B5D5D] px-1 font-mono text-[10px] font-semibold text-white"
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
            className="motion-scrim fixed inset-0 bg-[#111827]/40"
          />
          <div className="motion-sheet-up md:motion-drawer-right relative z-10 flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-white shadow-corporate-hover md:max-h-none md:w-[400px] md:rounded-none md:border-l md:border-[#EBEBEB]">
            <div className="flex items-center justify-between border-b border-[#EBEBEB] px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-[#111827]">Saved Shortlist</h2>
                <p className="text-xs text-[#6B7280]">
                  {savedTotal} {savedTotal === 1 ? "item" : "items"} saved on this device
                </p>
              </div>
              <button
                type="button"
                aria-label="Close shortlist"
                onClick={() => setShortlistOpen(false)}
                className="btn-tactile flex h-11 w-11 items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F7F7F5] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-6">
              <section>
                <h3 className="text-xs font-semibold text-[#6B7280]">
                  Saved homes ({savedListingIds.length})
                </h3>
                {savedListingIds.length === 0 ? (
                  <p className="mt-2 text-sm text-[#4B5563]">
                    No saved homes yet.{" "}
                    <Link
                      href="/explore"
                      onClick={() => setShortlistOpen(false)}
                      className="font-medium text-[#0B5D5D] underline"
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
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E4DF] bg-[#F7F7F5] p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <Link
                              href={info?.href ?? `/listings/${id}`}
                              onClick={() => setShortlistOpen(false)}
                              className="block truncate text-sm font-semibold text-[#111827] hover:text-[#0B5D5D]"
                            >
                              {info?.title ?? id}
                            </Link>
                            {info?.subtitle && (
                              <p className="truncate text-xs text-[#4B5563]">{info.subtitle}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${info?.title ?? id} from shortlist`}
                            onClick={() => toggleSavedListing(id)}
                            className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#6B7280] hover:bg-white hover:text-[#111827]"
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
                <h3 className="text-xs font-semibold text-[#6B7280]">
                  Saved student deals ({savedDealIds.length})
                </h3>
                {savedDealIds.length === 0 ? (
                  <p className="mt-2 text-sm text-[#4B5563]">
                    No saved deals yet.{" "}
                    <Link
                      href="/lifestyle?tab=deals"
                      onClick={() => setShortlistOpen(false)}
                      className="font-medium text-[#0B5D5D] underline"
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
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E4DF] bg-[#F7F7F5] p-3"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <Tag className="h-4 w-4 shrink-0 text-[#B85635]" aria-hidden="true" />
                            <div className="min-w-0">
                              <Link
                                href={info?.href ?? "/lifestyle?tab=deals"}
                                onClick={() => setShortlistOpen(false)}
                                className="block truncate text-sm font-semibold text-[#111827] hover:text-[#0B5D5D]"
                              >
                                {info?.title ?? id}
                              </Link>
                              {info?.subtitle && (
                                <p className="truncate text-xs text-[#4B5563]">{info.subtitle}</p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${info?.title ?? id} deal`}
                            onClick={() => toggleSavedDeal(id)}
                            className="btn-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#6B7280] hover:bg-white hover:text-[#111827]"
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
