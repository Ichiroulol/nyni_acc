import { beforeEach, describe, expect, it } from "vitest";
import { dbRepo } from "@/db/repo";
import type {
  BookingRecord,
  ChatMessage,
  ChatThread,
  Listing,
  UserLifestyleProfile,
} from "@/lib/types";

describe("dbRepo (local/in-memory fallback in Vitest)", () => {
  beforeEach(() => {
    globalThis.__propsearchLocalDb = undefined;
  });

  it("idempotently seeds 10 Dubai listings, 8 roommates, and initial chat threads", async () => {
    const firstListings = await dbRepo.listListings();
    const secondListings = await dbRepo.listListings();
    const roommates = await dbRepo.listRoommates();
    const chat = await dbRepo.getChatSnapshot();

    expect(firstListings).toHaveLength(10);
    expect(secondListings).toHaveLength(10);
    expect(roommates).toHaveLength(8);
    expect(chat.threads.length).toBeGreaterThanOrEqual(5);
    expect(chat.messages.length).toBeGreaterThanOrEqual(7);
  });

  it("creates a new Dubai listing and retrieves it by id", async () => {
    const base = (await dbRepo.listListings())[0];
    const newListing: Listing = {
      ...base,
      id: "dubai-marina-test-studio",
      title: "Canal View Studio in Dubai Marina",
      area: "Dubai Marina",
      neighborhood: "Dubai Marina",
      monthlyRentAed: 5400,
      bookedDateRanges: [],
    };

    const created = await dbRepo.createListing(newListing, "host-user-1");
    expect(created.id).toBe("dubai-marina-test-studio");

    const fetched = await dbRepo.getListingById("dubai-marina-test-studio");
    expect(fetched).not.toBeNull();
    expect(fetched?.title).toBe("Canal View Studio in Dubai Marina");
    expect(fetched?.monthlyRentAed).toBe(5400);

    const all = await dbRepo.listListings();
    expect(all).toHaveLength(11);
  });

  it("creates and cancels a booking, updating bookedDateRanges on getListingById", async () => {
    const targetListing = (await dbRepo.listListings())[0];
    const initialRangesCount = targetListing.bookedDateRanges.length;

    const booking: BookingRecord = {
      id: "bk-test-1",
      listingId: targetListing.id,
      userId: "user-student-1",
      guestName: "Sara Al Mansoori",
      guestEmail: "Sara@University.ae",
      guestPhone: "+971501234567",
      checkIn: "2027-03-01",
      checkOut: "2027-03-10",
      guests: 1,
      cheques: 4,
      totalDueAed: 7200,
      status: "inquiry_hold",
      createdAt: new Date().toISOString(),
    };

    const created = await dbRepo.createBooking(booking);
    expect(created.guestEmail).toBe("sara@university.ae");

    const listAfterCreate = await dbRepo.listBookings({
      userId: "user-student-1",
    });
    expect(listAfterCreate).toHaveLength(1);
    expect(listAfterCreate[0].id).toBe("bk-test-1");

    const listingWhileActive = await dbRepo.getListingById(targetListing.id);
    expect(listingWhileActive?.bookedDateRanges).toHaveLength(
      initialRangesCount + 1
    );
    expect(listingWhileActive?.bookedDateRanges).toContainEqual({
      start: "2027-03-01",
      end: "2027-03-10",
    });

    const cancelled = await dbRepo.cancelBooking("bk-test-1", "user-student-1");
    expect(cancelled?.status).toBe("cancelled");

    const listingAfterCancel = await dbRepo.getListingById(targetListing.id);
    expect(listingAfterCancel?.bookedDateRanges).toHaveLength(
      initialRangesCount
    );
  });

  it("creates user, session, and persists user state", async () => {
    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 86_400_000).toISOString();

    const user = await dbRepo.createUser({
      id: "usr-1",
      email: "TestStudent@UOWD.ac.ae",
      name: "Omar Tariq",
      passwordHash: "scrypt:salt:hash",
      role: "student",
      isVerifiedStudent: true,
      createdAt: nowIso,
    });

    expect(user.email).toBe("teststudent@uowd.ac.ae");

    const byEmail = await dbRepo.getUserByEmail("teststudent@uowd.ac.ae");
    expect(byEmail?.passwordHash).toBe("scrypt:salt:hash");

    const byId = await dbRepo.getUserById("usr-1");
    expect(byId?.name).toBe("Omar Tariq");

    await dbRepo.createSession({
      id: "sess-1",
      userId: "usr-1",
      tokenHash: "sha256-token-1",
      expiresAt: expiresIso,
      createdAt: nowIso,
    });

    const sessionUser = await dbRepo.getUserBySessionTokenHash("sha256-token-1");
    expect(sessionUser?.id).toBe("usr-1");

    const initialState = await dbRepo.getUserState("usr-1");
    expect(initialState.savedListingIds).toEqual([]);
    expect(initialState.lifestyleProfile).toBeNull();

    const lifestyleProfile: UserLifestyleProfile = {
      name: "Omar Tariq",
      sleepSchedule: "Balanced",
      cleanliness: 4,
      noiseLevel: "Quiet",
      smoking: false,
      petsOk: false,
      budgetMaxAed: 3500,
      preferredArea: "JLT",
      interests: ["Tech", "Running"],
    };

    await dbRepo.upsertUserState("usr-1", {
      savedListingIds: ["dubai-jlt-cluster-d-studio"],
      savedDealIds: ["deal-1"],
      lifestyleProfile,
    });

    const updatedState = await dbRepo.getUserState("usr-1");
    expect(updatedState.savedListingIds).toEqual(["dubai-jlt-cluster-d-studio"]);
    expect(updatedState.savedDealIds).toEqual(["deal-1"]);
    expect(updatedState.lifestyleProfile?.preferredArea).toBe("JLT");

    await dbRepo.deleteSessionByTokenHash("sha256-token-1");
    const afterLogout = await dbRepo.getUserBySessionTokenHash("sha256-token-1");
    expect(afterLogout).toBeNull();
  });

  it("persists chat threads, messages, reactions, delta sync, and read receipts", async () => {
    const newThread: ChatThread = {
      id: "group-dubai-jlt",
      kind: "group",
      participantId: "group-dubai-jlt",
      participantName: "JLT Fall 2026 Housemates",
      participantSubtitle: "3 members · JLT",
      avatarInitials: "JL",
      avatarTone: "#0F5C5C",
      activeNow: true,
      lastActiveText: "Active now",
      unreadCount: 2,
    };

    await dbRepo.upsertChatThread(newThread);

    const beforeMessageIso = new Date(Date.now() - 1000).toISOString();
    const message: ChatMessage = {
      id: "msg-test-1",
      threadId: "group-dubai-jlt",
      senderId: "rm-layla",
      senderName: "Layla",
      body: "Touring Cluster D at 5pm!",
      createdAt: new Date().toISOString(),
      reactions: {},
      status: "delivered",
    };

    await dbRepo.appendChatMessage(message);
    await dbRepo.updateChatMessageReactions("group-dubai-jlt", "msg-test-1", {
      "🔥": ["me"],
    });

    const delta = await dbRepo.getChatMessagesSince(beforeMessageIso);
    const persisted = delta.messages.find((m) => m.id === "msg-test-1");
    expect(persisted).toBeDefined();
    expect(persisted?.reactions).toEqual({ "🔥": ["me"] });

    await dbRepo.markChatThreadRead("group-dubai-jlt", "me");
    const snapshot = await dbRepo.getChatSnapshot();
    const updatedThread = snapshot.threads.find(
      (t) => t.id === "group-dubai-jlt"
    );
    const updatedMsg = snapshot.messages.find((m) => m.id === "msg-test-1");
    expect(updatedThread?.unreadCount).toBe(0);
    expect(updatedMsg?.status).toBe("seen");
  });
});
