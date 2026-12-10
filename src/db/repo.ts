import fs from "node:fs";
import path from "node:path";
import { and, asc, desc, eq, gt, ne, or } from "drizzle-orm";
import { LISTINGS } from "@/data/listings";
import { INITIAL_MESSAGES, INITIAL_THREADS } from "@/data/messages";
import { ROOMMATES } from "@/data/roommates";
import type {
  AuthUser,
  BookingRecord,
  ChatMessage,
  ChatThread,
  Listing,
  RoommateProfile,
  UserLifestyleProfile,
} from "@/lib/types";
import { getDb, type DbClient } from "./index";
import {
  bookings,
  chatMessages,
  chatThreads,
  listings,
  roommateProfiles,
  sessions,
  users,
  userStates,
} from "./schema";

interface StoredUser extends AuthUser {
  passwordHash: string;
}

interface StoredSession {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

interface StoredUserState {
  userId: string;
  savedListingIds: string[];
  savedDealIds: string[];
  lifestyleProfile: UserLifestyleProfile;
  updatedAt: string;
}

interface StoredThread extends ChatThread {
  updatedAt: string;
}

interface LocalDbStore {
  seeded: boolean;
  users: StoredUser[];
  sessions: StoredSession[];
  listings: { payload: Listing; ownerUserId: string | null; createdAt: string }[];
  bookings: BookingRecord[];
  roommates: RoommateProfile[];
  chatThreads: StoredThread[];
  chatMessages: ChatMessage[];
  userStates: Record<string, StoredUserState>;
}

declare global {
  var __propsearchLocalDb: LocalDbStore | undefined;
  var __propsearchPgSeeded: Promise<void> | undefined;
}

const LOCAL_DB_PATH = path.resolve(process.cwd(), "data", "local-db.json");

function isVitest(): boolean {
  return process.env.VITEST === "true";
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createEmptyStore(): LocalDbStore {
  return {
    seeded: false,
    users: [],
    sessions: [],
    listings: [],
    bookings: [],
    roommates: [],
    chatThreads: [],
    chatMessages: [],
    userStates: {},
  };
}

function seedLocalStoreIfEmpty(store: LocalDbStore): void {
  const nowIso = new Date().toISOString();
  if (store.listings.length === 0) {
    store.listings = LISTINGS.map((item) => ({
      payload: clone(item),
      ownerUserId: null,
      createdAt: nowIso,
    }));
  }
  if (store.roommates.length === 0) {
    store.roommates = clone(ROOMMATES);
  }
  if (store.chatThreads.length === 0) {
    store.chatThreads = INITIAL_THREADS.map((thread) => ({
      ...clone(thread),
      updatedAt: nowIso,
    }));
    if (store.chatMessages.length === 0) {
      store.chatMessages = clone(INITIAL_MESSAGES);
    }
  }
  store.seeded = true;
}

function persistLocalStore(store: LocalDbStore): void {
  if (isVitest()) return;
  const dir = path.dirname(LOCAL_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(store, null, 2), "utf8");
}

function getLocalStore(): LocalDbStore {
  if (!globalThis.__propsearchLocalDb) {
    let store: LocalDbStore | null = null;
    if (!isVitest() && fs.existsSync(LOCAL_DB_PATH)) {
      try {
        const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
        store = JSON.parse(raw) as LocalDbStore;
      } catch {
        store = null;
      }
    }
    if (!store) {
      store = createEmptyStore();
    }
    if (!store.seeded || store.listings.length === 0) {
      seedLocalStoreIfEmpty(store);
      persistLocalStore(store);
    }
    globalThis.__propsearchLocalDb = store;
  }
  return globalThis.__propsearchLocalDb;
}

/**
 * Idempotently seeds Postgres tables with Dubai listings, roommates, and initial chat threads/messages.
 */
export async function seedPostgresIfEmpty(db: DbClient): Promise<void> {
  const nowIso = new Date().toISOString();

  const existingListings = await db
    .select({ id: listings.id })
    .from(listings)
    .limit(1);
  if (existingListings.length === 0) {
    await db
      .insert(listings)
      .values(
        LISTINGS.map((item) => ({
          id: item.id,
          ownerUserId: null,
          title: item.title,
          area: item.area,
          neighborhood: item.neighborhood,
          housingType: item.housingType,
          monthlyRentAed: item.monthlyRentAed,
          payload: item,
          createdAt: nowIso,
        }))
      )
      .onConflictDoNothing();
  }

  const existingRoommates = await db
    .select({ id: roommateProfiles.id })
    .from(roommateProfiles)
    .limit(1);
  if (existingRoommates.length === 0) {
    await db
      .insert(roommateProfiles)
      .values(
        ROOMMATES.map((rm) => ({
          id: rm.id,
          userId: null,
          payload: rm,
          updatedAt: nowIso,
        }))
      )
      .onConflictDoNothing();
  }

  const existingThreads = await db
    .select({ id: chatThreads.id })
    .from(chatThreads)
    .limit(1);
  if (existingThreads.length === 0) {
    await db
      .insert(chatThreads)
      .values(
        INITIAL_THREADS.map((t) => ({
          id: t.id,
          kind: t.kind,
          participantId: t.participantId,
          participantName: t.participantName,
          participantSubtitle: t.participantSubtitle,
          avatarInitials: t.avatarInitials,
          avatarTone: t.avatarTone,
          activeNow: t.activeNow,
          lastActiveText: t.lastActiveText,
          unreadCount: t.unreadCount,
          listingId: t.listingId ?? null,
          roommateId: t.roommateId ?? null,
          members: t.members,
          updatedAt: nowIso,
        }))
      )
      .onConflictDoNothing();

    await db
      .insert(chatMessages)
      .values(
        INITIAL_MESSAGES.map((m) => ({
          id: m.id,
          threadId: m.threadId,
          senderId: m.senderId,
          senderName: m.senderName ?? null,
          senderTone: m.senderTone ?? null,
          body: m.body,
          replyToId: m.replyToId ?? null,
          sharedListingId: m.sharedListingId ?? null,
          reactions: m.reactions,
          status: m.status,
          createdAt: m.createdAt,
        }))
      )
      .onConflictDoNothing();
  }
}

async function ensurePgSeeded(db: DbClient): Promise<void> {
  if (!globalThis.__propsearchPgSeeded) {
    globalThis.__propsearchPgSeeded = seedPostgresIfEmpty(db).catch((err) => {
      globalThis.__propsearchPgSeeded = undefined;
      throw err;
    });
  }
  await globalThis.__propsearchPgSeeded;
}

function mergeBookedRanges(
  listing: Listing,
  activeBookings: { checkIn: string; checkOut: string }[]
): Listing {
  const baseRanges = Array.isArray(listing.bookedDateRanges)
    ? listing.bookedDateRanges
    : [];
  const seen = new Set(baseRanges.map((r) => `${r.start}::${r.end}`));
  const merged = [...baseRanges];
  for (const b of activeBookings) {
    if (!b.checkIn || !b.checkOut) continue;
    const key = `${b.checkIn}::${b.checkOut}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push({ start: b.checkIn, end: b.checkOut });
    }
  }
  return {
    ...listing,
    bookedDateRanges: merged,
  };
}

function toAuthUser(row: {
  id: string;
  email: string;
  name: string;
  role: "student" | "host";
  isVerifiedStudent: boolean;
  createdAt: string;
}): AuthUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isVerifiedStudent: row.isVerifiedStudent,
    createdAt: row.createdAt,
  };
}

function toChatThread(row: typeof chatThreads.$inferSelect): ChatThread {
  return {
    id: row.id,
    kind: row.kind,
    participantId: row.participantId,
    participantName: row.participantName,
    participantSubtitle: row.participantSubtitle,
    avatarInitials: row.avatarInitials,
    avatarTone: row.avatarTone,
    activeNow: row.activeNow,
    lastActiveText: row.lastActiveText,
    unreadCount: row.unreadCount,
    ...(row.id === "group-dubai-community" ? { isPermanent: true } : {}),
    ...(row.listingId ? { listingId: row.listingId } : {}),
    ...(row.roommateId ? { roommateId: row.roommateId } : {}),
    ...(row.members ? { members: row.members } : {}),
  };
}

function pinPermanentThreads(threads: ChatThread[]): ChatThread[] {
  const isPerm = (t: ChatThread) =>
    Boolean(t.isPermanent || t.id === "group-dubai-community");
  return [...threads].sort((a, b) => Number(isPerm(b)) - Number(isPerm(a)));
}

function toChatMessage(row: typeof chatMessages.$inferSelect): ChatMessage {
  return {
    id: row.id,
    threadId: row.threadId,
    senderId: row.senderId,
    ...(row.senderName ? { senderName: row.senderName } : {}),
    ...(row.senderTone ? { senderTone: row.senderTone } : {}),
    body: row.body,
    createdAt: row.createdAt,
    ...(row.replyToId ? { replyToId: row.replyToId } : {}),
    ...(row.sharedListingId ? { sharedListingId: row.sharedListingId } : {}),
    reactions: row.reactions ?? {},
    status: row.status,
  };
}

function toBookingRecord(row: typeof bookings.$inferSelect): BookingRecord {
  return {
    id: row.id,
    listingId: row.listingId,
    userId: row.userId,
    guestName: row.guestName,
    guestEmail: row.guestEmail,
    guestPhone: row.guestPhone,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    guests: row.guests,
    cheques: row.cheques,
    totalDueAed: row.totalDueAed,
    status: row.status,
    createdAt: row.createdAt,
  };
}

export const dbRepo = {
  async listListings(): Promise<Listing[]> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      return store.listings.map((entry) => {
        const active = store.bookings.filter(
          (b) => b.listingId === entry.payload.id && b.status !== "cancelled"
        );
        return mergeBookedRanges(clone(entry.payload), active);
      });
    }
    await ensurePgSeeded(db);
    const [rows, activeBookings] = await Promise.all([
      db.select().from(listings).orderBy(asc(listings.createdAt)),
      db
        .select({
          listingId: bookings.listingId,
          checkIn: bookings.checkIn,
          checkOut: bookings.checkOut,
        })
        .from(bookings)
        .where(ne(bookings.status, "cancelled")),
    ]);
    const bookingsByListing = new Map<
      string,
      { checkIn: string; checkOut: string }[]
    >();
    for (const b of activeBookings) {
      const list = bookingsByListing.get(b.listingId) ?? [];
      list.push({ checkIn: b.checkIn, checkOut: b.checkOut });
      bookingsByListing.set(b.listingId, list);
    }
    return rows.map((row) =>
      mergeBookedRanges(row.payload, bookingsByListing.get(row.id) ?? [])
    );
  },

  async getListingById(id: string): Promise<Listing | null> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const entry = store.listings.find((l) => l.payload.id === id);
      if (!entry) return null;
      const active = store.bookings.filter(
        (b) => b.listingId === id && b.status !== "cancelled"
      );
      return mergeBookedRanges(clone(entry.payload), active);
    }
    await ensurePgSeeded(db);
    const [row] = await db
      .select()
      .from(listings)
      .where(eq(listings.id, id))
      .limit(1);
    if (!row) return null;
    const active = await db
      .select({ checkIn: bookings.checkIn, checkOut: bookings.checkOut })
      .from(bookings)
      .where(
        and(eq(bookings.listingId, id), ne(bookings.status, "cancelled"))
      );
    return mergeBookedRanges(row.payload, active);
  },

  async createListing(
    listing: Listing,
    ownerUserId?: string | null
  ): Promise<Listing> {
    const db = getDb();
    const nowIso = new Date().toISOString();
    if (!db) {
      const store = getLocalStore();
      const copy = clone(listing);
      const existingIdx = store.listings.findIndex(
        (l) => l.payload.id === copy.id
      );
      const record = {
        payload: copy,
        ownerUserId: ownerUserId ?? null,
        createdAt: nowIso,
      };
      if (existingIdx >= 0) {
        store.listings[existingIdx] = record;
      } else {
        store.listings.push(record);
      }
      persistLocalStore(store);
      return clone(copy);
    }
    await ensurePgSeeded(db);
    await db
      .insert(listings)
      .values({
        id: listing.id,
        ownerUserId: ownerUserId ?? null,
        title: listing.title,
        area: listing.area,
        neighborhood: listing.neighborhood,
        housingType: listing.housingType,
        monthlyRentAed: listing.monthlyRentAed,
        payload: listing,
        createdAt: nowIso,
      })
      .onConflictDoUpdate({
        target: listings.id,
        set: {
          title: listing.title,
          area: listing.area,
          neighborhood: listing.neighborhood,
          housingType: listing.housingType,
          monthlyRentAed: listing.monthlyRentAed,
          payload: listing,
        },
      });
    return listing;
  },

  async listBookings(filter?: {
    userId?: string;
    email?: string;
  }): Promise<BookingRecord[]> {
    const normalizedEmail = filter?.email?.trim().toLowerCase();
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const filtered = store.bookings.filter((b) => {
        if (filter?.userId && normalizedEmail) {
          return (
            b.userId === filter.userId ||
            b.guestEmail.toLowerCase() === normalizedEmail
          );
        }
        if (filter?.userId) return b.userId === filter.userId;
        if (normalizedEmail) {
          return b.guestEmail.toLowerCase() === normalizedEmail;
        }
        return true;
      });
      return clone(filtered).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    }
    await ensurePgSeeded(db);
    const conditions = [];
    if (filter?.userId && normalizedEmail) {
      conditions.push(
        or(
          eq(bookings.userId, filter.userId),
          eq(bookings.guestEmail, normalizedEmail)
        )
      );
    } else if (filter?.userId) {
      conditions.push(eq(bookings.userId, filter.userId));
    } else if (normalizedEmail) {
      conditions.push(eq(bookings.guestEmail, normalizedEmail));
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(bookings)
            .where(conditions[0])
            .orderBy(desc(bookings.createdAt))
        : await db.select().from(bookings).orderBy(desc(bookings.createdAt));

    return rows.map(toBookingRecord);
  },

  async createBooking(booking: BookingRecord): Promise<BookingRecord> {
    const normalized: BookingRecord = {
      ...booking,
      guestEmail: booking.guestEmail.trim().toLowerCase(),
      userId: booking.userId ?? null,
    };
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      store.bookings.unshift(clone(normalized));
      persistLocalStore(store);
      return clone(normalized);
    }
    await ensurePgSeeded(db);
    await db.insert(bookings).values({
      id: normalized.id,
      listingId: normalized.listingId,
      userId: normalized.userId ?? null,
      guestName: normalized.guestName,
      guestEmail: normalized.guestEmail,
      guestPhone: normalized.guestPhone,
      checkIn: normalized.checkIn,
      checkOut: normalized.checkOut,
      guests: normalized.guests,
      cheques: normalized.cheques,
      totalDueAed: normalized.totalDueAed,
      status: normalized.status,
      createdAt: normalized.createdAt,
    });
    return normalized;
  },

  async cancelBooking(
    id: string,
    userId?: string | null
  ): Promise<BookingRecord | null> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const target = store.bookings.find((b) => b.id === id);
      if (!target) return null;
      if ((target.userId ?? null) !== (userId ?? null)) {
        return null;
      }
      target.status = "cancelled";
      persistLocalStore(store);
      return clone(target);
    }
    await ensurePgSeeded(db);
    const [existing] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .limit(1);
    if (!existing) return null;
    if ((existing.userId ?? null) !== (userId ?? null)) {
      return null;
    }
    const [updated] = await db
      .update(bookings)
      .set({ status: "cancelled" })
      .where(eq(bookings.id, id))
      .returning();
    return updated ? toBookingRecord(updated) : null;
  },

  async getUserByEmail(
    email: string
  ): Promise<(AuthUser & { passwordHash: string }) | null> {
    const normalized = email.trim().toLowerCase();
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const found = store.users.find(
        (u) => u.email.toLowerCase() === normalized
      );
      return found ? clone(found) : null;
    }
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalized))
      .limit(1);
    if (!row) return null;
    return {
      ...toAuthUser(row),
      passwordHash: row.passwordHash,
    };
  },

  async getUserById(id: string): Promise<AuthUser | null> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const found = store.users.find((u) => u.id === id);
      return found ? toAuthUser(found) : null;
    }
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return row ? toAuthUser(row) : null;
  },

  async createUser(input: {
    id: string;
    email: string;
    name: string;
    passwordHash: string;
    role: "student" | "host";
    isVerifiedStudent: boolean;
    createdAt: string;
  }): Promise<AuthUser> {
    const normalized = {
      ...input,
      email: input.email.trim().toLowerCase(),
    };
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const duplicate = store.users.some(
        (u) =>
          u.email.toLowerCase() === normalized.email || u.id === normalized.id
      );
      if (duplicate) {
        throw new Error("User with this email or id already exists.");
      }
      store.users.push(clone(normalized));
      persistLocalStore(store);
      return toAuthUser(normalized);
    }
    await db.insert(users).values(normalized);
    return toAuthUser(normalized);
  },

  async createSession(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: string;
    createdAt: string;
  }): Promise<void> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      store.sessions.push(clone(input));
      persistLocalStore(store);
      return;
    }
    await db.insert(sessions).values(input);
  },

  async getUserBySessionTokenHash(tokenHash: string): Promise<AuthUser | null> {
    const nowIso = new Date().toISOString();
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const session = store.sessions.find(
        (s) => s.tokenHash === tokenHash && s.expiresAt > nowIso
      );
      if (!session) return null;
      const user = store.users.find((u) => u.id === session.userId);
      return user ? toAuthUser(user) : null;
    }
    const [row] = await db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, nowIso))
      )
      .limit(1);
    return row ? toAuthUser(row.user) : null;
  },

  async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      store.sessions = store.sessions.filter((s) => s.tokenHash !== tokenHash);
      persistLocalStore(store);
      return;
    }
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  },

  async getUserState(userId: string): Promise<{
    savedListingIds: string[];
    savedDealIds: string[];
    lifestyleProfile: UserLifestyleProfile | null;
  }> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const state = store.userStates[userId];
      if (!state) {
        return {
          savedListingIds: [],
          savedDealIds: [],
          lifestyleProfile: null,
        };
      }
      return {
        savedListingIds: clone(state.savedListingIds),
        savedDealIds: clone(state.savedDealIds),
        lifestyleProfile: clone(state.lifestyleProfile),
      };
    }
    const [row] = await db
      .select()
      .from(userStates)
      .where(eq(userStates.userId, userId))
      .limit(1);
    if (!row) {
      return { savedListingIds: [], savedDealIds: [], lifestyleProfile: null };
    }
    return {
      savedListingIds: row.savedListingIds,
      savedDealIds: row.savedDealIds,
      lifestyleProfile: row.lifestyleProfile,
    };
  },

  async upsertUserState(
    userId: string,
    state: {
      savedListingIds: string[];
      savedDealIds: string[];
      lifestyleProfile: UserLifestyleProfile;
    }
  ): Promise<void> {
    const nowIso = new Date().toISOString();
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      store.userStates[userId] = {
        userId,
        savedListingIds: clone(state.savedListingIds),
        savedDealIds: clone(state.savedDealIds),
        lifestyleProfile: clone(state.lifestyleProfile),
        updatedAt: nowIso,
      };
      persistLocalStore(store);
      return;
    }
    await db
      .insert(userStates)
      .values({
        userId,
        savedListingIds: state.savedListingIds,
        savedDealIds: state.savedDealIds,
        lifestyleProfile: state.lifestyleProfile,
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: userStates.userId,
        set: {
          savedListingIds: state.savedListingIds,
          savedDealIds: state.savedDealIds,
          lifestyleProfile: state.lifestyleProfile,
          updatedAt: nowIso,
        },
      });
  },

  async getChatSnapshot(): Promise<{
    threads: ChatThread[];
    messages: ChatMessage[];
  }> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const sortedThreads = [...store.chatThreads]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(({ updatedAt: _u, ...thread }) => clone(thread));
      return {
        threads: pinPermanentThreads(sortedThreads),
        messages: clone(store.chatMessages).sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt)
        ),
      };
    }
    await ensurePgSeeded(db);
    const [threadRows, messageRows] = await Promise.all([
      db.select().from(chatThreads).orderBy(desc(chatThreads.updatedAt)),
      db.select().from(chatMessages).orderBy(asc(chatMessages.createdAt)),
    ]);
    return {
      threads: pinPermanentThreads(threadRows.map(toChatThread)),
      messages: messageRows.map(toChatMessage),
    };
  },

  async getChatMessagesSince(sinceIso: string): Promise<{
    threads: ChatThread[];
    messages: ChatMessage[];
  }> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const sortedThreads = [...store.chatThreads]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(({ updatedAt: _u, ...thread }) => clone(thread));
      return {
        threads: pinPermanentThreads(sortedThreads),
        messages: clone(
          store.chatMessages.filter((m) => m.createdAt > sinceIso)
        ).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      };
    }
    await ensurePgSeeded(db);
    const [threadRows, messageRows] = await Promise.all([
      db.select().from(chatThreads).orderBy(desc(chatThreads.updatedAt)),
      db
        .select()
        .from(chatMessages)
        .where(gt(chatMessages.createdAt, sinceIso))
        .orderBy(asc(chatMessages.createdAt)),
    ]);
    return {
      threads: pinPermanentThreads(threadRows.map(toChatThread)),
      messages: messageRows.map(toChatMessage),
    };
  },

  async upsertChatThread(thread: ChatThread): Promise<ChatThread> {
    const nowIso = new Date().toISOString();
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const idx = store.chatThreads.findIndex((t) => t.id === thread.id);
      const record: StoredThread = { ...clone(thread), updatedAt: nowIso };
      if (idx >= 0) {
        store.chatThreads[idx] = record;
      } else {
        store.chatThreads.unshift(record);
      }
      persistLocalStore(store);
      return clone(thread);
    }
    await ensurePgSeeded(db);
    await db
      .insert(chatThreads)
      .values({
        id: thread.id,
        kind: thread.kind,
        participantId: thread.participantId,
        participantName: thread.participantName,
        participantSubtitle: thread.participantSubtitle,
        avatarInitials: thread.avatarInitials,
        avatarTone: thread.avatarTone,
        activeNow: thread.activeNow,
        lastActiveText: thread.lastActiveText,
        unreadCount: thread.unreadCount,
        listingId: thread.listingId ?? null,
        roommateId: thread.roommateId ?? null,
        members: thread.members,
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: chatThreads.id,
        set: {
          participantName: thread.participantName,
          participantSubtitle: thread.participantSubtitle,
          activeNow: thread.activeNow,
          lastActiveText: thread.lastActiveText,
          unreadCount: thread.unreadCount,
          members: thread.members,
          updatedAt: nowIso,
        },
      });
    return thread;
  },

  async appendChatMessage(message: ChatMessage): Promise<ChatMessage> {
    const nowIso = new Date().toISOString();
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      store.chatMessages.push(clone(message));
      const thread = store.chatThreads.find((t) => t.id === message.threadId);
      if (thread) {
        thread.updatedAt = nowIso;
        thread.lastActiveText = "Active now";
      }
      persistLocalStore(store);
      return clone(message);
    }
    await ensurePgSeeded(db);
    await db.insert(chatMessages).values({
      id: message.id,
      threadId: message.threadId,
      senderId: message.senderId,
      senderName: message.senderName ?? null,
      senderTone: message.senderTone ?? null,
      body: message.body,
      replyToId: message.replyToId ?? null,
      sharedListingId: message.sharedListingId ?? null,
      reactions: message.reactions,
      status: message.status,
      createdAt: message.createdAt,
    });
    await db
      .update(chatThreads)
      .set({ updatedAt: nowIso, lastActiveText: "Active now" })
      .where(eq(chatThreads.id, message.threadId));
    return message;
  },

  async updateChatMessageReactions(
    threadId: string,
    messageId: string,
    reactions: Record<string, string[]>
  ): Promise<void> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const msg = store.chatMessages.find(
        (m) => m.id === messageId && m.threadId === threadId
      );
      if (msg) {
        msg.reactions = clone(reactions);
        persistLocalStore(store);
      }
      return;
    }
    await ensurePgSeeded(db);
    await db
      .update(chatMessages)
      .set({ reactions })
      .where(
        and(eq(chatMessages.id, messageId), eq(chatMessages.threadId, threadId))
      );
  },

  async markChatThreadRead(threadId: string, readerId: string): Promise<void> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      const thread = store.chatThreads.find((t) => t.id === threadId);
      if (thread) {
        thread.unreadCount = 0;
      }
      for (const msg of store.chatMessages) {
        if (msg.threadId === threadId && msg.senderId !== readerId) {
          msg.status = "seen";
        }
      }
      persistLocalStore(store);
      return;
    }
    await ensurePgSeeded(db);
    await Promise.all([
      db
        .update(chatThreads)
        .set({ unreadCount: 0 })
        .where(eq(chatThreads.id, threadId)),
      db
        .update(chatMessages)
        .set({ status: "seen" })
        .where(
          and(
            eq(chatMessages.threadId, threadId),
            ne(chatMessages.senderId, readerId)
          )
        ),
    ]);
  },

  async listRoommates(): Promise<RoommateProfile[]> {
    const db = getDb();
    if (!db) {
      const store = getLocalStore();
      return clone(store.roommates);
    }
    await ensurePgSeeded(db);
    const rows = await db.select().from(roommateProfiles);
    return rows.map((r) => r.payload);
  },
};
