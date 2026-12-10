import fs from "node:fs";
import path from "node:path";
import { getDb } from "./index";
import { chatMessages, chatThreads, listings } from "./schema";
import { LISTINGS } from "../data/listings";
import { INITIAL_MESSAGES, INITIAL_THREADS } from "../data/messages";
import { dbRepo, seedPostgresIfEmpty } from "./repo";

function loadEnvLocalIfNeeded(): void {
  if (process.env.DATABASE_URL) return;
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envLocalPath)) return;
  const content = fs.readFileSync(envLocalPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main(): Promise<void> {
  loadEnvLocalIfNeeded();
  const db = getDb();
  if (db) {
    await seedPostgresIfEmpty(db);
    const nowIso = new Date().toISOString();

    // Upsert listings so updated coordinates (lat/lng) in LISTINGS are written to Neon Postgres
    for (const item of LISTINGS) {
      await db
        .insert(listings)
        .values({
          id: item.id,
          ownerUserId: null,
          title: item.title,
          area: item.area,
          neighborhood: item.neighborhood,
          housingType: item.housingType,
          monthlyRentAed: item.monthlyRentAed,
          payload: item,
          createdAt: nowIso,
        })
        .onConflictDoUpdate({
          target: listings.id,
          set: {
            title: item.title,
            area: item.area,
            neighborhood: item.neighborhood,
            housingType: item.housingType,
            monthlyRentAed: item.monthlyRentAed,
            payload: item,
          },
        });
    }

    // Ensure newly added seed threads & messages (including permanent Dubai Community Chat) are present idempotently
    for (const thread of INITIAL_THREADS) {
      const values = {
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
        members: thread.members ?? null,
        updatedAt: nowIso,
      };
      if (thread.id === "group-dubai-community") {
        await db
          .insert(chatThreads)
          .values(values)
          .onConflictDoUpdate({
            target: chatThreads.id,
            set: {
              participantName: thread.participantName,
              participantSubtitle: thread.participantSubtitle,
              avatarInitials: thread.avatarInitials,
              avatarTone: thread.avatarTone,
              activeNow: thread.activeNow,
              lastActiveText: thread.lastActiveText,
            },
          });
      } else {
        await db.insert(chatThreads).values(values).onConflictDoNothing();
      }
    }
    for (const msg of INITIAL_MESSAGES) {
      await db
        .insert(chatMessages)
        .values({
          id: msg.id,
          threadId: msg.threadId,
          senderId: msg.senderId,
          senderName: msg.senderName ?? null,
          senderTone: msg.senderTone ?? null,
          body: msg.body,
          replyToId: msg.replyToId ?? null,
          sharedListingId: msg.sharedListingId ?? null,
          reactions: msg.reactions,
          status: msg.status,
          createdAt: msg.createdAt,
        })
        .onConflictDoNothing();
    }
    const [allListings, allRoommates, chat] = await Promise.all([
      dbRepo.listListings(),
      dbRepo.listRoommates(),
      dbRepo.getChatSnapshot(),
    ]);
    console.log(
      `Seeded Neon Postgres: ${allListings.length} listings, ${allRoommates.length} roommates, ${chat.threads.length} threads, ${chat.messages.length} messages.`
    );
  } else {
    const [allListings, allRoommates, chat] = await Promise.all([
      dbRepo.listListings(),
      dbRepo.listRoommates(),
      dbRepo.getChatSnapshot(),
    ]);
    console.log(
      `DATABASE_URL not set; seeded local store: ${allListings.length} listings, ${allRoommates.length} roommates, ${chat.threads.length} threads, ${chat.messages.length} messages.`
    );
  }
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
