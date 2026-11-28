export const JOB_TYPES = [
  "full_time",
  "part_time",
  "temporary",
  "casual",
  "one_day",
  "contract",
  "internship",
  "apprenticeship",
] as const;
export const PAY_FREQS = ["hour", "day", "task", "week", "month", "project"] as const;
export const PAY_METHODS = ["cash", "mobile_money", "bank", "other"] as const;
export const EXPERIENCE = ["none", "some", "experienced", "skilled"] as const;
export const EDU_LEVELS = [
  "none",
  "primary",
  "secondary",
  "certificate",
  "diploma",
  "bachelors",
  "masters",
  "phd",
  "other",
] as const;
export const JOB_QUAL_LEVELS = [
  "primary",
  "secondary",
  "certificate",
  "diploma",
  "bachelors",
  "masters",
  "phd",
  "professional",
  "other",
] as const;
export const ACADEMIC_REQ = ["none", "optional", "required"] as const;
export const AVAILABILITY = ["immediate", "weekends", "weekdays", "evenings", "temporary", "full_time"] as const;
export const APP_STATUSES = ["submitted", "viewed", "shortlisted", "contacted", "hired", "rejected"] as const;
export const JOB_STATUSES = ["open", "urgent", "filled", "closed", "expired"] as const;
export const APPLY_METHODS = ["gigs", "phone", "whatsapp", "chat"] as const;
export const SALARY_BUCKETS = ["unpaid", "lt20", "20_50", "50_100", "100_300", "300plus", "negotiable"] as const;
export const SORTS = ["recent", "closest", "pay", "urgent"] as const;
export const REPORT_REASONS = ["scam", "fraud", "inappropriate", "abusive", "fake", "other"] as const;
export const DOC_KINDS = ["certificate", "diploma", "transcript", "other"] as const;
export const LANG_OPTIONS = ["English", "Luganda", "Runyankole", "Runyoro", "Swahili", "Acholi", "Lusoga", "Ateso"];

export const SKILLS = [
  "Cooking",
  "Cleaning",
  "Driving",
  "Plumbing",
  "Carpentry",
  "Painting",
  "Welding",
  "Gardening",
  "Childcare",
  "Customer service",
  "Sales",
  "Construction",
  "Laundry",
  "Hairdressing",
  "Computer skills",
  "Delivery",
  "Security",
  "Farming",
  "Mechanics",
  "Carrying luggage",
  "Phone repair",
  "Waiting tables",
];

export const SKILL_CATEGORY: Record<string, string[]> = {
  Cooking: ["hospitality"],
  Cleaning: ["cleaning", "domestic"],
  Driving: ["transport", "delivery"],
  Plumbing: ["trades"],
  Carpentry: ["trades"],
  Painting: ["trades", "construction"],
  Welding: ["trades"],
  Gardening: ["domestic"],
  Childcare: ["domestic"],
  "Customer service": ["retail", "hospitality"],
  Sales: ["retail"],
  Construction: ["construction"],
  Laundry: ["cleaning", "domestic"],
  Hairdressing: ["beauty"],
  "Computer skills": ["it", "office"],
  Delivery: ["delivery"],
  Security: ["security"],
  Farming: ["agriculture"],
  Mechanics: ["trades"],
  "Carrying luggage": ["construction", "transport"],
  "Phone repair": ["trades", "it"],
  "Waiting tables": ["hospitality", "events"],
};

export const CATEGORY_SEED: { slug: string; name: string; icon: string }[] = [
  { slug: "cleaning", name: "Cleaning & Housekeeping", icon: "🧹" },
  { slug: "hospitality", name: "Restaurant & Hospitality", icon: "🍽️" },
  { slug: "construction", name: "Construction & Manual Labour", icon: "🧱" },
  { slug: "transport", name: "Transport & Driving", icon: "🚗" },
  { slug: "delivery", name: "Delivery & Logistics", icon: "🏍️" },
  { slug: "domestic", name: "Domestic Work", icon: "🏠" },
  { slug: "security", name: "Security", icon: "🛡️" },
  { slug: "retail", name: "Retail & Shop Attendants", icon: "🛍️" },
  { slug: "agriculture", name: "Agriculture & Farming", icon: "🌾" },
  { slug: "trades", name: "Skilled Trades", icon: "🔧" },
  { slug: "beauty", name: "Beauty & Personal Care", icon: "💇" },
  { slug: "events", name: "Events & Entertainment", icon: "🎉" },
  { slug: "office", name: "Office & Administrative", icon: "🗂️" },
  { slug: "it", name: "IT & Digital Work", icon: "💻" },
  { slug: "education", name: "Education & Tutoring", icon: "📚" },
  { slug: "health", name: "Healthcare Support", icon: "🩺" },
  { slug: "other", name: "Other Jobs", icon: "✨" },
];

export const MAIN_LOCATIONS = [
  "Kampala",
  "Wakiso",
  "Entebbe",
  "Mukono",
  "Jinja",
  "Mbarara",
  "Gulu",
  "Mbale",
  "Masaka",
  "Fort Portal",
];

export const LOCATION_SEED: { name: string; kind: string; region?: string }[] = [
  ...MAIN_LOCATIONS.map((name) => ({ name, kind: "city", region: "Uganda" })),
  ...[
    "Kira",
    "Nansana",
    "Bweyogerere",
    "Ntinda",
    "Nakawa",
    "Makindye",
    "Kawempe",
    "Rubaga",
    "Kololo",
    "Bugolobi",
    "Kisenyi",
    "Bukoto",
    "Najjera",
    "Muyenga",
    "Kabalagala",
    "Lugogo",
  ].map((name) => ({ name, kind: "neighbourhood", region: "Kampala" })),
  ...["Lira", "Arua", "Soroti", "Kabale", "Hoima", "Tororo", "Mityana", "Mubende"].map((name) => ({
    name,
    kind: "town",
    region: "Uganda",
  })),
];

export const SOCIAL_FIELDS = ["tiktok", "instagram", "facebook", "linkedin", "other"] as const;
