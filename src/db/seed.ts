import fs from "node:fs";
import path from "node:path";
import { getDb } from "./index";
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
