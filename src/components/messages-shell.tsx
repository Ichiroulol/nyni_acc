"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Check,
  Info,
  MessageSquarePlus,
  Search,
  Send,
  UserCheck,
  Users,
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
  const { authUser, authLoading, setUnreadMessagesCount, setMobileThreadOpen } =
    useAppState();

  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

  const validInitial =
    initialThreadId &&
    (INITIAL_THREADS.some((t) => t.id === initialThreadId) ||
      initialThreadId.startsWith("roommate-") ||
      initialThreadId.startsWith("landlord-") ||
      initialThreadId.startsWith("group-"))
      ? initialThreadId
      : INITIAL_THREADS[0]?.id ?? "";

  const [activeThreadId, setActiveThreadId] = useState<string>(validInitial);
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(
    Boolean(initialThreadId && validInitial === initialThreadId)
  );
  const [inboxQuery, setInboxQuery] = useState("");
  const [inboxFilter, setInboxFilter] = useState<
    "all" | "group" | "roommate" | "landlord"
  >("all");
  const [infoOpen, setInfoOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // New chat / group modal state
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatMode, setNewChatMode] = useState<"dm" | "group">("dm");
  const [groupName, setGroupName] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [newChatError, setNewChatError] = useState("");
  const [newChatSubmitting, setNewChatSubmitting] = useState(false);

  // Acting identity allows live multi-person real-time testing across tabs or on 1 screen
  const [actingAsId, setActingAsId] = useState<string>("me");
  const [autoReplyDemo, setAutoReplyDemo] = useState(true);

  const [composerText, setComposerText] = useState("");
  const [composerError, setComposerError] = useState("");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [typingByThread, setTypingByThread] = useState<Record<string, boolean>>({});

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const autoReplyTimerRef = useRef<number | null>(null);
  const lastSyncedAtRef = useRef<string>(
    INITIAL_MESSAGES[INITIAL_MESSAGES.length - 1]?.createdAt ?? new Date(0).toISOString()
  );

  useEffect(() => {
    if (authUser?.id) {
      setActingAsId(authUser.id);
    }
  }, [authUser?.id]);

  useEffect(() => {
    setMobileThreadOpen(mobileShowThread);
    return () => setMobileThreadOpen(false);
  }, [mobileShowThread, setMobileThreadOpen]);

  // Load latest snapshot + ensure deep-linked thread exists (only when authenticated)
  useEffect(() => {
    if (authLoading || !authUser) return;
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
          const latestMsg = data.messages[data.messages.length - 1];
          if (latestMsg?.createdAt) {
            lastSyncedAtRef.current = latestMsg.createdAt;
          }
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
  }, [initialThreadId, authLoading, authUser]);

  const applyRealtimeEvent = (event: ChatRealtimeEvent) => {
    const selfId = authUser?.id ?? "me";
    if (event.type === "message") {
      if (event.message.createdAt > lastSyncedAtRef.current) {
        lastSyncedAtRef.current = event.message.createdAt;
      }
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
                  event.message.senderId !== selfId &&
                  event.message.senderId !== "me" &&
                  event.threadId !== activeThreadId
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
      if (event.readerId === selfId || event.readerId === "me") {
        setThreads((prev) =>
          prev.map((t) => (t.id === event.threadId ? { ...t, unreadCount: 0 } : t))
        );
      }
    }
  };

  // Subscribe to Server-Sent Events (/api/chat/stream) + BroadcastChannel for instant multi-tab sync
  useEffect(() => {
    if (authLoading || !authUser) return;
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
      channelRef.current = null;
    };
  }, [activeThreadId, authLoading, authUser]);

  useEffect(() => {
    return () => {
      if (autoReplyTimerRef.current !== null) {
        window.clearTimeout(autoReplyTimerRef.current);
        autoReplyTimerRef.current = null;
      }
    };
  }, []);

  // Visibility-aware 2500ms delta sync poll for cross-device serverless parity
  useEffect(() => {
    const isVitest =
      typeof process !== "undefined" && Boolean(process.env?.VITEST);
    if (isVitest || authLoading || !authUser) return;

    const pollDelta = async () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }
      try {
        const since = lastSyncedAtRef.current;
        const res = await fetch(
          `/api/chat?since=${encodeURIComponent(since)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          threads?: ChatThread[];
          messages?: ChatMessage[];
        };
        if (Array.isArray(data.threads)) {
          setThreads(data.threads);
        }
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          const newest = data.messages[data.messages.length - 1];
          if (newest?.createdAt && newest.createdAt > lastSyncedAtRef.current) {
            lastSyncedAtRef.current = newest.createdAt;
          }
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const fresh = data.messages!.filter((m) => !existingIds.has(m.id));
            return fresh.length > 0 ? [...prev, ...fresh] : prev;
          });
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const interval = window.setInterval(() => {
      void pollDelta();
    }, 2500);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void pollDelta();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [authLoading, authUser]);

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

  const availableActors = useMemo(() => {
    const selfActor = authUser
      ? { id: authUser.id, label: authUser.name }
      : { id: "me", label: "You" };
    if (!activeThread) return [selfActor];
    if (activeThread.kind === "group" && activeThread.members?.length) {
      return [
        selfActor,
        ...activeThread.members
          .filter((m) => m.id !== "me" && m.id !== selfActor.id)
          .map((m) => ({
            id: m.id,
            label: m.name.split(" ")[0],
          })),
      ];
    }
    return [
      selfActor,
      { id: activeThread.participantId, label: "Partner" },
    ];
  }, [activeThread, authUser]);

  const currentActor =
    availableActors.find((a) => a.id === actingAsId) ?? availableActors[0];
  const currentActorId = currentActor?.id ?? authUser?.id ?? "me";

  const cycleActingAs = () => {
    const idx = availableActors.findIndex((a) => a.id === currentActorId);
    const next = availableActors[(idx + 1) % availableActors.length];
    if (next) setActingAsId(next.id);
  };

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
        body: JSON.stringify({
          action: "read",
          threadId,
          readerId: authUser?.id ?? "me",
        }),
      });
    } catch {
      // Non-blocking
    }
  };

  const broadcastLocal = (event: ChatRealtimeEvent) => {
    applyRealtimeEvent(event);
    try {
      channelRef.current?.postMessage(event);
    } catch {
      // Channel closed during unmount/re-subscription.
    }
  };

  const sendPayload = async (body: string, sharedListingId?: string) => {
    if (!activeThread) return;
    if (!body.trim() && !sharedListingId) {
      setComposerError("Please write a message before sending.");
      return;
    }
    setComposerError("");

    const senderName =
      authUser && currentActorId === authUser.id ? authUser.name : undefined;

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send",
        threadId: activeThread.id,
        senderId: currentActorId,
        senderName,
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

    // Optional instant single-tab demo partner reply (skipped on permanent public community chat)
    const isSelfSender = currentActorId === (authUser?.id ?? "me");
    if (autoReplyDemo && !activeThread.isPermanent && isSelfSender) {
      const responderId =
        activeThread.kind === "group"
          ? activeThread.members?.find((m) => m.id !== "me")?.id ??
            activeThread.participantId
          : activeThread.participantId;
      broadcastLocal({
        type: "typing",
        threadId: activeThread.id,
        userId: responderId,
        isTyping: true,
      });
      if (autoReplyTimerRef.current !== null) {
        window.clearTimeout(autoReplyTimerRef.current);
      }
      autoReplyTimerRef.current = window.setTimeout(async () => {
        autoReplyTimerRef.current = null;
        broadcastLocal({
          type: "typing",
          threadId: activeThread.id,
          userId: responderId,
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
            senderId: responderId,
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

  const openNewChatModal = () => {
    setNewChatError("");
    setGroupName("");
    setSelectedMemberIds([]);
    setNewChatMode("dm");
    setNewChatOpen(true);
  };

  const toggleMemberSelection = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
    if (newChatError) setNewChatError("");
  };

  const handleStartDm = async (threadId: string) => {
    setNewChatSubmitting(true);
    setNewChatError("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ensure", threadId }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setNewChatError(err.error ?? "Unable to open conversation.");
        return;
      }
      const { thread } = (await res.json()) as { thread: ChatThread };
      setThreads((prev) =>
        prev.some((t) => t.id === thread.id) ? prev : [thread, ...prev]
      );
      setNewChatOpen(false);
      await selectThread(thread.id);
    } finally {
      setNewChatSubmitting(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setNewChatError("Please enter a group name.");
      return;
    }
    if (selectedMemberIds.length < 2) {
      setNewChatError("Select at least 2 roommates to create a group chat.");
      return;
    }
    setNewChatSubmitting(true);
    setNewChatError("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_group",
          name: groupName.trim(),
          memberIds: selectedMemberIds,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setNewChatError(err.error ?? "Unable to create group chat.");
        return;
      }
      const { thread } = (await res.json()) as { thread: ChatThread };
      setThreads((prev) => [thread, ...prev]);
      setNewChatOpen(false);
      setInboxFilter("all");
      await selectThread(thread.id);
    } finally {
      setNewChatSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-120px)] max-w-[1440px] items-center justify-center bg-[#F7F7F5] p-6 md:min-h-[calc(100dvh-72px)]">
        <div
          role="status"
          aria-label="Loading messages"
          className="w-full max-w-md rounded-2xl border border-[#E6E4DF] bg-white p-8 shadow-flat-card"
        >
          <div className="h-6 w-40 animate-pulse rounded bg-[#F2F1EE]" />
          <div className="mt-4 h-4 w-full animate-pulse rounded bg-[#F2F1EE]" />
          <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-[#F2F1EE]" />
          <div className="mt-6 h-11 w-48 animate-pulse rounded-full bg-[#ECF5F5]" />
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-120px)] max-w-[1440px] items-center justify-center bg-[#F7F7F5] p-6 md:min-h-[calc(100dvh-72px)]">
        <div className="w-full max-w-md rounded-2xl border border-[#E6E4DF] bg-white p-8 shadow-corporate-card">
          <img
            src="/brand/propsearch-logo.png"
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 rounded-xl border border-[#E6E4DF] bg-white object-cover"
          />
          <h1 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-[#111827]">
            Sign in to access PropSearch Messages
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#4B5563]">
            Dubai Community Chat, roommate threads, and landlord inquiries require
            a free PropSearch account so every message is tied to a real member.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/account?next=/messages"
              className="btn-tactile inline-flex h-11 items-center justify-center rounded-full bg-[#0B5D5D] px-6 text-sm font-semibold text-white hover:bg-[#084747]"
            >
              Sign in or create account
            </Link>
            <Link
              href="/explore"
              className="btn-tactile inline-flex h-11 items-center justify-center rounded-full border border-[#E6E4DF] bg-[#F7F7F5] px-5 text-sm font-semibold text-[#111827] hover:border-[#0B5D5D]"
            >
              Browse listings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${
        mobileShowThread ? "h-dvh" : "h-[calc(100dvh-120px)]"
      } md:h-[calc(100dvh-72px)] mx-auto flex max-w-[1440px] bg-white md:border-x md:border-[#E6E4DF]`}
    >
      {/* Left Inbox Pane: Full screen on Phone until thread chosen, 340px fixed rail on PC */}
      <aside
        className={`${
          mobileShowThread ? "hidden md:flex" : "flex"
        } w-full flex-col border-r border-[#E6E4DF] bg-white md:w-[340px] shrink-0`}
      >
        <div className="border-b border-[#E6E4DF] p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-bold text-[#111827]">Messages</h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openNewChatModal}
                aria-label="New chat"
                className="btn-tactile inline-flex h-11 items-center gap-1 rounded-full bg-[#0B5D5D] px-3 text-xs font-semibold text-white hover:bg-[#0B4747]"
              >
                <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                <span>New chat</span>
              </button>
              {!authUser && (
                <button
                  type="button"
                  onClick={cycleActingAs}
                  className="btn-tactile h-11 rounded-full border border-[#D1CEC7] bg-[#F7F7F5] px-3 text-[11px] font-semibold text-[#111827] hover:border-[#0B5D5D]"
                  title="Switch demo sender for live multi-person testing"
                >
                  Acting as: {currentActor?.label ?? "You"}
                </button>
              )}
            </div>
          </div>

          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search conversations"
              value={inboxQuery}
              onChange={(e) => setInboxQuery(e.target.value)}
              placeholder="Search chats…"
              className="h-10 w-full rounded-full border border-[#E6E4DF] bg-[#F7F7F5] pl-9 pr-3 text-base md:text-sm text-[#111827] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All" },
                { id: "group", label: "Groups" },
                { id: "roommate", label: "Roommates" },
                { id: "landlord", label: "Landlords" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInboxFilter(tab.id)}
                className={`btn-tactile rounded-full px-3 py-2 text-xs font-semibold ${
                  inboxFilter === tab.id
                    ? "bg-[#111827] text-white"
                    : "bg-[#F7F7F5] text-[#4B5563] hover:text-[#111827]"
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
                    ? "bg-[#ECF5F5]/60 border-l-2 border-l-[#0B5D5D]"
                    : "bg-white hover:bg-[#F7F7F5]"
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
                    <div className="flex min-w-0 items-center gap-2">
                      <p
                        className={`truncate text-sm ${
                          thread.unreadCount > 0
                            ? "font-bold text-[#111827]"
                            : "font-semibold text-[#111827]"
                        }`}
                      >
                        {thread.participantName}
                      </p>
                      {(thread.isPermanent ||
                        thread.id === "group-dubai-community") && (
                        <span className="shrink-0 rounded-full bg-[#ECF5F5] px-2 py-1 text-[10px] font-semibold leading-none text-[#0B5D5D]">
                          Public
                        </span>
                      )}
                    </div>
                    {lastMsg && (
                      <span className="tabular-nums shrink-0 font-mono text-[11px] text-[#6B7280]">
                        {formatRelativeTime(lastMsg.createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-xs ${
                        thread.unreadCount > 0
                          ? "font-semibold text-[#111827]"
                          : "text-[#6B7280]"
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
        } min-w-0 flex-1 flex-col bg-[#F7F7F5]`}
      >
        {activeThread ? (
          <>
            {/* Thread Header */}
            <header className="flex h-14 md:h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E6E4DF] bg-white px-3 md:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  aria-label="Back to inbox"
                  onClick={() => setMobileShowThread(false)}
                  className="md:hidden flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#111827] hover:bg-[#F7F7F5]"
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
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#111827]">
                      {activeThread.participantName}
                    </p>
                    {(activeThread.isPermanent ||
                      activeThread.id === "group-dubai-community") && (
                      <span className="shrink-0 rounded-full bg-[#ECF5F5] px-2 py-1 text-[11px] font-semibold text-[#0B5D5D]">
                        Public
                      </span>
                    )}
                    {activeThread.kind === "group" && activeThread.members && (
                      <span className="shrink-0 rounded-full bg-[#ECF5F5] px-2 py-1 text-[11px] font-semibold text-[#0B5D5D]">
                        {activeThread.members.length} members
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-[#6B7280]">
                    {activeThread.kind === "group" && activeThread.members
                      ? `${activeThread.members
                          .map((m) => (m.id === "me" ? "You" : m.name.split(" ")[0]))
                          .join(", ")} · ${activeThread.participantSubtitle}`
                      : `${
                          activeThread.activeNow
                            ? "Active now"
                            : activeThread.lastActiveText
                        } · ${activeThread.participantSubtitle}`}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoReplyDemo((v) => !v)}
                  className={`hidden sm:inline-flex h-9 items-center rounded-full border px-3 text-xs font-medium ${
                    autoReplyDemo
                      ? "border-[#0B5D5D] bg-[#F7F7F5] text-[#0B5D5D]"
                      : "border-[#E6E4DF] text-[#6B7280]"
                  }`}
                >
                  Auto-reply: {autoReplyDemo ? "On" : "Off"}
                </button>
                <button
                  type="button"
                  aria-label="Toggle thread details"
                  aria-expanded={infoOpen}
                  onClick={() => setInfoOpen((o) => !o)}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[#111827] hover:bg-[#F7F7F5]"
                >
                  <Info className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Scrollable Messages Area */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 md:px-6">
              <div className="mx-auto max-w-3xl">
                <div className="mb-4 text-center">
                  <span className="rounded-full bg-[#F2F1EE] px-3 py-1 text-[11px] font-medium text-[#6B7280]">
                    Today
                  </span>
                </div>

                {activeMessages.map((msg, index) => {
                  const prev = activeMessages[index - 1];
                  const next = activeMessages[index + 1];
                  const isSelfActor = currentActorId === (authUser?.id ?? "me");
                  const isOwn =
                    msg.senderId === currentActorId ||
                    (isSelfActor && msg.senderId === "me");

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
                      .some(
                        (later) =>
                          later.senderId === currentActorId ||
                          (isSelfActor && later.senderId === "me")
                      );

                  const replyMsg = msg.replyToId
                    ? activeMessages.find((m) => m.id === msg.replyToId)
                    : undefined;
                  const sharedListing = msg.sharedListingId
                    ? LISTINGS.find((l) => l.id === msg.sharedListingId)
                    : undefined;

                  const senderMember = activeThread.members?.find(
                    (m) => m.id === msg.senderId
                  );

                  return (
                    <ChatBubble
                      key={msg.id}
                      message={msg}
                      isOwn={isOwn}
                      isFirstInGroup={!sameAsPrev}
                      isLastInGroup={!sameAsNext}
                      showReceipt={isLastOwn}
                      showSenderName={activeThread.kind === "group"}
                      senderInitials={
                        senderMember?.avatarInitials ?? activeThread.avatarInitials
                      }
                      senderTone={
                        senderMember?.avatarTone ?? activeThread.avatarTone
                      }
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
                    <div className="flex items-center gap-1 rounded-full border border-[#E6E4DF] bg-[#F2F1EE] px-4 py-3">
                      <span className="motion-typing-dot h-2 w-2 rounded-full bg-[#4B5563]" />
                      <span
                        className="motion-typing-dot h-2 w-2 rounded-full bg-[#4B5563]"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="motion-typing-dot h-2 w-2 rounded-full bg-[#4B5563]"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                  </div>
                )}

                <div ref={scrollEndRef} />
              </div>
            </div>

            {/* Composer */}
            <div className="relative shrink-0 border-t border-[#E6E4DF] bg-white px-3 py-3 md:px-5 pb-[max(12px,env(safe-area-inset-bottom))]">
              {shareOpen && (
                <div className="mb-3 max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-[#E6E4DF] bg-[#F7F7F5] p-3">
                  <div className="flex items-center justify-between pb-2">
                    <p className="text-xs font-semibold text-[#111827]">
                      Share a verified Dubai home in chat
                    </p>
                    <button
                      type="button"
                      aria-label="Close listing picker"
                      onClick={() => setShareOpen(false)}
                      className="p-1 text-[#6B7280]"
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
                        className="btn-tactile flex items-center justify-between gap-2 rounded-lg border border-[#E6E4DF] bg-white px-3 py-2 text-left hover:border-[#0B5D5D]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#111827]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[#6B7280]">
                            {item.neighborhood}
                          </p>
                        </div>
                        <span className="tabular-nums shrink-0 font-mono text-[11px] font-semibold text-[#0B5D5D]">
                          {formatAed(item.monthlyRentAed)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {replyingTo && (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border-l-2 border-[#0B5D5D] bg-[#F7F7F5] px-3 py-2 text-xs text-[#4B5563]">
                  <span className="truncate">Replying to: {replyingTo.body}</span>
                  <button
                    type="button"
                    aria-label="Cancel reply"
                    onClick={() => setReplyingTo(null)}
                    className="p-1 text-[#6B7280]"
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
                  className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E6E4DF] bg-[#F7F7F5] text-[#111827] hover:border-[#0B5D5D]"
                >
                  <Building2 className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
                </button>

                <input
                  type="text"
                  aria-label="Message input"
                  value={composerText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Message…"
                  className="h-11 min-w-0 flex-1 rounded-full border border-[#E6E4DF] bg-[#F7F7F5] px-4 text-base md:text-sm text-[#111827] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                />

                <button
                  type="submit"
                  aria-label="Send message"
                  className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B5D5D] text-white hover:bg-[#0B4747] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D]"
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
          <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#6B7280]">
            Select a conversation to start messaging.
          </div>
        )}
      </section>

      {/* Optional Info Side Panel (Desktop) */}
      {infoOpen && activeThread && (
        <aside className="hidden lg:flex w-[290px] shrink-0 flex-col border-l border-[#E6E4DF] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#111827]">Details</h2>
            <button
              type="button"
              aria-label="Close details"
              onClick={() => setInfoOpen(false)}
              className="p-1 text-[#6B7280]"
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
              <p className="truncate text-sm font-bold text-[#111827]">
                {activeThread.participantName}
              </p>
              <p className="truncate text-xs text-[#6B7280]">
                {activeThread.participantSubtitle}
              </p>
            </div>
          </div>

          {linkedRoommate && (
            <div className="mt-5 space-y-3 border-t border-[#E6E4DF] pt-4 text-xs text-[#4B5563]">
              <p className="flex items-center gap-2 font-semibold text-[#0B5D5D]">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Verified Student / Pro</span>
              </p>
              <p>{linkedRoommate.bio}</p>
              <p>
                <strong className="text-[#111827]">Schedule:</strong> {linkedRoommate.sleepSchedule}{" "}
                · {linkedRoommate.noiseLevel}
              </p>
              <p>
                <strong className="text-[#111827]">Budget:</strong> Up to{" "}
                {formatAed(linkedRoommate.budgetMaxAed)}/mo
              </p>
            </div>
          )}

          {activeThread.kind === "group" && activeThread.members && (
            <div className="mt-5 border-t border-[#E6E4DF] pt-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                <Users className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
                <span>Group Members ({activeThread.members.length})</span>
              </p>
              <ul className="mt-3 space-y-2">
                {activeThread.members.map((member) => (
                  <li key={member.id} className="flex items-center gap-3">
                    <div
                      style={{ backgroundColor: member.avatarTone }}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    >
                      {member.avatarInitials}
                    </div>
                    <span className="truncate text-xs font-medium text-[#111827]">
                      {member.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {linkedListing && (
            <div className="mt-5 border-t border-[#E6E4DF] pt-4">
              <p className="text-xs font-semibold text-[#6B7280]">Property Inquiry</p>
              <Link
                href={`/listings/${linkedListing.id}`}
                className="mt-2 block rounded-xl border border-[#E6E4DF] bg-[#F7F7F5] p-3 hover:border-[#0B5D5D]"
              >
                <p className="text-sm font-semibold text-[#111827]">{linkedListing.title}</p>
                <p className="mt-1 text-xs text-[#4B5563]">{linkedListing.neighborhood}</p>
              </Link>
            </div>
          )}
        </aside>
      )}

      {/* New Chat / Group Modal */}
      {newChatOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Start a new chat"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E6E4DF] bg-white p-5 shadow-flat-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#111827]">New conversation</h2>
              <button
                type="button"
                aria-label="Close new chat modal"
                onClick={() => setNewChatOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#F7F7F5] hover:text-[#111827]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setNewChatMode("dm");
                  setNewChatError("");
                }}
                className={`btn-tactile h-11 flex-1 rounded-full px-4 text-xs font-semibold ${
                  newChatMode === "dm"
                    ? "bg-[#111827] text-white"
                    : "border border-[#E6E4DF] bg-[#F7F7F5] text-[#4B5563]"
                }`}
              >
                1:1 Direct Message
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewChatMode("group");
                  setNewChatError("");
                }}
                className={`btn-tactile h-11 flex-1 rounded-full px-4 text-xs font-semibold ${
                  newChatMode === "group"
                    ? "bg-[#111827] text-white"
                    : "border border-[#E6E4DF] bg-[#F7F7F5] text-[#4B5563]"
                }`}
              >
                New Group Chat
              </button>
            </div>

            {newChatMode === "dm" ? (
              <div className="mt-4 max-h-80 space-y-4 overflow-y-auto overscroll-contain pr-1">
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#6B7280]">
                    Verified Dubai Roommates
                  </p>
                  <div className="space-y-2">
                    {ROOMMATES.map((rm) => (
                      <button
                        key={rm.id}
                        type="button"
                        disabled={newChatSubmitting}
                        onClick={() => void handleStartDm(`roommate-${rm.id}`)}
                        className="btn-tactile flex w-full items-center justify-between gap-3 rounded-xl border border-[#E6E4DF] bg-[#F7F7F5] p-3 text-left hover:border-[#0B5D5D]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            style={{ backgroundColor: rm.avatarTone }}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                          >
                            {rm.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#111827]">
                              {rm.name}
                            </p>
                            <p className="truncate text-xs text-[#6B7280]">
                              {rm.institutionOrCompany} · {rm.neighborhood}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-[#0B5D5D]">
                          Message
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-[#6B7280]">
                    Verified Dubai Landlords
                  </p>
                  <div className="space-y-2">
                    {LISTINGS.map((listing) => (
                      <button
                        key={listing.id}
                        type="button"
                        disabled={newChatSubmitting}
                        onClick={() => void handleStartDm(`landlord-${listing.id}`)}
                        className="btn-tactile flex w-full items-center justify-between gap-3 rounded-xl border border-[#E6E4DF] bg-[#F7F7F5] p-3 text-left hover:border-[#0B5D5D]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C86D4B] text-xs font-bold text-white">
                            {listing.landlord.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#111827]">
                              {listing.landlord.name}
                            </p>
                            <p className="truncate text-xs text-[#6B7280]">
                              {listing.title} · {listing.area}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-[#0B5D5D]">
                          Inquire
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleCreateGroup(e)} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="group-chat-name"
                    className="mb-2 block text-xs font-semibold text-[#111827]"
                  >
                    Group name
                  </label>
                  <input
                    id="group-chat-name"
                    type="text"
                    value={groupName}
                    onChange={(e) => {
                      setGroupName(e.target.value);
                      if (newChatError) setNewChatError("");
                    }}
                    placeholder="e.g. Marina 3BR Flatmate Search"
                    className="h-11 w-full rounded-xl border border-[#E6E4DF] bg-[#F7F7F5] px-4 text-sm text-[#111827] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827]">
                      Select 2+ roommates
                    </span>
                    <span className="text-xs font-medium text-[#6B7280]">
                      {selectedMemberIds.length} selected
                    </span>
                  </div>
                  <div className="max-h-56 space-y-2 overflow-y-auto overscroll-contain pr-1">
                    {ROOMMATES.map((rm) => {
                      const selected = selectedMemberIds.includes(rm.id);
                      return (
                        <button
                          key={rm.id}
                          type="button"
                          onClick={() => toggleMemberSelection(rm.id)}
                          aria-pressed={selected}
                          className={`btn-tactile flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left ${
                            selected
                              ? "border-[#0B5D5D] bg-[#ECF5F5]/60"
                              : "border-[#E6E4DF] bg-[#F7F7F5] hover:border-[#0B5D5D]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              style={{ backgroundColor: rm.avatarTone }}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            >
                              {rm.avatarInitials}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#111827]">
                                {rm.name}
                              </p>
                              <p className="truncate text-xs text-[#6B7280]">
                                {rm.neighborhood}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                                : "border-[#D1CEC7] bg-white"
                            }`}
                          >
                            {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {newChatError && (
                  <p aria-live="polite" className="text-xs font-medium text-[#C13515]">
                    {newChatError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={newChatSubmitting}
                  className="btn-tactile h-11 w-full rounded-full bg-[#0B5D5D] px-4 text-sm font-semibold text-white hover:bg-[#0B4747] disabled:opacity-60"
                >
                  {newChatSubmitting ? "Creating group…" : "Create group"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
