import fs from "node:fs";
import path from "node:path";
import { getDb } from "./index";
import { chatMessages, chatThreads } from "./schema";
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
    // Ensure newly added seed threads & messages (such as Dubai group chats) are present idempotently
    for (const thread of INITIAL_THREADS) {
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
          members: thread.members ?? null,
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoNothing();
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
