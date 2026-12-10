"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Info,
  Search,
  Send,
  UserCheck,
  X,
} from "lucide-react";
import { LISTINGS } from "@/data/listings";
import { ROOMMATES } from "@/data/roommates";
import { INITIAL_MESSAGES, INITIAL_THREADS } from "@/data/messages";
import { calculateTrueCost, formatAed, formatRelativeTime } from "@/lib/domain";
import type { ChatMessage, ChatRealtimeEvent, ChatThread } from "@/lib/types";
import { useAppState } from "@/context/app-state";
import { ChatBubble } from "@/components/chat-bubble";

export function MessagesShell({ initialThreadId }: { initialThreadId?: string }) {
  const { setUnreadMessagesCount, setMobileThreadOpen } = useAppState();

  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

  const validInitial =
    initialThreadId &&
    (INITIAL_THREADS.some((t) => t.id === initialThreadId) ||
      initialThreadId.startsWith("roommate-") ||
      initialThreadId.startsWith("landlord-"))
      ? initialThreadId
      : INITIAL_THREADS[0]?.id ?? "";

  const [activeThreadId, setActiveThreadId] = useState<string>(validInitial);
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(
    Boolean(initialThreadId && validInitial === initialThreadId)
  );
  const [inboxQuery, setInboxQuery] = useState("");
  const [inboxFilter, setInboxFilter] = useState<"all" | "roommate" | "landlord">("all");
  const [infoOpen, setInfoOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Acting identity allows live 2-way real-time testing across tabs or on 1 screen
  const [actingAs, setActingAs] = useState<"me" | "partner">("me");
  const [autoReplyDemo, setAutoReplyDemo] = useState(true);

  const [composerText, setComposerText] = useState("");
  const [composerError, setComposerError] = useState("");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [typingByThread, setTypingByThread] = useState<Record<string, boolean>>({});

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    setMobileThreadOpen(mobileShowThread);
    return () => setMobileThreadOpen(false);
  }, [mobileShowThread, setMobileThreadOpen]);

  // Load latest snapshot + ensure deep-linked thread exists
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        if (initialThreadId) {
          await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "ensure", threadId: initialThreadId }),
          });
        }
        const res = await fetch("/api/chat");
        if (!res.ok) return;
        const data = (await res.json()) as {
          threads?: ChatThread[];
          messages?: ChatMessage[];
        };
        if (mounted && Array.isArray(data.threads) && Array.isArray(data.messages)) {
          setThreads(data.threads);
          setMessages(data.messages);
          if (initialThreadId && !data.threads.some((t) => t.id === initialThreadId)) {
            setActiveThreadId(data.threads[0]?.id ?? "");
            setMobileShowThread(false);
          }
        }
      } catch {
        // Keep seeded threads if offline
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [initialThreadId]);

  const applyRealtimeEvent = (event: ChatRealtimeEvent) => {
    if (event.type === "message") {
      setMessages((prev) =>
        prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
      );
      setThreads((prev) =>
        prev.map((t) =>
          t.id === event.threadId
            ? {
                ...t,
                activeNow: true,
                lastActiveText: "Active now",
                unreadCount:
                  event.message.senderId !== "me" && event.threadId !== activeThreadId
                    ? t.unreadCount + 1
                    : t.unreadCount,
              }
            : t
        )
      );
    } else if (event.type === "reaction") {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === event.messageId ? { ...m, reactions: event.reactions } : m
        )
      );
    } else if (event.type === "typing") {
      setTypingByThread((prev) => ({
        ...prev,
        [event.threadId]: event.isTyping,
      }));
    } else if (event.type === "read") {
      setMessages((prev) =>
        prev.map((m) =>
          m.threadId === event.threadId && m.senderId !== event.readerId
            ? { ...m, status: "seen" }
            : m
        )
      );
      if (event.readerId === "me") {
        setThreads((prev) =>
          prev.map((t) => (t.id === event.threadId ? { ...t, unreadCount: 0 } : t))
        );
      }
    }
  };

  // Subscribe to Server-Sent Events (/api/chat/stream) + BroadcastChannel for instant multi-tab sync
  useEffect(() => {
    let es: EventSource | null = null;
    if (typeof EventSource !== "undefined") {
      es = new EventSource("/api/chat/stream");
      es.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data) as ChatRealtimeEvent;
          applyRealtimeEvent(parsed);
        } catch {
          // Ignore malformed keepalive frames
        }
      };
    }

    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("propsearch-chat");
      channelRef.current = bc;
      bc.onmessage = (msg) => {
        applyRealtimeEvent(msg.data as ChatRealtimeEvent);
      };
    }

    return () => {
      es?.close();
      channelRef.current?.close();
    };
  }, [activeThreadId]);

  useEffect(() => {
    const totalUnread = threads.reduce((sum, t) => sum + t.unreadCount, 0);
    setUnreadMessagesCount(totalUnread);
  }, [threads, setUnreadMessagesCount]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages.length, activeThreadId]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? null,
    [threads, activeThreadId]
  );

  const currentActorId =
    actingAs === "me" ? "me" : activeThread?.participantId ?? "partner";

  const activeMessages = useMemo(
    () => messages.filter((m) => m.threadId === activeThread?.id),
    [messages, activeThread]
  );

  const filteredThreads = useMemo(() => {
    const needle = inboxQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (inboxFilter !== "all" && t.kind !== inboxFilter) return false;
      if (!needle) return true;
      return (
        t.participantName.toLowerCase().includes(needle) ||
        t.participantSubtitle.toLowerCase().includes(needle)
      );
    });
  }, [threads, inboxFilter, inboxQuery]);

  const selectThread = async (threadId: string) => {
    setActiveThreadId(threadId);
    setMobileShowThread(true);
    setComposerError("");
    setReplyingTo(null);
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t))
    );
    try {
      await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read", threadId, readerId: "me" }),
      });
    } catch {
      // Non-blocking
    }
  };

  const broadcastLocal = (event: ChatRealtimeEvent) => {
    applyRealtimeEvent(event);
    channelRef.current?.postMessage(event);
  };

  const sendPayload = async (body: string, sharedListingId?: string) => {
    if (!activeThread) return;
    if (!body.trim() && !sharedListingId) {
      setComposerError("Please write a message before sending.");
      return;
    }
    setComposerError("");

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send",
        threadId: activeThread.id,
        senderId: currentActorId,
        body,
        replyToId: replyingTo?.id,
        sharedListingId,
      }),
    });

    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      setComposerError(err.error ?? "Please write a message before sending.");
      return;
    }

    const { message } = (await res.json()) as { message: ChatMessage };
    broadcastLocal({ type: "message", threadId: activeThread.id, message });
    setComposerText("");
    setReplyingTo(null);
    setShareOpen(false);

    // Optional instant single-tab demo partner reply
    if (autoReplyDemo && currentActorId === "me") {
      broadcastLocal({
        type: "typing",
        threadId: activeThread.id,
        userId: activeThread.participantId,
        isTyping: true,
      });
      window.setTimeout(async () => {
        broadcastLocal({
          type: "typing",
          threadId: activeThread.id,
          userId: activeThread.participantId,
          isTyping: false,
        });
        const replyBody = sharedListingId
          ? "Thanks for sharing that listing — the true monthly AED breakdown looks solid!"
          : "Sounds good! Happy to coordinate a quick tour or chat details.";
        const partnerRes = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "send",
            threadId: activeThread.id,
            senderId: activeThread.participantId,
            body: replyBody,
          }),
        });
        if (partnerRes.ok) {
          const { message: partnerMsg } = (await partnerRes.json()) as {
            message: ChatMessage;
          };
          broadcastLocal({
            type: "message",
            threadId: activeThread.id,
            message: partnerMsg,
          });
        }
      }, 650);
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    if (!activeThread) return;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "react",
        threadId: activeThread.id,
        messageId,
        emoji,
        userId: currentActorId,
      }),
    });
    if (res.ok) {
      const { reactions } = (await res.json()) as {
        reactions: Record<string, string[]>;
      };
      broadcastLocal({
        type: "reaction",
        threadId: activeThread.id,
        messageId,
        reactions,
      });
    }
  };

  const handleInputChange = (val: string) => {
    setComposerText(val);
    if (composerError && val.trim()) setComposerError("");
    if (activeThread && typeof fetch !== "undefined") {
      void fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "typing",
          threadId: activeThread.id,
          userId: currentActorId,
          isTyping: val.trim().length > 0,
        }),
      });
    }
  };

  const linkedRoommate = activeThread?.roommateId
    ? ROOMMATES.find((r) => r.id === activeThread.roommateId)
    : undefined;
  const linkedListing = activeThread?.listingId
    ? LISTINGS.find((l) => l.id === activeThread.listingId)
    : undefined;

  return (
    <div
      className={`${
        mobileShowThread ? "h-dvh" : "h-[calc(100dvh-120px)]"
      } md:h-[calc(100dvh-72px)] mx-auto flex max-w-[1440px] bg-white md:border-x md:border-[#E5E0D8]`}
    >
      {/* Left Inbox Pane: Full screen on Phone until thread chosen, 340px fixed rail on PC */}
      <aside
        className={`${
          mobileShowThread ? "hidden md:flex" : "flex"
        } w-full flex-col border-r border-[#E5E0D8] bg-white md:w-[340px] shrink-0`}
      >
        <div className="border-b border-[#E5E0D8] p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-bold text-[#14191F]">Messages</h1>
            <button
              type="button"
              onClick={() => setActingAs((a) => (a === "me" ? "partner" : "me"))}
              className="btn-tactile rounded-full border border-[#BDB7AC] bg-[#F7F6F2] px-3 py-1 text-[11px] font-semibold text-[#111827] hover:border-[#0B5D5D]"
              title="Switch demo sender for live two-way testing"
            >
              Acting as: {actingAs === "me" ? "You" : "Partner"}
            </button>
          </div>

          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7781]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search conversations"
              value={inboxQuery}
              onChange={(e) => setInboxQuery(e.target.value)}
              placeholder="Search chats…"
              className="h-10 w-full rounded-full border border-[#E5E0D8] bg-[#FAF8F5] pl-9 pr-3 text-base md:text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
            />
          </div>

          <div className="mt-3 flex gap-2">
            {(
              [
                { id: "all", label: "All" },
                { id: "roommate", label: "Roommates" },
                { id: "landlord", label: "Landlords" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInboxFilter(tab.id)}
                className={`btn-tactile rounded-full px-3 py-1 text-xs font-semibold ${
                  inboxFilter === tab.id
                    ? "bg-[#14191F] text-white"
                    : "bg-[#FAF8F5] text-[#4A525D] hover:text-[#14191F]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-[#F2EEE8]">
          {filteredThreads.map((thread) => {
            const threadMsgs = messages.filter((m) => m.threadId === thread.id);
            const lastMsg = threadMsgs[threadMsgs.length - 1];
            const isActive = activeThread?.id === thread.id;

            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => void selectThread(thread.id)}
                className={`btn-tactile flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                  isActive
                    ? "bg-[#E6F2F2]/60 border-l-2 border-l-[#0B5D5D]"
                    : "bg-white hover:bg-[#F7F6F2]"
                }`}
              >
                <div className="relative shrink-0">
                  <div
                    style={{ backgroundColor: thread.avatarTone }}
                    className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold text-white"
                  >
                    {thread.avatarInitials}
                  </div>
                  {thread.activeNow && (
                    <span
                      aria-label="Active now"
                      className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#009A44]"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-sm ${
                        thread.unreadCount > 0
                          ? "font-bold text-[#14191F]"
                          : "font-semibold text-[#14191F]"
                      }`}
                    >
                      {thread.participantName}
                    </p>
                    {lastMsg && (
                      <span className="tabular-nums shrink-0 font-mono text-[11px] text-[#6E7781]">
                        {formatRelativeTime(lastMsg.createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-xs ${
                        thread.unreadCount > 0
                          ? "font-semibold text-[#14191F]"
                          : "text-[#6E7781]"
                      }`}
                    >
                      {lastMsg ? lastMsg.body : thread.participantSubtitle}
                    </p>
                    {thread.unreadCount > 0 && (
                      <span className="tabular-nums inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#0B5D5D] px-2 font-mono text-[10px] font-bold text-white">
                        {thread.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Thread Pane */}
      <section
        className={`${
          mobileShowThread ? "flex" : "hidden md:flex"
        } min-w-0 flex-1 flex-col bg-[#FAF8F5]`}
      >
        {activeThread ? (
          <>
            {/* Thread Header */}
            <header className="flex h-14 md:h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E5E0D8] bg-white px-3 md:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  aria-label="Back to inbox"
                  onClick={() => setMobileShowThread(false)}
                  className="md:hidden flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#14191F] hover:bg-[#FAF8F5]"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div
                  style={{ backgroundColor: activeThread.avatarTone }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                >
                  {activeThread.avatarInitials}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#14191F]">
                    {activeThread.participantName}
                  </p>
                  <p className="truncate text-xs text-[#6E7781]">
                    {activeThread.activeNow ? "Active now" : activeThread.lastActiveText} ·{" "}
                    {activeThread.participantSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoReplyDemo((v) => !v)}
                  className={`hidden sm:inline-flex h-9 items-center rounded-full border px-3 text-xs font-medium ${
                    autoReplyDemo
                      ? "border-[#0F5C5C] bg-[#FAF8F5] text-[#0F5C5C]"
                      : "border-[#E5E0D8] text-[#6E7781]"
                  }`}
                >
                  Auto-reply: {autoReplyDemo ? "On" : "Off"}
                </button>
                <button
                  type="button"
                  aria-label="Toggle thread details"
                  aria-expanded={infoOpen}
                  onClick={() => setInfoOpen((o) => !o)}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[#14191F] hover:bg-[#FAF8F5]"
                >
                  <Info className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Scrollable Messages Area */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 md:px-6">
              <div className="mx-auto max-w-3xl">
                <div className="mb-4 text-center">
                  <span className="rounded-full bg-[#EFECE6] px-3 py-1 text-[11px] font-medium text-[#6E7781]">
                    Today
                  </span>
                </div>

                {activeMessages.map((msg, index) => {
                  const prev = activeMessages[index - 1];
                  const next = activeMessages[index + 1];
                  const isOwn = msg.senderId === currentActorId;

                  const sameAsPrev =
                    prev &&
                    prev.senderId === msg.senderId &&
                    Math.abs(
                      new Date(msg.createdAt).getTime() -
                        new Date(prev.createdAt).getTime()
                    ) < 120000;
                  const sameAsNext =
                    next &&
                    next.senderId === msg.senderId &&
                    Math.abs(
                      new Date(next.createdAt).getTime() -
                        new Date(msg.createdAt).getTime()
                    ) < 120000;

                  const isLastOwn =
                    isOwn &&
                    !activeMessages
                      .slice(index + 1)
                      .some((later) => later.senderId === currentActorId);

                  const replyMsg = msg.replyToId
                    ? activeMessages.find((m) => m.id === msg.replyToId)
                    : undefined;
                  const sharedListing = msg.sharedListingId
                    ? LISTINGS.find((l) => l.id === msg.sharedListingId)
                    : undefined;

                  return (
                    <ChatBubble
                      key={msg.id}
                      message={msg}
                      isOwn={isOwn}
                      isFirstInGroup={!sameAsPrev}
                      isLastInGroup={!sameAsNext}
                      showReceipt={isLastOwn}
                      senderInitials={activeThread.avatarInitials}
                      senderTone={activeThread.avatarTone}
                      replyToMessage={replyMsg}
                      sharedListing={sharedListing}
                      onReply={(m) => setReplyingTo(m)}
                      onReact={(id, emoji) => void handleReact(id, emoji)}
                    />
                  );
                })}

                {typingByThread[activeThread.id] && (
                  <div className="mt-3 flex items-center gap-2">
                    <div
                      style={{ backgroundColor: activeThread.avatarTone }}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                    >
                      {activeThread.avatarInitials}
                    </div>
                    <div className="flex items-center gap-1 rounded-full border border-[#D6D1C7] bg-[#EFECE6] px-4 py-3">
                      <span className="motion-typing-dot h-2 w-2 rounded-full bg-[#374151]" />
                      <span
                        className="motion-typing-dot h-2 w-2 rounded-full bg-[#374151]"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="motion-typing-dot h-2 w-2 rounded-full bg-[#374151]"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                  </div>
                )}

                <div ref={scrollEndRef} />
              </div>
            </div>

            {/* Composer */}
            <div className="relative shrink-0 border-t border-[#E5E0D8] bg-white px-3 py-3 md:px-5 pb-[max(12px,env(safe-area-inset-bottom))]">
              {shareOpen && (
                <div className="mb-3 max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                  <div className="flex items-center justify-between pb-2">
                    <p className="text-xs font-semibold text-[#111827]">
                      Share a verified Dubai home in chat
                    </p>
                    <button
                      type="button"
                      aria-label="Close listing picker"
                      onClick={() => setShareOpen(false)}
                      className="p-1 text-[#6E7781]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {LISTINGS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-label={`Share ${item.title}`}
                        onClick={() => void sendPayload(`Check out ${item.title}`, item.id)}
                        className="btn-tactile flex items-center justify-between gap-2 rounded-lg border border-[#E5E0D8] bg-white px-3 py-2 text-left hover:border-[#0F5C5C]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#14191F]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[#6E7781]">
                            {item.neighborhood}
                          </p>
                        </div>
                        <span className="tabular-nums shrink-0 font-mono text-[11px] font-semibold text-[#0F5C5C]">
                          {formatAed(item.monthlyRentAed)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {replyingTo && (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border-l-2 border-[#0B5D5D] bg-[#F7F6F2] px-3 py-2 text-xs text-[#374151]">
                  <span className="truncate">Replying to: {replyingTo.body}</span>
                  <button
                    type="button"
                    aria-label="Cancel reply"
                    onClick={() => setReplyingTo(null)}
                    className="p-1 text-[#6E7781]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendPayload(composerText);
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  aria-label="Share listing"
                  onClick={() => setShareOpen((o) => !o)}
                  className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F] hover:border-[#0F5C5C]"
                >
                  <Building2 className="h-4 w-4 text-[#0F5C5C]" aria-hidden="true" />
                </button>

                <input
                  type="text"
                  aria-label="Message input"
                  value={composerText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Message…"
                  className="h-11 min-w-0 flex-1 rounded-full border border-[#E5E0D8] bg-[#FAF8F5] px-4 text-base md:text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
                />

                <button
                  type="submit"
                  aria-label="Send message"
                  className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F5C5C] text-white hover:bg-[#0B4747] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {composerError && (
                <p aria-live="polite" className="mt-2 pl-14 text-xs font-medium text-[#C13515]">
                  {composerError}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#6E7781]">
            Select a conversation to start messaging.
          </div>
        )}
      </section>

      {/* Optional Info Side Panel (Desktop) */}
      {infoOpen && activeThread && (
        <aside className="hidden lg:flex w-[290px] shrink-0 flex-col border-l border-[#E5E0D8] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#14191F]">Details</h2>
            <button
              type="button"
              aria-label="Close details"
              onClick={() => setInfoOpen(false)}
              className="p-1 text-[#6E7781]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <div
              style={{ backgroundColor: activeThread.avatarTone }}
              className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold text-white"
            >
              {activeThread.avatarInitials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#14191F]">
                {activeThread.participantName}
              </p>
              <p className="truncate text-xs text-[#6E7781]">
                {activeThread.participantSubtitle}
              </p>
            </div>
          </div>

          {linkedRoommate && (
            <div className="mt-5 space-y-3 border-t border-[#E5E0D8] pt-4 text-xs text-[#4A525D]">
              <p className="flex items-center gap-2 font-semibold text-[#0B5D5D]">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Verified Student / Pro</span>
              </p>
              <p>{linkedRoommate.bio}</p>
              <p>
                <strong className="text-[#14191F]">Schedule:</strong> {linkedRoommate.sleepSchedule}{" "}
                · {linkedRoommate.noiseLevel}
              </p>
              <p>
                <strong className="text-[#14191F]">Budget:</strong> Up to{" "}
                {formatAed(linkedRoommate.budgetMaxAed)}/mo
              </p>
            </div>
          )}

          {linkedListing && (
            <div className="mt-5 border-t border-[#E5E0D8] pt-4">
              <p className="text-xs font-semibold text-[#6E7781]">Property Inquiry</p>
              <Link
                href={`/listings/${linkedListing.id}`}
                className="mt-2 block rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3 hover:border-[#0F5C5C]"
              >
                <p className="text-sm font-semibold text-[#14191F]">{linkedListing.title}</p>
                <p className="mt-1 text-xs text-[#4A525D]">{linkedListing.neighborhood}</p>
              </Link>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
