export interface LibraryZone {
  id: string;
  name: string;
  building: string;
  floor: string;
  nearBlock: string;
  totalSeats: number;
  availableSeats: number;
  powerOutlets: "Every Seat" | "Most Seats" | "Limited";
  noiseLevel: "Pin-Drop" | "Low Hum" | "Collaborative";
  walkMinutes: number;
  amenities: string[];
  statusNote: string;
}

export interface CanteenStall {
  id: string;
  name: string;
  location: string;
  waitTimeMinutes: number;
  crowdLevel: "Low" | "Moderate" | "Busy";
  avgPrepMinutes: number;
  priceRange: string;
  popularItems: string[];
  dietTags: string[];
  isOpen: boolean;
}

export type NoteSubject =
  | "Data Structures"
  | "Discrete Math"
  | "Digital Systems"
  | "OOP";

export interface CampusNote {
  id: string;
  title: string;
  subject: NoteSubject;
  semester: string;
  author: string;
  providerRole?: "Student" | "Faculty";
  providerEmail?: string;
  providerResponseTime?: string;
  createdAt: string;
  upvotes: number;
  examImportance: string;
  tldrSummary: string[];
  content: string;
  previewImage: string;
  images?: string[];
  isPaid: boolean;
  priceINR: number;
  isUserAdded?: boolean;
}

export const CONTACT_PROVIDER_QUICK_CHIPS: string[] = [
  "Hi! Can you share the full PDF of these notes?",
  "Need a quick explanation on the diagram in these notes.",
  "Are you on campus right now to discuss this topic?",
];

export type PeerCategory =
  | "Study Group"
  | "Hackathon Partner"
  | "Lost & Found"
  | "Carpool";

export interface PeerReply {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface PeerPost {
  id: string;
  author: string;
  yearBranch: string;
  avatarGradient: string;
  category: PeerCategory;
  title: string;
  message: string;
  tags: string[];
  createdAt: string;
  likes: number;
  replies: PeerReply[];
  isUserAdded?: boolean;
}

export interface RadarRecommendation {
  bestAction: string;
  recommendedSpot: string;
  estimatedTimeSaved: string;
  crowdLevel: string;
  proTip: string;
  fallbackUsed?: boolean;
}

export interface NoteSummaryResult {
  tldrSummary: string[];
  examImportance: string;
  suggestedPriceINR?: number;
  fallbackUsed?: boolean;
}

export interface PeerMatchItem {
  postId: string;
  author: string;
  title: string;
  category: string;
  reason: string;
  icebreaker: string;
}

export interface PeerMatchResult {
  polishedMessage: string;
  suggestedTags: string[];
  matches: PeerMatchItem[];
  fallbackUsed?: boolean;
}

export interface SkillProfile {
  id: string;
  name: string;
  college: string;
  yearBranch: string;
  avatarGradient: string;
  canTeach: string[];
  wantsToLearn: string[];
  bio: string;
  availability: string;
  rating: number;
  sessionsHosted: number;
}

export interface SkillSwapRecommendation {
  profileId: string;
  name: string;
  matchScore: number;
  mutualSwapSummary: string;
  suggestedSessionPlan: string;
}

export interface SkillSwapMatchResult {
  matches: SkillSwapRecommendation[];
  studyTip: string;
  fallbackUsed?: boolean;
}

export type EventCategory =
  | "Hackathon"
  | "Technical"
  | "Workshop"
  | "Cultural"
  | "Sports";

export interface CampusEvent {
  id: string;
  title: string;
  category: EventCategory;
  organizer: string;
  college: string;
  dateLabel: string;
  venue: string;
  spotsLeft: number;
  xpReward: number;
  gradient: string;
  description: string;
  teamAllowed: boolean;
}

export interface CampusClub {
  id: string;
  name: string;
  tagline: string;
  members: number;
  category: string;
  accentGradient: string;
  nextMeetup: string;
}

export interface AchievementBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  xpThreshold: number;
  gradient: string;
}

export interface CampusMapPin {
  id: string;
  name: string;
  type: "library" | "canteen" | "kiosk" | "academic";
  coords: [number, number];
  walkMinutesFromCse: number;
  badgeColor: string;
  emoji: string;
  description: string;
  linkedZoneId?: string;
  linkedStallId?: string;
}

export type MarketCategory =
  | "Electronics"
  | "Lab Gear"
  | "Books"
  | "Accessories";

export interface MarketplaceItem {
  id: string;
  title: string;
  category: MarketCategory;
  priceINR: number;
  originalPriceINR: number;
  condition: "Like New" | "Good" | "Gently Used";
  seller: string;
  sellerBranch: string;
  description: string;
  meetupSpot: string;
  emoji: string;
  accentBg: string;
  postedAt: string;
  isUserAdded?: boolean;
}

export interface MarketPriceSuggestion {
  fairPriceINR: number;
  suggestedDescription: string;
  quickTip: string;
  fallbackUsed?: boolean;
}

export type RequestDirection = "incoming" | "sent";
export type RequestStatus = "Pending" | "Accepted" | "Declined";

export interface CampusRequest {
  id: string;
  direction: RequestDirection;
  kind: "Market" | "Notes" | "Skill Swap" | "Peer";
  personName: string;
  personInitials: string;
  summary: string;
  detail: string;
  itemId?: string;
  amountLabel?: string;
  status: RequestStatus;
  unread: boolean;
  createdAt: string;
  replyNote?: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  college: string;
  xp: number;
  level: number;
  topBadge: string;
  isCurrentUser?: boolean;
}

export interface EmptyRoom {
  id: string;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  freeWindow: string;
  isFreeNow: boolean;
  amenities: string[];
  nextClassAt: string;
}

export interface RoomMatchResult {
  matchedRoomId: string;
  roomName: string;
  floor: string;
  availableWindow: string;
  amenities: string[];
  reason: string;
  fallbackUsed?: boolean;
}

export type TicketCategory = "IT" | "Electrical" | "Maintenance";
export type TicketPriority = "Urgent" | "High" | "Medium" | "Low";

export interface CampusTicket {
  ticketId: string;
  category: TicketCategory;
  priority: TicketPriority;
  location: string;
  actionSummary: string;
  description: string;
  hasPhoto?: boolean;
  createdAt: string;
  fallbackUsed?: boolean;
}

export const ORBI_PROMPT_CHIPS: string[] = [
  "2 baje projector wala khali room kahan milega?",
  "Fastest snack under 5 mins right now?",
  "Quiet library seat with a charging point?",
];

export const RADAR_PROMPT_CHIPS: string[] = [
  "Quiet seat with charger near CS block",
  "Fastest snack under 10 mins",
  "Group study spot with whiteboard & AC",
];

export const NOTE_SUBJECTS: NoteSubject[] = [
  "Data Structures",
  "Discrete Math",
  "Digital Systems",
  "OOP",
];

export const PEER_CATEGORIES: PeerCategory[] = [
  "Study Group",
  "Hackathon Partner",
  "Lost & Found",
  "Carpool",
];

export const LIBRARY_ZONES: LibraryZone[] = [
  {
    id: "lib-cs-pod",
    name: "CS Block Quiet Reading Pod",
    building: "Turing CS Block",
    floor: "2nd Floor East",
    nearBlock: "CS Block",
    totalSeats: 48,
    availableSeats: 19,
    powerOutlets: "Every Seat",
    noiseLevel: "Pin-Drop",
    walkMinutes: 1,
    amenities: ["AC", "USB-C + AC Plugs", "1Gbps Wi-Fi", "Ergonomic Desks"],
    statusNote: "Freshly vacated after morning Algorithms lab",
  },
  {
    id: "lib-central-3",
    name: "Central Library — Quiet Wing",
    building: "Central Knowledge Center",
    floor: "3rd Floor",
    nearBlock: "Admin & CS",
    totalSeats: 120,
    availableSeats: 42,
    powerOutlets: "Most Seats",
    noiseLevel: "Pin-Drop",
    walkMinutes: 4,
    amenities: ["AC", "Silent Booths", "Reference Textbooks", "Reading Lamps"],
    statusNote: "Window row has open sockets along pillars",
  },
  {
    id: "lib-central-1",
    name: "Central Library — Collab Hub",
    building: "Central Knowledge Center",
    floor: "1st Floor",
    nearBlock: "Main Quad",
    totalSeats: 80,
    availableSeats: 24,
    powerOutlets: "Every Seat",
    noiseLevel: "Collaborative",
    walkMinutes: 4,
    amenities: ["AC", "4 Whiteboards", "Projector Tables", "Power Strips"],
    statusNote: "2 whiteboard tables open near north glass wall",
  },
  {
    id: "lib-makerspace",
    name: "ECE/CSE Innovation Makerspace",
    building: "Engineering Annex",
    floor: "Ground Floor",
    nearBlock: "CS Block",
    totalSeats: 36,
    availableSeats: 11,
    powerOutlets: "Every Seat",
    noiseLevel: "Low Hum",
    walkMinutes: 2,
    amenities: ["AC", "Dual Monitors", "Soldering Bench", "Whiteboard"],
    statusNote: "Ideal for coding sprints and hardware debugging",
  },
  {
    id: "lib-central-4",
    name: "Central Library — Research Carrels",
    building: "Central Knowledge Center",
    floor: "4th Floor",
    nearBlock: "Library Tower",
    totalSeats: 50,
    availableSeats: 7,
    powerOutlets: "Limited",
    noiseLevel: "Pin-Drop",
    walkMinutes: 5,
    amenities: ["AC", "Solo Partitions", "Quiet Zone"],
    statusNote: "Almost full; bring a charged laptop",
  },
];

export const CANTEEN_STALLS: CanteenStall[] = [
  {
    id: "stall-nescafe",
    name: "Nescafe Express Kiosk",
    location: "Outside CS Block Courtyard",
    waitTimeMinutes: 3,
    crowdLevel: "Low",
    avgPrepMinutes: 3,
    priceRange: "₹35 – ₹110",
    popularItems: ["Iced Mocha", "Peri-Peri Maggi", "Grilled Cheese Toast"],
    dietTags: ["Quick Bite", "Caffeine", "Veg"],
    isOpen: true,
  },
  {
    id: "stall-bowl",
    name: "Fresh Bowl & Wrap Bar",
    location: "Student Activity Center",
    waitTimeMinutes: 4,
    crowdLevel: "Low",
    avgPrepMinutes: 5,
    priceRange: "₹80 – ₹160",
    popularItems: ["Paneer Tikka Wrap", "Protein Rice Bowl", "Cold Brew"],
    dietTags: ["High-Protein", "Quick Bite", "Fresh"],
    isOpen: true,
  },
  {
    id: "stall-dosa",
    name: "South Indian Dosa Corner",
    location: "Main Food Court — Bay 2",
    waitTimeMinutes: 7,
    crowdLevel: "Moderate",
    avgPrepMinutes: 6,
    priceRange: "₹50 – ₹120",
    popularItems: ["Masala Dosa", "Idli Vada Combo", "Filter Coffee"],
    dietTags: ["Hot Meal", "Budget", "Veg"],
    isOpen: true,
  },
  {
    id: "stall-chai",
    name: "Chai & Bun Maska Adda",
    location: "Hostel Link Road",
    waitTimeMinutes: 5,
    crowdLevel: "Moderate",
    avgPrepMinutes: 4,
    priceRange: "₹20 – ₹75",
    popularItems: ["Ginger Chai", "Bun Maska", "Samosa Chaat"],
    dietTags: ["Ultra Budget", "Evening Snack", "Veg"],
    isOpen: true,
  },
  {
    id: "stall-mess",
    name: "Main Mess Express Thali",
    location: "Central Dining Hall",
    waitTimeMinutes: 16,
    crowdLevel: "Busy",
    avgPrepMinutes: 8,
    priceRange: "₹70 – ₹140",
    popularItems: ["Mini North Thali", "Rajma Chawal", "Curd Rice"],
    dietTags: ["Full Meal", "Heavy Lunch"],
    isOpen: true,
  },
];

export const INITIAL_NOTES: CampusNote[] = [
  {
    id: "note-dsa-trees",
    title: "AVL Trees, Rotations & Red-Black Invariants",
    subject: "Data Structures",
    semester: "Sem 3 • B.Tech CSE",
    author: "Aarav Sharma",
    providerRole: "Student",
    providerEmail: "aarav.sharma.cse@jnct.edu.in",
    providerResponseTime: "~10m reply",
    createdAt: "2h ago",
    upvotes: 48,
    examImportance: "Must-Know Exam Topic",
    previewImage: "/notes/avl-trees.svg",
    images: ["/notes/avl-trees.svg", "/notes/dp-matrix.svg"],
    isPaid: false,
    priceINR: 0,
    tldrSummary: [
      "Balance factor must stay in {-1, 0, +1}; LL/RR need 1 rotation while LR/RL need 2.",
      "Red-Black trees relax height to 2*log2(n+1) for faster inserts & deletes than AVL.",
      "Memorize the 4 rotation pointer swaps—guaranteed 10-mark trace question in mid-sems.",
    ],
    content:
      "AVL Tree guarantees O(log n) worst-case lookup by keeping height balanced. Whenever |height(left) - height(right)| > 1 after insertion or deletion, identify the imbalance pattern from the grandchild path: LL (right rotate), RR (left rotate), LR (left rotate child then right rotate node), RL (right rotate child then left rotate node). For Red-Black trees: root is always black, no two consecutive red nodes, and every root-to-NIL path has equal black-height. In practice, C++ std::map and Java TreeMap prefer Red-Black trees because recoloring takes O(1) amortized rotations.",
  },
  {
    id: "note-dm-graphs",
    title: "Pigeonhole Principle, Graph Coloring & Euler Paths",
    subject: "Discrete Math",
    semester: "Sem 3 • B.Tech CSE",
    author: "Diya Nair",
    providerRole: "Student",
    providerEmail: "diya.nair.cse@jnct.edu.in",
    providerResponseTime: "~15m reply",
    createdAt: "5h ago",
    upvotes: 36,
    examImportance: "High-Yield Concept",
    previewImage: "/notes/discrete-graphs.svg",
    images: ["/notes/discrete-graphs.svg", "/notes/master-theorem.svg"],
    isPaid: true,
    priceINR: 49,
    tldrSummary: [
      "Connected graph has an Euler circuit iff every vertex has an even degree.",
      "Euler trail exists iff exactly 0 or 2 vertices have odd degree (start/end at odd ones).",
      "Planar graph chromatic number is at most 4; bipartite iff no odd-length cycle exists.",
    ],
    content:
      "Key discrete structures theorems for quizzes: (1) Handshaking Lemma: sum of degrees = 2|E|, so number of odd-degree vertices is always even. (2) Eulerian Circuit: visit every edge once and return to start iff connected + all degrees even. (3) Planar graphs satisfy Euler formula V - E + F = 2 and E <= 3V - 6 (for V >= 3). (4) Bipartite testing uses 2-coloring via BFS; any odd cycle immediately rules out bipartiteness. (5) Generalized Pigeonhole: placing N objects into K boxes guarantees at least ceil(N/K) objects in one box.",
  },
  {
    id: "note-ds-kmap",
    title: "K-Map Minimization, Don't-Care Terms & FSM Design",
    subject: "Digital Systems",
    semester: "Sem 3 • B.Tech CSE",
    author: "Prof. Vikram Joshi",
    providerRole: "Faculty",
    providerEmail: "v.joshi.ece@jnct.edu.in",
    providerResponseTime: "~30m reply",
    createdAt: "Yesterday",
    upvotes: 41,
    examImportance: "Must-Know Exam Topic",
    previewImage: "/notes/kmap-fsm.svg",
    images: ["/notes/kmap-fsm.svg"],
    isPaid: false,
    priceINR: 0,
    tldrSummary: [
      "Group 1s in powers of 2 (8, 4, 2, 1) wrapping around edges to drop maximum literals.",
      "Include 'X' don't-care cells ONLY when they enlarge a group; never form a group of pure Xs.",
      "Mealy outputs depend on state + input (faster, 1 fewer state); Moore depends only on state.",
    ],
    content:
      "Karnaugh Maps simplify SOP and POS boolean expressions visually using Gray code adjacency (00, 01, 11, 10). Always identify Essential Prime Implicants first—groups that cover at least one minterm no other prime implicant covers. For synchronous Sequential Circuits: Mealy machines react within the same clock cycle as input changes (risk of glitches), while Moore machines synchronize outputs strictly to state flip-flops. To convert D-flip-flop excitation tables, remember Q(next) = D directly.",
  },
  {
    id: "note-oop-solid",
    title: "Polymorphism, Virtual Tables & SOLID Principles in Java/C++",
    subject: "OOP",
    semester: "Sem 4 • B.Tech CSE",
    author: "Meera Krishnan",
    providerRole: "Student",
    providerEmail: "meera.k.cse@jnct.edu.in",
    providerResponseTime: "~12m reply",
    createdAt: "1d ago",
    upvotes: 54,
    examImportance: "Core Foundation",
    previewImage: "/notes/oop-solid.svg",
    images: ["/notes/oop-solid.svg"],
    isPaid: true,
    priceINR: 79,
    tldrSummary: [
      "Compile-time polymorphism uses overloading; runtime polymorphism uses virtual dispatch (vtable).",
      "Mark base destructors virtual in C++ to prevent memory leaks when deleting via base pointer.",
      "Prefer composition over inheritance and program to interfaces (Dependency Inversion).",
    ],
    content:
      "Object-Oriented Design pillars and interview/exam favorites: Encapsulation hides invariants behind controlled methods; Inheritance models strict 'is-a' relationships satisfying Liskov Substitution (subclasses must not weaken preconditions or strengthen postconditions). In C++, declaring a method `virtual` creates a vptr per object pointing to a class vtable resolved at runtime. In Java, all non-static, non-final, non-private methods are virtual by default. SOLID quick check: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion.",
  },
  {
    id: "note-dsa-dp",
    title: "Dynamic Programming Patterns: Knapsack, LIS & Bitmasking",
    subject: "Data Structures",
    semester: "Sem 4 • B.Tech CSE",
    author: "Kabir Malhotra",
    providerRole: "Student",
    providerEmail: "kabir.m.cse@jnct.edu.in",
    providerResponseTime: "~20m reply",
    createdAt: "2d ago",
    upvotes: 63,
    examImportance: "Must-Know Exam Topic",
    previewImage: "/notes/dp-matrix.svg",
    images: ["/notes/dp-matrix.svg", "/notes/avl-trees.svg"],
    isPaid: true,
    priceINR: 99,
    tldrSummary: [
      "Identify state, transition, and base case first; optimize 2D 0/1 Knapsack to 1D iterating backwards.",
      "Unbounded Knapsack iterates capacity forwards so items can be reused multiple times.",
      "LIS runs in O(n log n) using patience sorting + binary search on tails array.",
    ],
    content:
      "DP problem checklist: (1) Can the problem be broken into overlapping subproblems with optimal substructure? (2) Write top-down memoization first to verify correctness, then convert to bottom-up tabulation if stack depth is high. (3) In 0/1 Knapsack, updating `dp[w] = max(dp[w], val + dp[w - wt])` from W down to wt avoids overwriting values needed in the same row. (4) For Bitmask DP on small N <= 20 (like TSP), use an integer mask of visited nodes and transition over unset bits.",
  },
  {
    id: "note-dm-recurrence",
    title: "Master Theorem, Generating Functions & Modular Arithmetic",
    subject: "Discrete Math",
    semester: "Sem 3 • B.Tech CSE",
    author: "Dr. Ananya Iyer",
    providerRole: "Faculty",
    providerEmail: "ananya.iyer.math@jnct.edu.in",
    providerResponseTime: "~45m reply",
    createdAt: "3d ago",
    upvotes: 29,
    examImportance: "Quick Revision",
    previewImage: "/notes/master-theorem.svg",
    images: ["/notes/master-theorem.svg"],
    isPaid: false,
    priceINR: 0,
    tldrSummary: [
      "Compare f(n) against n^(log_b a): smaller gives Theta(n^log_b a), equal adds a log n factor.",
      "Fermat's Little Theorem: a^(p-1) ≡ 1 (mod p) when p is prime and gcd(a,p)=1.",
      "Use Extended Euclidean Algorithm to find modular inverse a^(-1) mod m when m isn't prime.",
    ],
    content:
      "Master Theorem solves T(n) = aT(n/b) + f(n) with a >= 1, b > 1. Compute critical exponent c = log_b(a). Case 1: f(n) = O(n^(c - eps)) => T(n) = Theta(n^c). Case 2: f(n) = Theta(n^c * log^k n) => T(n) = Theta(n^c * log^(k+1) n). Case 3: f(n) = Omega(n^(c + eps)) with regularity condition => T(n) = Theta(f(n)). For RSA & modular math, Euler's Totient phi(n) generalizes Fermat's theorem: a^phi(n) ≡ 1 (mod n) for coprime a, n.",
  },
];

export const INITIAL_PEER_POSTS: PeerPost[] = [
  {
    id: "peer-hack-1",
    author: "Siddharth Rao",
    yearBranch: "3rd Yr • CSE",
    avatarGradient: "from-pink-500 to-orange-500",
    category: "Hackathon Partner",
    title: "Need 1 Frontend + Pitch Wizard for Smart Campus Hackathon!",
    message:
      "Building a real-time campus utility web app with Next.js and Gemini APIs. I've got backend/APIs covered—looking for someone who loves crisp Tailwind UI and storytelling. Coffee on me at Nescafe!",
    tags: ["Next.js", "Tailwind", "Gemini", "UI/UX"],
    createdAt: "12m ago",
    likes: 14,
    replies: [
      {
        id: "rep-1",
        author: "Tanya Gupta",
        message: "Hey! I'm free right now near CS Block Pod and love Tailwind animations. Still looking?",
        createdAt: "6m ago",
      },
    ],
  },
  {
    id: "peer-study-1",
    author: "Priya Menon",
    yearBranch: "2nd Yr • CSE",
    avatarGradient: "from-indigo-500 to-purple-500",
    category: "Study Group",
    title: "DSA Trees & Graphs Mock Drill @ Central Library Hub",
    message:
      "3 of us booked a whiteboard table on 1st floor Central Library for 5:00 PM today. Solving Striver + previous year AVL/Dijkstra problems. Drop by if you want company!",
    tags: ["DSA", "Trees", "Mid-Sem", "Whiteboard"],
    createdAt: "28m ago",
    likes: 19,
    replies: [
      {
        id: "rep-2",
        author: "Devansh Kulkarni",
        message: "Count me in! Bringing printed PYQs from 2024 & 2025.",
        createdAt: "15m ago",
      },
    ],
  },
  {
    id: "peer-lost-1",
    author: "Ishaan Patel",
    yearBranch: "1st Yr • ECE",
    avatarGradient: "from-amber-500 to-rose-500",
    category: "Lost & Found",
    title: "Found silver Logitech wireless mouse near CS Pod Desk 14",
    message:
      "Someone left a silver Logitech MX Anywhere mouse plugged in by the USB dongle on 2nd Floor Turing Block. Handed it to the floor desk attendant, or ping me here to claim!",
    tags: ["CS Block", "Logitech Mouse", "Found"],
    createdAt: "45m ago",
    likes: 27,
    replies: [],
  },
  {
    id: "peer-carpool-1",
    author: "Neha Choudhary",
    yearBranch: "4th Yr • CSE",
    avatarGradient: "from-emerald-500 to-teal-500",
    category: "Carpool",
    title: "Evening Cab Share: Main Gate -> Indiranagar / Metro @ 6:30 PM",
    message:
      "Leaving right after final lab at 6:30 PM. Have 2 seats available in Uber Premier splitting fare evenly (around ₹85 each). Drop a reply to lock a seat.",
    tags: ["6:30 PM", "Main Gate", "Metro", "2 Seats"],
    createdAt: "1h ago",
    likes: 9,
    replies: [
      {
        id: "rep-3",
        author: "Arjun Nair",
        message: "I'm heading to the metro station at 6:30! Grabbing 1 seat please.",
        createdAt: "38m ago",
      },
    ],
  },
  {
    id: "peer-study-2",
    author: "Vikramaditya Sen",
    yearBranch: "2nd Yr • CSE",
    avatarGradient: "from-violet-500 to-fuchsia-500",
    category: "Study Group",
    title: "Digital Systems K-Map & FSM Speedrun Tonight 8 PM",
    message:
      "Doing a 90-minute crash review of Mealy vs Moore state tables and 5-variable K-maps before tomorrow's quiz. Anyone from Section B want to join Makerspace?",
    tags: ["Digital Systems", "K-Map", "FSM", "Quiz Prep"],
    createdAt: "2h ago",
    likes: 11,
    replies: [],
  },
  {
    id: "peer-hack-2",
    author: "Riya Deshmukh",
    yearBranch: "3rd Yr • AI & DS",
    avatarGradient: "from-rose-500 to-amber-500",
    category: "Hackathon Partner",
    title: "Looking for ML/Python teammate for weekend FinTech Sprint",
    message:
      "We are 2 full-stack devs needing 1 person comfortable with embeddings, prompt engineering, or FastAPI microservices for Saturday's 24-hour sprint.",
    tags: ["Python", "AI", "FastAPI", "FinTech"],
    createdAt: "3h ago",
    likes: 16,
    replies: [],
  },
];

export const AVAILABLE_SKILLS: string[] = [
  "C++ & DSA",
  "UI/UX & Figma",
  "Next.js / React",
  "Python & ML",
  "Kotlin & Compose",
  "DBMS & SQL",
  "Embedded IoT",
  "Public Speaking",
];

export const SKILL_PROFILES: SkillProfile[] = [
  {
    id: "skill-1",
    name: "Ananya Verma",
    college: "Turing Institute of Tech",
    yearBranch: "3rd Yr • CSE",
    avatarGradient: "from-violet-500 to-fuchsia-500",
    canTeach: ["UI/UX & Figma", "Public Speaking", "Next.js / React"],
    wantsToLearn: ["C++ & DSA", "DBMS & SQL"],
    bio: "Product design lead for HackCampus. Happy to review Figma prototypes in exchange for DP & graph mock interviews!",
    availability: "Today 5:30 PM • Collab Hub",
    rating: 4.9,
    sessionsHosted: 14,
  },
  {
    id: "skill-2",
    name: "Raghavendra Rao",
    college: "Turing Institute of Tech",
    yearBranch: "2nd Yr • CSE",
    avatarGradient: "from-emerald-500 to-teal-500",
    canTeach: ["C++ & DSA", "DBMS & SQL", "Python & ML"],
    wantsToLearn: ["UI/UX & Figma", "Kotlin & Compose"],
    bio: "ICPC regionalist & SQL optimizer. Looking to trade competitive programming drills for clean mobile/UI design tips.",
    availability: "Weekdays 6:00 PM • CS Pod",
    rating: 4.8,
    sessionsHosted: 19,
  },
  {
    id: "skill-3",
    name: "Zoya Khan",
    college: "Metro Engineering College",
    yearBranch: "3rd Yr • AI & DS",
    avatarGradient: "from-pink-500 to-orange-500",
    canTeach: ["Python & ML", "Next.js / React"],
    wantsToLearn: ["Embedded IoT", "Public Speaking"],
    bio: "Built 3 Gemini & RAG hackathon apps. Can help debug Python pipelines or React state if you help me polish demo pitches!",
    availability: "Thu 4:00 PM • Virtual / Makerspace",
    rating: 4.9,
    sessionsHosted: 11,
  },
  {
    id: "skill-4",
    name: "Karthik Subramanian",
    college: "Turing Institute of Tech",
    yearBranch: "4th Yr • ECE",
    avatarGradient: "from-amber-500 to-rose-500",
    canTeach: ["Embedded IoT", "Kotlin & Compose"],
    wantsToLearn: ["Next.js / React", "Python & ML"],
    bio: "Android Jetpack Compose & ESP32 builder. Let's swap a 45-min Kotlin/hardware session for Next.js App Router tips!",
    availability: "Tomorrow 3:00 PM • Makerspace",
    rating: 4.7,
    sessionsHosted: 9,
  },
];

export const CAMPUS_EVENTS: CampusEvent[] = [
  {
    id: "evt-hackverse",
    title: "CampusVerse AI Sprint (3-Hr Hackathon)",
    category: "Hackathon",
    organizer: "GDG & Turing Dev Guild",
    college: "Cross-College Open",
    dateLabel: "Today • 6:00 PM",
    venue: "Innovation Auditorium",
    spotsLeft: 18,
    xpReward: 100,
    gradient: "from-violet-600 via-fuchsia-500 to-pink-500",
    description:
      "Build an AI-powered campus utility in 180 minutes with Gemini APIs. Solo or teams up to 3.",
    teamAllowed: true,
  },
  {
    id: "evt-algo",
    title: "CodeRush: Trees, Graphs & DP Showdown",
    category: "Technical",
    organizer: "Competitive Coding Society",
    college: "Turing Institute of Tech",
    dateLabel: "Tomorrow • 5:00 PM",
    venue: "CS Block Lab 302",
    spotsLeft: 27,
    xpReward: 75,
    gradient: "from-indigo-600 via-blue-500 to-cyan-500",
    description:
      "90-minute timed algorithmic contest tailored for Sem 3 & 4 mid-sem preparation.",
    teamAllowed: false,
  },
  {
    id: "evt-figma",
    title: "Gen-Z Aurora UI & Figma Prototyping Lab",
    category: "Workshop",
    organizer: "PixelCraft Design Club",
    college: "Cross-College Open",
    dateLabel: "Fri • 4:30 PM",
    venue: "Central Library Collab Hub",
    spotsLeft: 12,
    xpReward: 60,
    gradient: "from-emerald-500 via-teal-500 to-cyan-500",
    description:
      "Hands-on micro-interactions, glassmorphism cards, and rapid hackathon pitch deck design.",
    teamAllowed: false,
  },
  {
    id: "evt-aurora-night",
    title: "Neon Unplugged & Indie Jam Night",
    category: "Cultural",
    organizer: "Campus Cultural Council",
    college: "Turing Institute of Tech",
    dateLabel: "Sat • 7:30 PM",
    venue: "Open Air Amphitheatre",
    spotsLeft: 64,
    xpReward: 50,
    gradient: "from-pink-500 via-rose-500 to-orange-500",
    description:
      "Acoustic sets, student bands, chai stalls, and cross-college networking under the lights.",
    teamAllowed: true,
  },
];

export const CAMPUS_CLUBS: CampusClub[] = [
  {
    id: "club-ai",
    name: "Turing AI & Gemini Guild",
    tagline: "Weekly LLM build nights, paper jams & hackathon squads",
    members: 340,
    category: "Tech & AI",
    accentGradient: "from-indigo-500 to-purple-600",
    nextMeetup: "Wed 6 PM • CS Pod",
  },
  {
    id: "club-design",
    name: "PixelCraft Design Collective",
    tagline: "UI/UX teardowns, Figma sprints & portfolio reviews",
    members: 185,
    category: "Design",
    accentGradient: "from-pink-500 to-orange-500",
    nextMeetup: "Fri 4:30 PM • Collab Hub",
  },
  {
    id: "club-robotics",
    name: "RoboMakers Hardware Lab",
    tagline: "IoT, drones, soldering benches & embedded systems",
    members: 128,
    category: "Hardware",
    accentGradient: "from-emerald-500 to-teal-500",
    nextMeetup: "Sat 2 PM • Makerspace",
  },
];

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: "badge-explorer",
    name: "Campus Explorer",
    description: "Use Campus Radar AI or check into a study zone",
    icon: "⚡",
    xpThreshold: 120,
    gradient: "from-indigo-500 to-violet-500",
  },
  {
    id: "badge-notes",
    name: "Notes Master",
    description: "Share or study peer-reviewed CSE notes",
    icon: "📚",
    xpThreshold: 150,
    gradient: "from-emerald-500 to-teal-500",
  },
  {
    id: "badge-hero",
    name: "Helping Hero",
    description: "Connect with peers or send a helpful reply",
    icon: "💬",
    xpThreshold: 180,
    gradient: "from-pink-500 to-orange-500",
  },
  {
    id: "badge-mentor",
    name: "Skill Mentor",
    description: "Run an AI Skill Swap match or request a session",
    icon: "🤝",
    xpThreshold: 210,
    gradient: "from-violet-500 to-fuchsia-500",
  },
  {
    id: "badge-champion",
    name: "Community Champion",
    description: "Register for campus events & reach Level 3",
    icon: "🏆",
    xpThreshold: 260,
    gradient: "from-amber-500 to-orange-500",
  },
];

export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  {
    rank: 1,
    name: "Kabir Malhotra",
    college: "Turing Institute",
    xp: 480,
    level: 5,
    topBadge: "Notes Master",
  },
  {
    rank: 2,
    name: "Ananya Verma",
    college: "Turing Institute",
    xp: 395,
    level: 4,
    topBadge: "Skill Mentor",
  },
  {
    rank: 3,
    name: "Zoya Khan",
    college: "Metro Engineering",
    xp: 310,
    level: 4,
    topBadge: "Coding Ninja",
  },
  {
    rank: 4,
    name: "Siddharth Rao",
    college: "Turing Institute",
    xp: 245,
    level: 3,
    topBadge: "Helping Hero",
  },
];

export const JNCT_BHOPAL_CENTER: [number, number] = [23.2985, 77.4525];

export const CAMPUS_MAP_PINS: CampusMapPin[] = [
  {
    id: "pin-library",
    name: "Central Library",
    type: "library",
    coords: [23.2991, 77.4519],
    walkMinutesFromCse: 4,
    badgeColor: "#86EFAC",
    emoji: "📚",
    description: "Silent 3rd floor wing + 1st floor whiteboard collab hub.",
    linkedZoneId: "lib-central-3",
  },
  {
    id: "pin-canteen",
    name: "Main Canteen",
    type: "canteen",
    coords: [23.2981, 77.4533],
    walkMinutesFromCse: 3,
    badgeColor: "#FF4D2D",
    emoji: "🍔",
    description: "Main Mess Express Thali & South Indian Dosa Corner.",
    linkedStallId: "stall-mess",
  },
  {
    id: "pin-nescafe",
    name: "Nescafé Kiosk",
    type: "kiosk",
    coords: [23.2988, 77.4529],
    walkMinutesFromCse: 1,
    badgeColor: "#FEF08A",
    emoji: "☕",
    description: "Fastest coffee, Iced Mocha & Peri-Peri Maggi on campus.",
    linkedStallId: "stall-nescafe",
  },
  {
    id: "pin-cse",
    name: "CSE Block & Labs",
    type: "academic",
    coords: [23.2985, 77.4525],
    walkMinutesFromCse: 0,
    badgeColor: "#8347E5",
    emoji: "💻",
    description: "Turing CS Block • 2nd Floor Quiet Reading Pod + 1Gbps Wi-Fi.",
    linkedZoneId: "lib-cs-pod",
  },
];

export const MARKET_CATEGORIES: MarketCategory[] = [
  "Electronics",
  "Lab Gear",
  "Books",
  "Accessories",
];

export const INITIAL_MARKET_ITEMS: MarketplaceItem[] = [
  {
    id: "mkt-casio",
    title: "Casio fx-991EX ClassWiz Scientific Calculator",
    category: "Electronics",
    priceINR: 450,
    originalPriceINR: 1295,
    condition: "Like New",
    seller: "Rohan Verma",
    sellerBranch: "3rd Yr • CSE",
    description:
      "Original Casio ClassWiz with solar + battery, crisp high-res display, matrix & integration solver. Exam-approved.",
    meetupSpot: "CSE Block Pod",
    emoji: "🧮",
    accentBg: "bg-[#DDD6FE]",
    postedAt: "1h ago",
  },
  {
    id: "mkt-drafter",
    title: "Mini Engineering Drafter + Roll-n-Draw Scale",
    category: "Lab Gear",
    priceINR: 280,
    originalPriceINR: 650,
    condition: "Good",
    seller: "Meera Krishnan",
    sellerBranch: "2nd Yr • ME",
    description:
      "Zero-play metallic arms with protective zip pouch. Used only for 1st semester Engineering Graphics.",
    meetupSpot: "Central Library Steps",
    emoji: "📐",
    accentBg: "bg-[#86EFAC]",
    postedAt: "3h ago",
  },
  {
    id: "mkt-labcoat",
    title: "White Cotton Lab Coat (Size M/L)",
    category: "Lab Gear",
    priceINR: 220,
    originalPriceINR: 520,
    condition: "Like New",
    seller: "Diya Nair",
    sellerBranch: "2nd Yr • CSE",
    description:
      "Freshly laundered thick cotton apron for Chemistry & Workshop labs. No stains, snap buttons intact.",
    meetupSpot: "Nescafé Kiosk",
    emoji: "🥼",
    accentBg: "bg-[#FEF08A]",
    postedAt: "5h ago",
  },
  {
    id: "mkt-arduino",
    title: "Arduino Uno R3 Starter Kit + Breadboard & Jumpers",
    category: "Electronics",
    priceINR: 750,
    originalPriceINR: 1650,
    condition: "Like New",
    seller: "Karthik S.",
    sellerBranch: "4th Yr • ECE",
    description:
      "Includes genuine Uno R3 clone, USB cable, 830-pt breadboard, ultrasonic sensor, LEDs & 40 jumper wires.",
    meetupSpot: "Makerspace Lab",
    emoji: "🔌",
    accentBg: "bg-[#86EFAC]",
    postedAt: "Yesterday",
  },
  {
    id: "mkt-keyboard",
    title: "Redragon K552 Compact Mechanical Keyboard",
    category: "Accessories",
    priceINR: 1150,
    originalPriceINR: 2890,
    condition: "Gently Used",
    seller: "Kabir Malhotra",
    sellerBranch: "4th Yr • CSE",
    description:
      "Tactile Outemu Blue switches, rainbow backlight, braided USB cable. Great for hostel coding sprints.",
    meetupSpot: "CSE Block Atrium",
    emoji: "⌨️",
    accentBg: "bg-[#DDD6FE]",
    postedAt: "1d ago",
  },
  {
    id: "mkt-books",
    title: "DSA (Narasimha Karumanchi) + Discrete Math Set",
    category: "Books",
    priceINR: 390,
    originalPriceINR: 1100,
    condition: "Good",
    seller: "Ananya Iyer",
    sellerBranch: "3rd Yr • CSE",
    description:
      "Clean pages with neat sticky-note exam formulas for AVL Trees, DP & Graph Theory. Both books included.",
    meetupSpot: "Central Library Hub",
    emoji: "📘",
    accentBg: "bg-[#FEF08A]",
    postedAt: "2d ago",
  },
];

export const INITIAL_CAMPUS_REQUESTS: CampusRequest[] = [
  {
    id: "req-in-1",
    direction: "incoming",
    kind: "Market",
    personName: "Aarav Sharma",
    personInitials: "AS",
    summary: "Aarav wants to buy your Casio Calculator for ₹450",
    detail: "Can pick it up near CSE Block Pod after 4 PM lab today!",
    amountLabel: "₹450",
    status: "Pending",
    unread: true,
    createdAt: "4m ago",
  },
  {
    id: "req-in-2",
    direction: "incoming",
    kind: "Notes",
    personName: "Riya Deshmukh",
    personInitials: "RD",
    summary: "Riya requested your DSA Unit-3 Notes",
    detail: "Need the AVL rotation trace examples before tomorrow's quiz.",
    status: "Pending",
    unread: true,
    createdAt: "14m ago",
  },
  {
    id: "req-in-3",
    direction: "incoming",
    kind: "Skill Swap",
    personName: "Kabir Malhotra",
    personInitials: "KM",
    summary: "Kabir asked to swap UI/UX for C++ & DSA",
    detail: "45-min Collab Hub session at 5:30 PM works great for me.",
    status: "Pending",
    unread: true,
    createdAt: "29m ago",
  },
  {
    id: "req-sent-1",
    direction: "sent",
    kind: "Market",
    personName: "Karthik S.",
    personInitials: "KS",
    summary: "Buy request: Arduino Uno R3 Starter Kit",
    detail: "Offered ₹750 • Meetup at Makerspace Lab",
    itemId: "mkt-arduino",
    amountLabel: "₹750",
    status: "Accepted",
    unread: false,
    createdAt: "1h ago",
    replyNote: "Deal! Meet me outside Makerspace after 3 PM.",
  },
];

export const EMPTY_ROOMS: EmptyRoom[] = [
  {
    id: "room-cs-204",
    name: "CS-204",
    building: "CSE Academic Block",
    floor: "2nd Floor",
    capacity: 60,
    freeWindow: "Free 1:30–3:30 PM",
    isFreeNow: true,
    amenities: ["Projector", "AC", "Smart Podium"],
    nextClassAt: "3:30 PM (Operating Systems)",
  },
  {
    id: "room-cse-lab3",
    name: "CSE Lab 3",
    building: "CSE Academic Block",
    floor: "1st Floor",
    capacity: 40,
    freeWindow: "Free 2:00–4:00 PM",
    isFreeNow: false,
    amenities: ["Lab PCs", "40 Workstations", "AC", "1Gbps LAN"],
    nextClassAt: "4:00 PM (CN Practical)",
  },
  {
    id: "room-seminar-b",
    name: "Seminar Hall B",
    building: "Main Block",
    floor: "Ground Floor",
    capacity: 120,
    freeWindow: "Free Now (until 4:00 PM)",
    isFreeNow: true,
    amenities: ["Projector", "Mic", "AC", "Audio System"],
    nextClassAt: "4:00 PM (IEEE Talk)",
  },
  {
    id: "room-ec-105",
    name: "EC-105",
    building: "ECE Wing",
    floor: "3rd Floor",
    capacity: 50,
    freeWindow: "Free 2:00–3:00 PM",
    isFreeNow: false,
    amenities: ["Whiteboard", "Ceiling Fans", "Quiet"],
    nextClassAt: "3:00 PM (Signals & Systems)",
  },
  {
    id: "room-cs-301",
    name: "CS-301 Smart Room",
    building: "CSE Academic Block",
    floor: "3rd Floor",
    capacity: 45,
    freeWindow: "Free Now (12:30–2:30 PM)",
    isFreeNow: true,
    amenities: ["Projector", "AC", "Whiteboard"],
    nextClassAt: "2:30 PM (Compiler Design)",
  },
  {
    id: "room-aiml-lab",
    name: "AIML Innovation Lab",
    building: "Tech Annex",
    floor: "2nd Floor",
    capacity: 28,
    freeWindow: "Free 3:00–5:00 PM",
    isFreeNow: false,
    amenities: ["Lab PCs", "Projector", "AC", "GPU Rigs"],
    nextClassAt: "5:00 PM (AI Club Meetup)",
  },
];

export const DEMO_ISSUE_PRESETS: Array<{
  label: string;
  description: string;
  tag: string;
}> = [
  {
    label: "Broken AC in CS-204",
    description:
      "Split AC unit in CS-204 (2nd Floor CSE Block) is blowing warm air and leaking water near the projector podium.",
    tag: "Electrical",
  },
  {
    label: "Wi-Fi Dead Zone in Library",
    description:
      "Zero Wi-Fi signal in Central Library 3rd Floor Quiet Wing window row; students cannot load online compiler or notes.",
    tag: "IT",
  },
  {
    label: "Faulty PC in Lab 3",
    description:
      "Workstation #14 in CSE Lab 3 (1st Floor) keeps rebooting with a blue screen and loose power cable.",
    tag: "IT",
  },
];

export const INITIAL_CAMPUS_TICKETS: CampusTicket[] = [
  {
    ticketId: "ORB-402",
    category: "IT",
    priority: "High",
    location: "CSE Lab 3 • 1st Floor",
    actionSummary:
      "Dispatch IT technician to inspect Ethernet switch & power strip on Row B.",
    description: "2 PCs in Row B losing LAN connectivity intermittently.",
    createdAt: "22m ago",
  },
  {
    ticketId: "ORB-398",
    category: "Maintenance",
    priority: "Medium",
    location: "Main Canteen • Bay 2",
    actionSummary:
      "Send housekeeping crew to clear water spill near drinking cooler.",
    description: "Slippery floor near water dispenser outside Dosa counter.",
    createdAt: "1h ago",
  },
];

let localIdCounter = 0;

export function createLocalId(prefix: string): string {
  localIdCounter += 1;
  return `${prefix}-${Date.now()}-${localIdCounter}`;
}
