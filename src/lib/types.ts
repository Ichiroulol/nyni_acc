export type DubaiArea = string;

export const DUBAI_AREAS = [
  "JLT",
  "Dubai Marina",
  "Barsha Heights",
  "Business Bay",
  "DIFC",
  "Dubai Academic City",
  "Knowledge Park",
  "Al Nahda 1",
  "Discovery Gardens",
  "Dubai Silicon Oasis",
] as const;

export type HousingType = "Studio" | "Private Room" | "Shared Room" | "1BR Apartment";

export type ChequePlan = 1 | 4 | 12;

export type TransitLine = "Red" | "Green" | "Tram" | "Bus";

export interface Listing {
  id: string;
  title: string;
  area: DubaiArea;
  neighborhood: string;
  addressSummary: string;
  coordinates: { x: number; y: number; lat: number; lng: number };
  housingType: HousingType;
  monthlyRentAed: number;
  maxGuests: number;
  bookedDateRanges: { start: string; end: string }[];
  costs: {
    dewaAed: number;
    chillerAed: number;
    wifiAed: number;
    billsIncluded: boolean;
    chillerFree: boolean;
    depositAed: number;
    agencyFeePercent: number;
    ejariFeeAed: number;
  };
  conditions: {
    minStayMonths: number;
    noticePeriodDays: number;
    acceptedCheques: ChequePlan[];
    furnished: boolean;
    genderPolicy: "Any" | "Female Only" | "Male Only";
    guestsAllowed: string;
    curfew: string;
    parkingIncluded: boolean;
  };
  verified: {
    status: true;
    inspectedAt: string;
    inspectorName: string;
    hasVideoTour: boolean;
    zeroHiddenFees: boolean;
  };
  media: {
    photos: string[];
    videoChapters: { title: string; timestamp: string; summary: string }[];
  };
  transit: {
    nearestStation: string;
    line: TransitLine;
    walkMinutes: number;
    hubCommutes: { hub: string; minutes: number; mode: string }[];
  };
  highlights: string[];
  availableFrom: string;
  landlord: {
    threadId: string;
    name: string;
    role: string;
    avatarInitials: string;
  };
}

export interface ListingFilters {
  query?: string;
  area?: DubaiArea | "All";
  housingType?: HousingType | "All";
  maxMonthlyAed?: number;
  billsIncludedOnly?: boolean;
  nearMetroOnly?: boolean;
  videoTourOnly?: boolean;
  genderPolicy?: "All" | "Any" | "Female Only" | "Male Only";
  sortBy?: "recommended" | "price-asc" | "price-desc" | "walk-asc";
}

export interface UserLifestyleProfile {
  name: string;
  sleepSchedule: "Early Bird" | "Balanced" | "Night Owl";
  cleanliness: 1 | 2 | 3 | 4 | 5;
  noiseLevel: "Quiet" | "Moderate" | "Social";
  smoking: boolean;
  petsOk: boolean;
  budgetMaxAed: number;
  preferredArea: DubaiArea;
  interests: string[];
}

export interface RoommateProfile extends UserLifestyleProfile {
  id: string;
  threadId: string;
  age: number;
  role: string;
  institutionOrCompany: string;
  neighborhood: string;
  bio: string;
  moveInWindow: string;
  verifiedStudentOrPro: boolean;
  avatarInitials: string;
  avatarTone: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "student" | "host";
  isVerifiedStudent: boolean;
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  listingId: string;
  userId?: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  cheques: ChequePlan;
  totalDueAed: number;
  status: "payment_failed" | "inquiry_hold" | "cancelled";
  createdAt: string;
}

export interface ChatMember {
  id: string;
  name: string;
  avatarInitials: string;
  avatarTone: string;
}

export interface ChatThread {
  id: string;
  kind: "roommate" | "landlord" | "group";
  participantId: string;
  participantName: string;
  participantSubtitle: string;
  avatarInitials: string;
  avatarTone: string;
  activeNow: boolean;
  lastActiveText: string;
  unreadCount: number;
  listingId?: string;
  roommateId?: string;
  members?: ChatMember[];
  isPermanent?: boolean;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName?: string;
  senderTone?: string;
  body: string;
  createdAt: string;
  replyToId?: string;
  sharedListingId?: string;
  reactions: Record<string, string[]>;
  status: "sent" | "delivered" | "seen";
}

export type ChatRealtimeEvent =
  | { type: "message"; threadId: string; message: ChatMessage }
  | { type: "reaction"; threadId: string; messageId: string; reactions: Record<string, string[]> }
  | { type: "typing"; threadId: string; userId: string; isTyping: boolean }
  | { type: "read"; threadId: string; readerId: string };

export interface TransitRoute {
  id: string;
  fromArea: string;
  toHub: string;
  area: DubaiArea;
  durationMinutes: number;
  nolFareAed: number;
  studentFareAed: number;
  frequencyMinutes: number;
  fromLat?: number;
  fromLng?: number;
  toLat?: number;
  toLng?: number;
  steps: {
    mode: "Walk" | "Metro Red" | "Metro Green" | "Dubai Tram" | "Bus";
    label: string;
    minutes: number;
  }[];
}

export interface FoodSpot {
  id: string;
  name: string;
  area: DubaiArea;
  cuisine: string;
  avgMealAed: number;
  studentCombo: string;
  tags: string[];
  hours: string;
  lat?: number;
  lng?: number;
}

export interface DiscountStore {
  id: string;
  brand: string;
  category: "Groceries" | "Laundry" | "Fitness" | "Cafes" | "Pharmacy";
  area: DubaiArea;
  discountLabel: string;
  promoCode: string;
  eligibility: string;
  lat?: number;
  lng?: number;
  branchLabel?: string;
}

export interface DubaiTransitStation {
  id: string;
  name: string;
  line: TransitLine;
  lat: number;
  lng: number;
  frequencyMinutes: number;
  nolZone: string;
}

export type NearbyPlaceCategory = "Groceries" | "Cafe & Food" | "Pharmacy" | "Services";

export interface DubaiNearbyPlace {
  id: string;
  name: string;
  category: NearbyPlaceCategory;
  area: DubaiArea;
  lat: number;
  lng: number;
  hours: string;
  note: string;
}
