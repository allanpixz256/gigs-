import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
  customType,
  uuid,
  date,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

/* ---------- Users & auth ---------- */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").unique(),
  email: text("email").unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"), // user | admin
  mode: text("mode").notNull().default("seeker"), // seeker | employer | both
  language: text("language").notNull().default("en"),
  status: text("status").notNull().default("active"), // active | suspended
  phoneVerified: boolean("phone_verified").notNull().default(false),
  identityVerified: boolean("identity_verified").notNull().default(false),
  businessVerified: boolean("business_verified").notNull().default(false),
  avatarUrl: text("avatar_url"),
  notifyEmail: boolean("notify_email").notNull().default(true),
  notifySms: boolean("notify_sms").notNull().default(false),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
});

export const otpCodes = pgTable("otp_codes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  phone: text("phone").notNull(),
  code: text("code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

/* ---------- Files (secure storage in Postgres) ---------- */
export const files = pgTable("files", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: integer("owner_id").references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // avatar | job_photo | document
  mime: text("mime").notNull(),
  name: text("name").notNull(),
  size: integer("size").notNull(),
  isPrivate: boolean("is_private").notNull().default(false),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ---------- Profiles ---------- */
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  location: text("location"),
  bio: text("bio"),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  availability: jsonb("availability").$type<string[]>().notNull().default([]),
  educationLevel: text("education_level"),
  educationVisible: boolean("education_visible").notNull().default(true),
  discoverable: boolean("discoverable").notNull().default(true),
  showPhone: boolean("show_phone").notNull().default(false),
  preferredCategories: jsonb("preferred_categories").$type<string[]>().notNull().default([]),
  preferredLocations: jsonb("preferred_locations").$type<string[]>().notNull().default([]),
  whatsapp: text("whatsapp"),
  socials: jsonb("socials").$type<Record<string, string>>().notNull().default({}),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const educationRecords = pgTable("education_records", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  level: text("level").notNull(),
  institution: text("institution"),
  qualification: text("qualification"),
  field: text("field"),
  yearCompleted: integer("year_completed"),
});

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fileId: uuid("file_id")
    .notNull()
    .references(() => files.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  kind: text("kind").notNull().default("certificate"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const workExperience = pgTable("work_experience", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  employerName: text("employer_name"),
  location: text("location"),
  period: text("period"),
  description: text("description"),
});

/* ---------- Employers ---------- */
export const employers = pgTable("employers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name"),
  businessLocation: text("business_location"),
  description: text("description"),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  email: text("email"),
  tiktok: text("tiktok"),
  instagram: text("instagram"),
  facebook: text("facebook"),
  linkedin: text("linkedin"),
  other: text("other"),
  visibility: jsonb("visibility")
    .$type<Record<string, boolean>>()
    .notNull()
    .default({ phone: true, whatsapp: true, email: false, socials: true }),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ---------- Reference data ---------- */
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  icon: text("icon").notNull().default("briefcase"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  region: text("region"),
  kind: text("kind").notNull().default("town"), // city | district | town | neighbourhood
  active: boolean("active").notNull().default(true),
});

/* ---------- Jobs ---------- */
export const jobs = pgTable(
  "jobs",
  {
    id: serial("id").primaryKey(),
    employerId: integer("employer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    responsibilities: text("responsibilities"),
    workersNeeded: integer("workers_needed").notNull().default(1),
    location: text("location").notNull(),
    exactLocation: text("exact_location"),
    jobType: text("job_type").notNull().default("part_time"),
    startDate: date("start_date", { mode: "string" }),
    startTime: text("start_time"),
    immediateStart: boolean("immediate_start").notNull().default(false),
    duration: text("duration"),
    workingHours: text("working_hours"),
    deadline: date("deadline", { mode: "string" }),
    payMin: integer("pay_min"),
    payMax: integer("pay_max"),
    payFrequency: text("pay_frequency").notNull().default("day"),
    paymentMethod: text("payment_method").notNull().default("cash"),
    negotiable: boolean("negotiable").notNull().default(false),
    academicRequirement: text("academic_requirement").notNull().default("none"), // none | optional | required
    qualificationLevel: text("qualification_level"),
    studyField: text("study_field"),
    requiredCerts: text("required_certs"),
    requiredDocs: text("required_docs"),
    experienceLevel: text("experience_level").notNull().default("none"),
    skills: jsonb("skills").$type<string[]>().notNull().default([]),
    languages: text("languages"),
    otherRequirements: text("other_requirements"),
    benefits: text("benefits"),
    safetyInfo: text("safety_info"),
    applyMethod: text("apply_method").notNull().default("gigs"), // gigs | phone | whatsapp | chat
    allowChat: boolean("allow_chat").notNull().default(true),
    contactPhone: text("contact_phone"),
    contactWhatsapp: text("contact_whatsapp"),
    isQuickGig: boolean("is_quick_gig").notNull().default(false),
    status: text("status").notNull().default("open"), // open | urgent | filled | closed | expired
    moderation: text("moderation").notNull().default("approved"), // approved | flagged | suspended | removed
    adminReviewed: boolean("admin_reviewed").notNull().default(false),
    views: integer("views").notNull().default(0),
    isDemo: boolean("is_demo").notNull().default(false),
    filledAt: timestamp("filled_at"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("jobs_status_idx").on(t.status), index("jobs_employer_idx").on(t.employerId)],
);

export const jobPhotos = pgTable("job_photos", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
});

export const applications = pgTable(
  "applications",
  {
    id: serial("id").primaryKey(),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    applicantId: integer("applicant_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    message: text("message"),
    skills: jsonb("skills").$type<string[]>().notNull().default([]),
    experience: text("experience"),
    status: text("status").notNull().default("submitted"), // submitted | viewed | shortlisted | contacted | hired | rejected
    completed: boolean("completed").notNull().default(false),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("applications_job_user").on(t.jobId, t.applicantId)],
);

export const savedJobs = pgTable(
  "saved_jobs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("saved_jobs_user_job").on(t.userId, t.jobId)],
);

export const savedWorkers = pgTable(
  "saved_workers",
  {
    id: serial("id").primaryKey(),
    employerId: integer("employer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workerId: integer("worker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("saved_workers_pair").on(t.employerId, t.workerId)],
);

/* ---------- Messaging ---------- */
export const conversations = pgTable(
  "conversations",
  {
    id: serial("id").primaryKey(),
    jobId: integer("job_id").references(() => jobs.id, { onDelete: "set null" }),
    userA: integer("user_a")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userB: integer("user_b")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lastMessageAt: timestamp("last_message_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("conv_a_idx").on(t.userA), index("conv_b_idx").on(t.userB)],
);

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: integer("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("messages_conv_idx").on(t.conversationId)],
);

export const blocks = pgTable(
  "blocks",
  {
    id: serial("id").primaryKey(),
    blockerId: integer("blocker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedId: integer("blocked_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("blocks_pair").on(t.blockerId, t.blockedId)],
);

/* ---------- Notifications ---------- */
export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    params: jsonb("params").$type<Record<string, string | number>>().notNull().default({}),
    link: text("link"),
    read: boolean("read").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("notif_user_idx").on(t.userId)],
);

/* ---------- Reviews, reports, verification ---------- */
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .unique()
    .references(() => applications.id, { onDelete: "cascade" }),
  jobId: integer("job_id").references(() => jobs.id, { onDelete: "set null" }),
  employerId: integer("employer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  workerId: integer("worker_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  reliability: integer("reliability").notNull(),
  punctuality: integer("punctuality").notNull(),
  quality: integer("quality").notNull(),
  communication: integer("communication").notNull(),
  comment: text("comment"),
  hidden: boolean("hidden").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  reporterId: integer("reporter_id").references(() => users.id, { onDelete: "set null" }),
  targetType: text("target_type").notNull(), // job | user | review | conversation
  targetId: integer("target_id").notNull(),
  reason: text("reason").notNull(), // scam | fraud | inappropriate | abusive | fake | other
  details: text("details"),
  status: text("status").notNull().default("open"), // open | actioned | dismissed
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const verificationRecords = pgTable("verification_records", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // phone | identity | business
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
