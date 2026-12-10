import { LISTINGS } from "@/data/listings";
import { ROOMMATES } from "@/data/roommates";
import { dbRepo } from "@/db/repo";
import type {
  ChatMember,
  ChatMessage,
  ChatRealtimeEvent,
  ChatThread,
} from "./types";

type Listener = (event: ChatRealtimeEvent) => void;

const globalForChatListeners = globalThis as unknown as {
  __propsearchChatListeners?: Set<Listener>;
};

function getListeners(): Set<Listener> {
  if (!globalForChatListeners.__propsearchChatListeners) {
    globalForChatListeners.__propsearchChatListeners = new Set();
  }
  return globalForChatListeners.__propsearchChatListeners;
}

function buildGroupInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "GC";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function resolveSenderMeta(
  thread: ChatThread,
  senderId: string,
  explicitName?: string,
  explicitTone?: string
): { senderName?: string; senderTone?: string } {
  const trimmedName = explicitName?.trim();
  if (senderId === "me" && !trimmedName) {
    return { senderName: "You", senderTone: "#14191F" };
  }
  const member = thread.members?.find((m) => m.id === senderId);
  if (member) {
    return {
      senderName: trimmedName || member.name,
      senderTone: explicitTone ?? member.avatarTone,
    };
  }
  const roommate = ROOMMATES.find((r) => r.id === senderId);
  if (roommate) {
    return {
      senderName: trimmedName || roommate.name,
      senderTone: explicitTone ?? roommate.avatarTone,
    };
  }
  if (thread.participantId === senderId) {
    return {
      senderName: trimmedName || thread.participantName,
      senderTone: explicitTone ?? thread.avatarTone,
    };
  }
  if (trimmedName) {
    return {
      senderName: trimmedName,
      senderTone: explicitTone ?? "#0B5D5D",
    };
  }
  return {};
}

async function ensureThread(threadId: string): Promise<ChatThread | null> {
  const snapshot = await dbRepo.getChatSnapshot();
  const existing = snapshot.threads.find((t) => t.id === threadId);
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
    return dbRepo.upsertChatThread(created);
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
    return dbRepo.upsertChatThread(created);
  }

  return null;
}

export const chatBroker = {
  async getSnapshot() {
    return dbRepo.getChatSnapshot();
  },

  async getSnapshotSince(sinceIso: string) {
    return dbRepo.getChatMessagesSince(sinceIso);
  },

  subscribe(listener: Listener): () => void {
    const listeners = getListeners();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  publish(event: ChatRealtimeEvent) {
    for (const listener of getListeners()) {
      listener(event);
    }
  },

  async createGroup(input: {
    name: string;
    memberIds: string[];
    creator?: { id: string; name: string };
  }): Promise<ChatThread> {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new Error("Please enter a group name.");
    }

    const creatorId = input.creator?.id ?? "me";
    const creatorName = input.creator?.name?.trim() || "You";

    const uniqueIds = Array.from(
      new Set(input.memberIds.filter((id) => id && id !== "me" && id !== creatorId))
    );
    const validRoommates = uniqueIds
      .map((id) => ROOMMATES.find((r) => r.id === id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    if (validRoommates.length < 2) {
      throw new Error("Select at least 2 roommates to create a group chat.");
    }

    const members: ChatMember[] = [
      {
        id: creatorId,
        name: creatorName,
        avatarInitials: input.creator ? buildGroupInitials(creatorName) : "YO",
        avatarTone: input.creator ? "#0B5D5D" : "#14191F",
      },
      ...validRoommates.map((rm) => ({
        id: rm.id,
        name: rm.name,
        avatarInitials: rm.avatarInitials,
        avatarTone: rm.avatarTone,
      })),
    ];

    const id = `group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const thread: ChatThread = {
      id,
      kind: "group",
      participantId: id,
      participantName: trimmedName,
      participantSubtitle: `${members.length} members · ${validRoommates
        .map((r) => r.name.split(" ")[0])
        .join(", ")}`,
      avatarInitials: buildGroupInitials(trimmedName),
      avatarTone: "#0B5D5D",
      activeNow: true,
      lastActiveText: "Active now",
      unreadCount: 0,
      members,
    };

    return dbRepo.upsertChatThread(thread);
  },

  async sendMessage(input: {
    threadId: string;
    senderId: string;
    senderName?: string;
    senderTone?: string;
    isSelf?: boolean;
    body: string;
    replyToId?: string;
    sharedListingId?: string;
  }): Promise<ChatMessage> {
    const trimmed = input.body.trim();
    if (!trimmed && !input.sharedListingId) {
      throw new Error("Please write a message before sending.");
    }

    const thread = await ensureThread(input.threadId);
    if (!thread) {
      throw new Error("Conversation thread not found.");
    }

    const { senderName, senderTone } = resolveSenderMeta(
      thread,
      input.senderId,
      input.senderName,
      input.senderTone
    );

    const message: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      threadId: input.threadId,
      senderId: input.senderId,
      senderName,
      senderTone,
      body: trimmed || "Shared a verified Dubai listing",
      createdAt: new Date().toISOString(),
      replyToId: input.replyToId,
      sharedListingId: input.sharedListingId,
      reactions: {},
      status: "delivered",
    };

    await dbRepo.appendChatMessage(message);

    const sentBySelf = input.isSelf ?? input.senderId === "me";
    if (!sentBySelf) {
      await dbRepo.upsertChatThread({
        ...thread,
        unreadCount: thread.unreadCount + 1,
        activeNow: true,
        lastActiveText: "Active now",
      });
    }

    this.publish({ type: "message", threadId: input.threadId, message });
    return message;
  },

  async toggleReaction(input: {
    threadId: string;
    messageId: string;
    emoji: string;
    userId: string;
  }): Promise<Record<string, string[]>> {
    const snapshot = await dbRepo.getChatSnapshot();
    const message = snapshot.messages.find(
      (m) => m.id === input.messageId && m.threadId === input.threadId
    );
    if (!message) {
      throw new Error("Message not found.");
    }

    const nextReactions: Record<string, string[]> = { ...message.reactions };
    const current = nextReactions[input.emoji] ?? [];
    const exists = current.includes(input.userId);
    const nextUsers = exists
      ? current.filter((id) => id !== input.userId)
      : [...current, input.userId];

    if (nextUsers.length === 0) {
      delete nextReactions[input.emoji];
    } else {
      nextReactions[input.emoji] = nextUsers;
    }

    await dbRepo.updateChatMessageReactions(
      input.threadId,
      input.messageId,
      nextReactions
    );

    this.publish({
      type: "reaction",
      threadId: input.threadId,
      messageId: input.messageId,
      reactions: nextReactions,
    });
    return nextReactions;
  },

  setTyping(input: { threadId: string; userId: string; isTyping: boolean }) {
    this.publish({
      type: "typing",
      threadId: input.threadId,
      userId: input.userId,
      isTyping: input.isTyping,
    });
  },

  async markRead(input: { threadId: string; readerId: string }) {
    await dbRepo.markChatThreadRead(input.threadId, input.readerId);
    this.publish({
      type: "read",
      threadId: input.threadId,
      readerId: input.readerId,
    });
  },

  ensureThread,
};
