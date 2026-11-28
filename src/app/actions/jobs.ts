"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  applications,
  categories,
  employers,
  jobPhotos,
  jobs,
  profiles,
  reports,
  reviews,
  savedJobs,
  savedWorkers,
  users,
} from "@/db/schema";
import { getCurrentUser, type User } from "@/lib/auth";
import { todayStr } from "@/lib/format";
import { notify, type NotifType } from "@/lib/notify";
import { SKILL_CATEGORY } from "@/lib/constants";
import type { ActionResult, JobInput } from "@/lib/types";
import {
  ACADEMIC_REQ,
  APP_STATUSES,
  APPLY_METHODS,
  EXPERIENCE,
  JOB_QUAL_LEVELS,
  JOB_TYPES,
  PAY_FREQS,
  PAY_METHODS,
} from "@/lib/constants";

const SUSPICIOUS =
  /(registration fee|processing fee|pay (a |the )?fee|send (me )?money|pay to apply|deposit to apply|western union|visa guaranteed|guaranteed visa|buy (a )?form|pay .{0,20}before (you )?(start|apply))/i;

const pick = <T extends readonly string[]>(arr: T, v: string, d: T[number]): T[number] =>
  (arr as readonly string[]).includes(v) ? v : d;
const clean = (s: string | undefined | null, max = 2000) => (s ?? "").trim().slice(0, max) || null;
const num = (n: number | null | undefined) => (typeof n === "number" && isFinite(n) && n >= 0 ? Math.round(n) : null);

function refresh() {
  revalidatePath("/", "layout");
}

async function ownJob(user: User, jobId: number) {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
  if (!job) return null;
  if (job.employerId !== user.id && user.role !== "admin") return null;
  return job;
}

async function matchSeekers(jobId: number, title: string, categorySlug: string | null, location: string, employerId: number) {
  const rows = await db
    .select({ userId: profiles.userId, skills: profiles.skills, cats: profiles.preferredCategories, locs: profiles.preferredLocations, loc: profiles.location })
    .from(profiles)
    .innerJoin(users, eq(users.id, profiles.userId))
    .where(and(ne(profiles.userId, employerId), eq(users.status, "active"), inArray(users.mode, ["seeker", "both"])))
    .limit(500);
  let n = 0;
  for (const r of rows) {
    if (n >= 40) break;
    const slugs = new Set<string>([...r.cats, ...r.skills.flatMap((s) => SKILL_CATEGORY[s] ?? [])]);
    const locs = [...r.locs, r.loc ?? ""].filter(Boolean).map((l) => l.split(",")[0].trim().toLowerCase());
    const catOk = categorySlug ? slugs.has(categorySlug) : false;
    const locOk = locs.some((l) => location.toLowerCase().includes(l));
    if (catOk && (locOk || locs.length === 0)) {
      await notify(r.userId, "job_match", { job: title }, `/jobs/${jobId}`);
      n++;
    }
  }
}

export async function saveJobAction(input: JobInput, editId?: number): Promise<ActionResult<{ id: number; flagged: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const title = input.title.trim().slice(0, 120);
  const description = input.description.trim().slice(0, 4000);
  const location = input.location.trim().slice(0, 100);
  if (title.length < 3) return { ok: false, error: "err.titleShort" };
  if (description.length < 10) return { ok: false, error: "err.descShort" };
  if (!location) return { ok: false, error: "err.locationRequired" };
  const [cat] = await db.select().from(categories).where(eq(categories.slug, input.categorySlug)).limit(1);
  if (!cat) return { ok: false, error: "err.categoryRequired" };

  const academic = pick(ACADEMIC_REQ, input.academicRequirement, "none");
  const payMin = num(input.payMin);
  const payMax = num(input.payMax);
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(input.deadline) ? input.deadline : null;
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(input.startDate) ? input.startDate : null;
  const photos = input.photos.filter((u) => /^\/(api\/files\/[0-9a-f-]{36}|images\/[\w.-]+)$/.test(u)).slice(0, 8);
  const suspicious = SUSPICIOUS.test(`${title} ${description} ${input.otherRequirements}`);

  const values = {
    categoryId: cat.id,
    title,
    description,
    responsibilities: clean(input.responsibilities),
    workersNeeded: Math.min(Math.max(Math.round(input.workersNeeded) || 1, 1), 500),
    location,
    exactLocation: clean(input.exactLocation, 200),
    jobType: pick(JOB_TYPES, input.jobType, "part_time"),
    startDate,
    startTime: clean(input.startTime, 40),
    immediateStart: input.immediateStart,
    duration: clean(input.duration, 80),
    workingHours: clean(input.workingHours, 80),
    deadline,
    payMin: payMin ?? payMax,
    payMax: payMax ?? null,
    payFrequency: pick(PAY_FREQS, input.payFrequency, "day"),
    paymentMethod: pick(PAY_METHODS, input.paymentMethod, "cash"),
    negotiable: input.negotiable,
    academicRequirement: academic,
    qualificationLevel: academic === "none" ? null : clean(pick(JOB_QUAL_LEVELS, input.qualificationLevel, "certificate"), 40),
    studyField: academic === "required" ? clean(input.studyField, 200) : null,
    requiredCerts: academic === "required" ? clean(input.requiredCerts, 300) : null,
    requiredDocs: academic === "required" ? clean(input.requiredDocs, 300) : null,
    experienceLevel: pick(EXPERIENCE, input.experienceLevel, "none"),
    skills: input.skills.map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 15),
    languages: clean(input.languages, 200),
    otherRequirements: clean(input.otherRequirements),
    benefits: clean(input.benefits, 500),
    safetyInfo: clean(input.safetyInfo, 500),
    applyMethod: pick(APPLY_METHODS, input.applyMethod, "gigs"),
    allowChat: input.allowChat,
    contactPhone: clean(input.contactPhone, 30),
    contactWhatsapp: clean(input.contactWhatsapp, 30),
    isQuickGig: input.isQuickGig,
  };

  if (editId) {
    const job = await ownJob(user, editId);
    if (!job) return { ok: false, error: "err.forbidden" };
    const status = job.status === "open" || job.status === "urgent" ? (input.urgent ? "urgent" : "open") : job.status;
    await db.update(jobs).set({ ...values, status, moderation: suspicious && job.moderation === "approved" ? "flagged" : job.moderation }).where(eq(jobs.id, editId));
    await db.delete(jobPhotos).where(eq(jobPhotos.jobId, editId));
    if (photos.length) await db.insert(jobPhotos).values(photos.map((url, position) => ({ jobId: editId, url, position })));
    refresh();
    return { ok: true, id: editId, flagged: suspicious };
  }

  const dup = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(
      and(
        eq(jobs.employerId, user.id),
        sql`lower(${jobs.title}) = ${title.toLowerCase()}`,
        eq(jobs.location, location),
        inArray(jobs.status, ["open", "urgent"]),
        sql`${jobs.createdAt} > now() - interval '7 days'`,
      ),
    )
    .limit(1);
  if (dup.length) return { ok: false, error: "err.duplicateJob" };

  if (user.mode === "seeker") await db.update(users).set({ mode: "both" }).where(eq(users.id, user.id));
  await db.insert(employers).values({ userId: user.id, businessName: user.name }).onConflictDoNothing();

  const expiresAt = deadline ? new Date(deadline + "T23:59:59") : new Date(Date.now() + 30 * 86400000);
  const [job] = await db
    .insert(jobs)
    .values({
      ...values,
      employerId: user.id,
      status: input.urgent ? "urgent" : "open",
      moderation: suspicious ? "flagged" : "approved",
      expiresAt,
    })
    .returning({ id: jobs.id });
  if (photos.length) await db.insert(jobPhotos).values(photos.map((url, position) => ({ jobId: job.id, url, position })));

  if (suspicious) {
    await db.insert(reports).values({ reporterId: null, targetType: "job", targetId: job.id, reason: "scam", details: "Automatically flagged: suspicious wording (possible fee request)." });
    await notify(user.id, "job_flagged", { job: title }, "/dashboard/employer/jobs");
  } else {
    await notify(user.id, "job_published", { job: title }, `/jobs/${job.id}`);
    await matchSeekers(job.id, title, cat.slug, location, user.id);
  }
  refresh();
  return { ok: true, id: job.id, flagged: suspicious };
}

export async function quickHireAction(input: {
  task: string;
  location: string;
  pay: number;
  payFrequency: string;
  when: string;
  people: number;
}): Promise<ActionResult<{ id: number; flagged: boolean }>> {
  const task = input.task.trim();
  const l = task.toLowerCase();
  const slug = /clean|wash|laundry/.test(l)
    ? "cleaning"
    : /deliver|parcel|package/.test(l)
      ? "delivery"
      : /garden|compound|lawn/.test(l)
        ? "domestic"
        : /cook|serve|waiter|kitchen|chef/.test(l)
          ? "hospitality"
          : /move|carry|unload|load|luggage|build|dig|brick/.test(l)
            ? "construction"
            : /event|setup|stage|tent/.test(l)
              ? "events"
              : /drive|driver/.test(l)
                ? "transport"
                : "other";
  const when = input.when;
  const startDate = when === "tomorrow" ? todayStr(1) : when === "weekend" ? todayStr(((6 - new Date().getUTCDay() + 7) % 7) || 0) : todayStr();
  const title = task.charAt(0).toUpperCase() + task.slice(1, 100);
  const res = await saveJobAction({
    title: title.length > 90 ? title.slice(0, 90) : title,
    categorySlug: slug,
    description: task + ". Posted with Hire Someone Quickly.",
    workersNeeded: input.people,
    location: input.location,
    exactLocation: "",
    jobType: "one_day",
    startDate,
    startTime: "",
    immediateStart: when === "now",
    duration: "",
    workingHours: "",
    payMin: input.pay,
    payMax: null,
    payFrequency: input.payFrequency,
    paymentMethod: "cash",
    negotiable: false,
    academicRequirement: "none",
    qualificationLevel: "",
    studyField: "",
    requiredCerts: "",
    requiredDocs: "",
    experienceLevel: "none",
    skills: [],
    languages: "",
    otherRequirements: "",
    responsibilities: "",
    benefits: "",
    safetyInfo: "",
    deadline: "",
    applyMethod: "gigs",
    allowChat: true,
    contactPhone: "",
    contactWhatsapp: "",
    urgent: true,
    isQuickGig: true,
    photos: [],
  });
  return res;
}

export async function jobStatusAction(
  jobId: number,
  action: "close" | "reopen" | "filled" | "delete" | "repost" | "urgent",
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const job = await ownJob(user, jobId);
  if (!job) return { ok: false, error: "err.forbidden" };
  const month = new Date(Date.now() + 30 * 86400000);
  switch (action) {
    case "close":
      await db.update(jobs).set({ status: "closed" }).where(eq(jobs.id, jobId));
      break;
    case "reopen":
      await db.update(jobs).set({ status: "open", filledAt: null, expiresAt: !job.expiresAt || job.expiresAt < new Date() ? month : job.expiresAt }).where(eq(jobs.id, jobId));
      break;
    case "urgent":
      await db.update(jobs).set({ status: job.status === "urgent" ? "open" : "urgent" }).where(eq(jobs.id, jobId));
      break;
    case "repost":
      await db.update(jobs).set({ status: "open", filledAt: null, createdAt: new Date(), expiresAt: month }).where(eq(jobs.id, jobId));
      break;
    case "filled": {
      await db.update(jobs).set({ status: "filled", filledAt: new Date() }).where(eq(jobs.id, jobId));
      const apps = await db
        .select({ applicantId: applications.applicantId })
        .from(applications)
        .where(and(eq(applications.jobId, jobId), inArray(applications.status, ["submitted", "viewed", "shortlisted", "contacted"])));
      for (const a of apps) await notify(a.applicantId, "job_filled", { job: job.title }, `/jobs/${jobId}`);
      break;
    }
    case "delete":
      await db.delete(jobs).where(eq(jobs.id, jobId));
      break;
  }
  refresh();
  return { ok: true };
}

export async function toggleSaveJobAction(jobId: number): Promise<ActionResult<{ saved: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const existing = await db.select({ id: savedJobs.id }).from(savedJobs).where(and(eq(savedJobs.userId, user.id), eq(savedJobs.jobId, jobId))).limit(1);
  if (existing.length) {
    await db.delete(savedJobs).where(eq(savedJobs.id, existing[0].id));
    return { ok: true, saved: false };
  }
  await db.insert(savedJobs).values({ userId: user.id, jobId }).onConflictDoNothing();
  return { ok: true, saved: true };
}

export async function applyToJobAction(input: {
  jobId: number;
  message: string;
  skills: string[];
  experience: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const [job] = await db.select().from(jobs).where(eq(jobs.id, input.jobId)).limit(1);
  if (!job || job.moderation !== "approved") return { ok: false, error: "err.jobNotFound" };
  if (job.employerId === user.id) return { ok: false, error: "err.ownJob" };
  if (!["open", "urgent"].includes(job.status)) return { ok: false, error: "err.jobFilled" };
  if (!["gigs", "chat"].includes(job.applyMethod)) return { ok: false, error: "err.applyElsewhere" };
  const message = (input.message ?? "").trim().slice(0, 1000);
  if (message.length < 3) return { ok: false, error: "err.messageShort" };
  const inserted = await db
    .insert(applications)
    .values({
      jobId: job.id,
      applicantId: user.id,
      message,
      skills: input.skills.slice(0, 15),
      experience: clean(input.experience, 1000),
    })
    .onConflictDoNothing()
    .returning({ id: applications.id });
  if (!inserted.length) return { ok: false, error: "err.alreadyApplied" };
  await notify(job.employerId, "new_application", { job: job.title, name: user.name }, `/dashboard/employer/applications?job=${job.id}`);
  await notify(user.id, "app_received", { job: job.title }, "/dashboard/seeker/applications");
  refresh();
  return { ok: true };
}

const STATUS_NOTIF: Record<string, NotifType> = {
  viewed: "app_viewed",
  shortlisted: "app_shortlisted",
  contacted: "app_contacted",
  hired: "app_hired",
  rejected: "app_rejected",
};

export async function updateApplicationStatusAction(appId: number, status: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (!(APP_STATUSES as readonly string[]).includes(status)) return { ok: false, error: "err.invalid" };
  const [row] = await db
    .select({ app: applications, job: jobs })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(eq(applications.id, appId))
    .limit(1);
  if (!row || row.job.employerId !== user.id) return { ok: false, error: "err.forbidden" };
  if (row.app.completed) return { ok: false, error: "err.alreadyCompleted" };
  await db.update(applications).set({ status }).where(eq(applications.id, appId));
  const type = STATUS_NOTIF[status];
  if (type && row.app.status !== status) {
    await notify(row.app.applicantId, type, { job: row.job.title }, "/dashboard/seeker/applications");
  }
  refresh();
  return { ok: true };
}

export async function markCompletedAction(appId: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const [row] = await db
    .select({ app: applications, job: jobs })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(eq(applications.id, appId))
    .limit(1);
  if (!row) return { ok: false, error: "err.forbidden" };
  if (row.app.status !== "hired") return { ok: false, error: "err.notHired" };
  if (row.job.employerId === user.id) {
    await db.update(applications).set({ completed: true, completedAt: new Date() }).where(eq(applications.id, appId));
    await notify(row.app.applicantId, "gig_completed", { job: row.job.title }, `/workers/${row.app.applicantId}`);
  } else if (row.app.applicantId === user.id) {
    await notify(row.job.employerId, "worker_done", { job: row.job.title, name: user.name }, "/dashboard/employer/reviews");
  } else return { ok: false, error: "err.forbidden" };
  refresh();
  return { ok: true };
}

export async function submitReviewAction(input: {
  applicationId: number;
  rating: number;
  reliability: number;
  punctuality: number;
  quality: number;
  communication: number;
  comment: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const vals = [input.rating, input.reliability, input.punctuality, input.quality, input.communication];
  if (vals.some((v) => !Number.isInteger(v) || v < 1 || v > 5)) return { ok: false, error: "err.ratingRequired" };
  const [row] = await db
    .select({ app: applications, job: jobs })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(eq(applications.id, input.applicationId))
    .limit(1);
  if (!row || row.job.employerId !== user.id) return { ok: false, error: "err.forbidden" };
  if (row.app.status !== "hired" || !row.app.completed) return { ok: false, error: "err.reviewNotAllowed" };
  const exists = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.applicationId, row.app.id)).limit(1);
  if (exists.length) return { ok: false, error: "err.alreadyReviewed" };
  await db.insert(reviews).values({
    applicationId: row.app.id,
    jobId: row.job.id,
    employerId: user.id,
    workerId: row.app.applicantId,
    rating: input.rating,
    reliability: input.reliability,
    punctuality: input.punctuality,
    quality: input.quality,
    communication: input.communication,
    comment: clean(input.comment, 1000),
  });
  await notify(row.app.applicantId, "review_received", { job: row.job.title }, `/workers/${row.app.applicantId}`);
  refresh();
  return { ok: true };
}

export async function toggleSavedWorkerAction(workerId: number): Promise<ActionResult<{ saved: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const ex = await db.select({ id: savedWorkers.id }).from(savedWorkers).where(and(eq(savedWorkers.employerId, user.id), eq(savedWorkers.workerId, workerId))).limit(1);
  if (ex.length) {
    await db.delete(savedWorkers).where(eq(savedWorkers.id, ex[0].id));
    revalidatePath("/dashboard/employer/saved-workers");
    return { ok: true, saved: false };
  }
  await db.insert(savedWorkers).values({ employerId: user.id, workerId }).onConflictDoNothing();
  revalidatePath("/dashboard/employer/saved-workers");
  return { ok: true, saved: true };
}

export async function trackJobViewAction(jobId: number): Promise<void> {
  const user = await getCurrentUser();
  const [job] = await db.select({ employerId: jobs.employerId }).from(jobs).where(eq(jobs.id, jobId)).limit(1);
  if (!job || job.employerId === user?.id) return;
  await db.update(jobs).set({ views: sql`${jobs.views} + 1` }).where(eq(jobs.id, jobId));
}
