import { INITIAL_MESSAGES, INITIAL_THREADS } from "@/data/messages";
import { LISTINGS } from "@/data/listings";
import { ROOMMATES } from "@/data/roommates";
import type { ChatMessage, ChatRealtimeEvent, ChatThread } from "./types";

type Listener = (event: ChatRealtimeEvent) => void;

interface BrokerState {
  threads: ChatThread[];
  messages: ChatMessage[];
  listeners: Set<Listener>;
}

const globalForChat = globalThis as unknown as {
  __propsearchChatState?: BrokerState;
};

// shortcut: in-memory store resets on server restart; swap for Redis/DB when scaling multi-instance
function getState(): BrokerState {
  if (!globalForChat.__propsearchChatState) {
    globalForChat.__propsearchChatState = {
      threads: structuredClone(INITIAL_THREADS),
      messages: structuredClone(INITIAL_MESSAGES),
      listeners: new Set(),
    };
  }
  return globalForChat.__propsearchChatState;
}

function ensureThread(threadId: string): ChatThread | null {
  const state = getState();
  const existing = state.threads.find((t) => t.id === threadId);
  if (existing) return existing;

  if (threadId.startsWith("roommate-")) {
    const roommateId = threadId.replace("roommate-", "");
    const rm = ROOMMATES.find((r) => r.id === roommateId);
    if (!rm) return null;
    const created: ChatThread = {
      id: threadId,
      kind: "roommate",
      participantId: rm.id,
      participantName: rm.name,
      participantSubtitle: `${rm.institutionOrCompany} · ${rm.neighborhood}`,
      avatarInitials: rm.avatarInitials,
      avatarTone: rm.avatarTone,
      activeNow: true,
      lastActiveText: "Active now",
      unreadCount: 0,
      roommateId: rm.id,
    };
    state.threads.unshift(created);
    return created;
  }

  if (threadId.startsWith("landlord-")) {
    const listingId = threadId.replace("landlord-", "");
    const listing = LISTINGS.find((l) => l.id === listingId);
    if (!listing) return null;
    const created: ChatThread = {
      id: threadId,
      kind: "landlord",
      participantId: `landlord-${listing.id}`,
      participantName: listing.landlord.name,
      participantSubtitle: `${listing.landlord.role} · ${listing.title}`,
      avatarInitials: listing.landlord.avatarInitials,
      avatarTone: "#C86D4B",
      activeNow: true,
      lastActiveText: "Active now",
      unreadCount: 0,
      listingId: listing.id,
    };
    state.threads.unshift(created);
    return created;
  }

  return null;
}

export const chatBroker = {
  getSnapshot() {
    const state = getState();
    return {
      threads: state.threads,
      messages: state.messages,
    };
  },

  subscribe(listener: Listener): () => void {
    const state = getState();
    state.listeners.add(listener);
    return () => {
      state.listeners.delete(listener);
    };
  },

  publish(event: ChatRealtimeEvent) {
    const state = getState();
    for (const listener of state.listeners) {
      listener(event);
    }
  },

  sendMessage(input: {
    threadId: string;
    senderId: string;
    body: string;
    replyToId?: string;
    sharedListingId?: string;
  }): ChatMessage {
    const state = getState();
    const trimmed = input.body.trim();
    if (!trimmed && !input.sharedListingId) {
      throw new Error("Please write a message before sending.");
    }

    const thread = ensureThread(input.threadId);
    if (!thread) {
      throw new Error("Conversation thread not found.");
    }

    const message: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      threadId: input.threadId,
      senderId: input.senderId,
      body: trimmed || "Shared a verified Dubai listing",
      createdAt: new Date().toISOString(),
      replyToId: input.replyToId,
      sharedListingId: input.sharedListingId,
      reactions: {},
      status: "delivered",
    };

    state.messages.push(message);
    if (input.senderId !== "me") {
      thread.unreadCount += 1;
    }
    thread.activeNow = true;
    thread.lastActiveText = "Active now";

    this.publish({ type: "message", threadId: input.threadId, message });
    return message;
  },

  toggleReaction(input: {
    threadId: string;
    messageId: string;
    emoji: string;
    userId: string;
  }): Record<string, string[]> {
    const state = getState();
    const message = state.messages.find(
      (m) => m.id === input.messageId && m.threadId === input.threadId
    );
    if (!message) {
      throw new Error("Message not found.");
    }
    const current = message.reactions[input.emoji] ?? [];
    const exists = current.includes(input.userId);
    const nextUsers = exists
      ? current.filter((id) => id !== input.userId)
      : [...current, input.userId];

    if (nextUsers.length === 0) {
      delete message.reactions[input.emoji];
    } else {
      message.reactions[input.emoji] = nextUsers;
    }

    this.publish({
      type: "reaction",
      threadId: input.threadId,
      messageId: input.messageId,
      reactions: { ...message.reactions },
    });
    return message.reactions;
  },

  setTyping(input: { threadId: string; userId: string; isTyping: boolean }) {
    this.publish({
      type: "typing",
      threadId: input.threadId,
      userId: input.userId,
      isTyping: input.isTyping,
    });
  },

  markRead(input: { threadId: string; readerId: string }) {
    const state = getState();
    const thread = state.threads.find((t) => t.id === input.threadId);
    if (thread && input.readerId === "me") {
      thread.unreadCount = 0;
    }
    for (const msg of state.messages) {
      if (msg.threadId === input.threadId && msg.senderId !== input.readerId) {
        msg.status = "seen";
      }
    }
    this.publish({ type: "read", threadId: input.threadId, readerId: input.readerId });
  },

  ensureThread,
};
