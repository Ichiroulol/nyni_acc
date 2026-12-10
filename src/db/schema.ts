import { boolean, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import type {
  BookingRecord,
  ChatMember,
  ChatMessage,
  ChatThread,
  ChequePlan,
  Listing,
  RoommateProfile,
  UserLifestyleProfile,
} from "@/lib/types";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<"student" | "host">().notNull(),
  isVerifiedStudent: boolean("is_verified_student").notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: text("expires_at").notNull(),
  createdAt: text("created_at").notNull(),
});

export const listings = pgTable("listings", {
  id: text("id").primaryKey(),
  ownerUserId: text("owner_user_id"),
  title: text("title").notNull(),
  area: text("area").notNull(),
  neighborhood: text("neighborhood").notNull(),
  housingType: text("housing_type").notNull(),
  monthlyRentAed: integer("monthly_rent_aed").notNull(),
  payload: jsonb("payload").$type<Listing>().notNull(),
  createdAt: text("created_at").notNull(),
});

export const bookings = pgTable("bookings", {
  id: text("id").primaryKey(),
  listingId: text("listing_id").notNull(),
  userId: text("user_id"),
  guestName: text("guest_name").notNull(),
  guestEmail: text("guest_email").notNull(),
  guestPhone: text("guest_phone").notNull(),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out").notNull(),
  guests: integer("guests").notNull(),
  cheques: integer("cheques").$type<ChequePlan>().notNull(),
  totalDueAed: integer("total_due_aed").notNull(),
  status: text("status").$type<BookingRecord["status"]>().notNull(),
  createdAt: text("created_at").notNull(),
});

export const roommateProfiles = pgTable("roommate_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  payload: jsonb("payload").$type<RoommateProfile>().notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const chatThreads = pgTable("chat_threads", {
  id: text("id").primaryKey(),
  kind: text("kind").$type<ChatThread["kind"]>().notNull(),
  participantId: text("participant_id").notNull(),
  participantName: text("participant_name").notNull(),
  participantSubtitle: text("participant_subtitle").notNull(),
  avatarInitials: text("avatar_initials").notNull(),
  avatarTone: text("avatar_tone").notNull(),
  activeNow: boolean("active_now").notNull().default(false),
  lastActiveText: text("last_active_text").notNull(),
  unreadCount: integer("unread_count").notNull().default(0),
  listingId: text("listing_id"),
  roommateId: text("roommate_id"),
  members: jsonb("members").$type<ChatMember[] | undefined>(),
  updatedAt: text("updated_at").notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: text("id").primaryKey(),
  threadId: text("thread_id")
    .notNull()
    .references(() => chatThreads.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull(),
  senderName: text("sender_name"),
  senderTone: text("sender_tone"),
  body: text("body").notNull(),
  replyToId: text("reply_to_id"),
  sharedListingId: text("shared_listing_id"),
  reactions: jsonb("reactions").$type<Record<string, string[]>>().notNull(),
  status: text("status").$type<ChatMessage["status"]>().notNull(),
  createdAt: text("created_at").notNull(),
});

export const userStates = pgTable("user_states", {
  userId: text("user_id").primaryKey(),
  savedListingIds: jsonb("saved_listing_ids").$type<string[]>().notNull(),
  savedDealIds: jsonb("saved_deal_ids").$type<string[]>().notNull(),
  lifestyleProfile: jsonb("lifestyle_profile").$type<UserLifestyleProfile>().notNull(),
  updatedAt: text("updated_at").notNull(),
});
