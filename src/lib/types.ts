export type Emirate = "Dubai" | "Abu Dhabi" | "Sharjah";

export type HousingType = "Studio" | "Private Room" | "Shared Room" | "1BR Apartment";

export type ChequePlan = 1 | 4 | 12;

export type TransitLine = "Red" | "Green" | "Tram" | "Bus";

export interface Listing {
  id: string;
  title: string;
  emirate: Emirate;
  neighborhood: string;
  addressSummary: string;
  coordinates: { x: number; y: number };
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
  emirate?: Emirate | "All";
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
  preferredEmirate: Emirate;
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

export interface ChatThread {
  id: string;
  kind: "roommate" | "landlord";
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
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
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
  emirate: Emirate;
  durationMinutes: number;
  nolFareAed: number;
  studentFareAed: number;
  frequencyMinutes: number;
  steps: {
    mode: "Walk" | "Metro Red" | "Metro Green" | "Dubai Tram" | "Bus";
    label: string;
    minutes: number;
  }[];
}

export interface FoodSpot {
  id: string;
  name: string;
  area: string;
  emirate: Emirate;
  cuisine: string;
  avgMealAed: number;
  studentCombo: string;
  tags: string[];
  hours: string;
}

export interface DiscountStore {
  id: string;
  brand: string;
  category: "Groceries" | "Laundry" | "Fitness" | "Cafes" | "Pharmacy";
  area: string;
  emirate: Emirate;
  discountLabel: string;
  promoCode: string;
  eligibility: string;
}
