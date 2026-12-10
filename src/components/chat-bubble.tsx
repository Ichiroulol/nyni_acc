"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, CheckCheck, Heart, Reply, SmilePlus } from "lucide-react";
import type { ChatMessage, Listing } from "@/lib/types";
import { calculateTrueCost, formatAed } from "@/lib/domain";

const QUICK_EMOJIS = ["❤️", "👍", "😂", "✅"];

export function ChatBubble({
  message,
  isOwn,
  isFirstInGroup,
  isLastInGroup,
  showReceipt,
  showSenderName = false,
  senderInitials,
  senderTone,
  replyToMessage,
  sharedListing,
  onReply,
  onReact,
}: {
  message: ChatMessage;
  isOwn: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  showReceipt: boolean;
  showSenderName?: boolean;
  senderInitials: string;
  senderTone: string;
  replyToMessage?: ChatMessage;
  sharedListing?: Listing;
  onReply: (message: ChatMessage) => void;
  onReact: (messageId: string, emoji: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const bubbleRadius = isOwn
    ? `${isFirstInGroup ? "rounded-tr-[20px]" : "rounded-tr-[6px]"} ${
        isLastInGroup ? "rounded-br-[20px]" : "rounded-br-[6px]"
      } rounded-l-[20px]`
    : `${isFirstInGroup ? "rounded-tl-[20px]" : "rounded-tl-[6px]"} ${
        isLastInGroup ? "rounded-bl-[20px]" : "rounded-bl-[6px]"
      } rounded-r-[20px]`;

  const reactionEntries = Object.entries(message.reactions).filter(
    ([, users]) => users.length > 0
  );

  const sharedMonthly = sharedListing
    ? calculateTrueCost(
        sharedListing,
        sharedListing.conditions.acceptedCheques.includes(4)
          ? 4
          : sharedListing.conditions.acceptedCheques[0]
      ).trueMonthlyAed
    : 0;

  const resolvedTone = message.senderTone ?? senderTone;
  const resolvedInitials = message.senderName
    ? message.senderName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("") || senderInitials
    : senderInitials;

  return (
    <div
      className={`motion-bubble group flex flex-col ${isOwn ? "items-end" : "items-start"} ${
        isFirstInGroup ? "mt-3" : "mt-1"
      }`}
    >
      <div
        className={`flex max-w-[85%] sm:max-w-[72%] items-end gap-2 ${
          isOwn ? "flex-row-reverse" : "flex-row"
        }`}
      >
        {/* Incoming cluster tail avatar */}
        {!isOwn && (
          <div className="w-7 shrink-0">
            {isLastInGroup && (
              <div
                style={{ backgroundColor: resolvedTone }}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
              >
                {resolvedInitials}
              </div>
            )}
          </div>
        )}

        <div className="min-w-0 flex-1">
          {!isOwn && showSenderName && isFirstInGroup && message.senderName && (
            <span className="mb-1 block px-1 text-[11px] font-semibold text-[#525C68]">
              {message.senderName}
            </span>
          )}
          {replyToMessage && (
            <div
              className={`mb-1 rounded-lg border-l-2 border-[#0B5D5D] bg-white px-3 py-1 text-xs text-[#374151] ${
                isOwn ? "ml-auto text-right" : ""
              }`}
            >
              <span className="block truncate">Replying to: {replyToMessage.body}</span>
            </div>
          )}

          <div
            onDoubleClick={() => onReact(message.id, "❤️")}
            className={`relative px-4 py-3 text-sm leading-5 break-words ${bubbleRadius} ${
              isOwn
                ? "bg-[#0F5C5C] text-white"
                : "border border-[#E5E0D8] bg-[#EFECE6] text-[#14191F]"
            }`}
          >
            <p className="whitespace-pre-wrap">{message.body}</p>

            {sharedListing && (
              <Link
                href={`/listings/${sharedListing.id}`}
                className="mt-2 block overflow-hidden rounded-xl border border-[#E5E0D8] bg-white text-[#14191F] shadow-flat-card hover:border-[#0F5C5C]"
              >
                <div className="aspect-[16/9] w-full bg-[#EAE4DB]">
                  <img
                    src={sharedListing.media.photos[0]}
                    alt={sharedListing.title}
                    width={480}
                    height={270}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="truncate text-xs font-semibold text-[#111827]">
                    {sharedListing.title}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-[#374151]">
                    {sharedListing.neighborhood} · {sharedListing.transit.walkMinutes} min transit
                  </p>
                  <p className="mt-1 tabular-nums font-mono text-xs font-bold text-[#0B5D5D]">
                    {formatAed(sharedMonthly)}/mo true cost
                  </p>
                </div>
              </Link>
            )}
          </div>

          {reactionEntries.length > 0 && (
            <div
              className={`mt-1 flex flex-wrap gap-1 ${
                isOwn ? "justify-end" : "justify-start"
              }`}
            >
              {reactionEntries.map(([emoji, users]) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onReact(message.id, emoji)}
                  className="motion-pop inline-flex items-center gap-1 rounded-full border border-[#D6D1C7] bg-white px-2 py-1 text-xs text-[#111827] shadow-flat-card"
                >
                  <span>{emoji}</span>
                  {users.length > 1 && (
                    <span className="tabular-nums font-mono text-[10px] font-semibold">
                      {users.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Touch-friendly & hover-friendly Reply / React controls */}
        <div className="flex shrink-0 items-center gap-1 self-center opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150">
          <button
            type="button"
            aria-label="Reply to message"
            onClick={() => onReply(message)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E7781] hover:bg-white hover:text-[#14191F]"
          >
            <Reply className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="React with heart"
            onClick={() => onReact(message.id, "❤️")}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E7781] hover:bg-white hover:text-[#C86D4B]"
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="More reactions"
            onClick={() => setPickerOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6E7781] hover:bg-white hover:text-[#14191F]"
          >
            <SmilePlus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {pickerOpen && (
        <div className="mt-1 flex items-center gap-1 rounded-full border border-[#E5E0D8] bg-white px-2 py-1 shadow-flat-card">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onReact(message.id, emoji);
                setPickerOpen(false);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#FAF8F5]"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {isOwn && showReceipt && (
        <span className="mt-1 flex items-center gap-1 pr-1 text-[11px] text-[#6E7781]">
          {message.status === "seen" ? (
            <>
              <CheckCheck className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
              <span>Seen</span>
            </>
          ) : (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Delivered</span>
            </>
          )}
        </span>
      )}
    </div>
  );
}
