import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  applications,
  categories,
  employers,
  jobPhotos,
  jobs,
  reviews,
  savedJobs,
  users,
} from "@/db/schema";
import type { JobCardData } from "@/lib/types";
import { todayStr } from "./format";

export type JobFilters = {
  q?: string;
  location?: string;
  type?: string;
  category?: string;
  salary?: string;
  exp?: string;
  urgent?: boolean;
  verified?: boolean;
  today?: boolean;
  immediate?: boolean;
  academic?: string; // all | none | required
  sort?: string;
  hideFilled?: boolean;
  quick?: boolean;
  when?: string; // today | tomorrow | weekend
  near?: string;
  employerId?: number;
  ids?: number[];
  recommend?: { slugs: string[]; locs: string[] };
  page?: number;
  limit?: number;
};

export const jobCardSelect = {
  id: jobs.id,
  title: jobs.title,
  description: jobs.description,
  location: jobs.location,
  jobType: jobs.jobType,
  payMin: jobs.payMin,
  payMax: jobs.payMax,
  payFrequency: jobs.payFrequency,
  negotiable: jobs.negotiable,
  status: jobs.status,
  academicRequirement: jobs.academicRequirement,
  qualificationLevel: jobs.qualificationLevel,
  workersNeeded: jobs.workersNeeded,
  duration: jobs.duration,
  startDate: jobs.startDate,
  startTime: jobs.startTime,
  immediateStart: jobs.immediateStart,
  isQuickGig: jobs.isQuickGig,
  createdAt: jobs.createdAt,
  employerId: jobs.employerId,
  employerName: sql<string>`coalesce(${employers.businessName}, ${users.name})`,
  employerAvatar: users.avatarUrl,
  employerVerified: sql<boolean>`(${users.businessVerified} or ${users.identityVerified})`,
  categorySlug: categories.slug,
  categoryName: categories.name,
  applicantCount: sql<number>`(select count(*)::int from applications a where a.job_id = ${jobs.id})`,
  photo: sql<string | null>`(select p.url from job_photos p where p.job_id = ${jobs.id} order by p.position limit 1)`,
};

const pmin = sql`coalesce(${jobs.payMin}, ${jobs.payMax})`;
const pmax = sql`coalesce(${jobs.payMax}, ${jobs.payMin})`;

export async function expireJobs() {
  await db
    .update(jobs)
    .set({ status: "expired" })
    .where(and(inArray(jobs.status, ["open", "urgent"]), sql`${jobs.expiresAt} < now()`));
}

function nextWeekend() {
  const now = new Date(Date.now() + 3 * 3600000);
  const dow = now.getUTCDay(); // 0 Sun .. 6 Sat
  const toSat = dow === 0 ? -1 : (6 - dow + 7) % 7;
  const sat = dow === 0 ? -1 : toSat;
  return { from: todayStr(Math.max(sat, 0)), to: todayStr(dow === 0 ? 0 : toSat + 1) };
}

export async function searchJobs(f: JobFilters, opts: { includeInactive?: boolean; allModeration?: boolean } = {}) {
  await expireJobs();
  const c: (SQL | undefined)[] = [];
  if (!opts.allModeration) c.push(eq(jobs.moderation, "approved"));
  if (!opts.includeInactive) c.push(inArray(jobs.status, f.hideFilled ? ["open", "urgent"] : ["open", "urgent", "filled"]));
  if (f.q) {
    const words = f.q.trim().split(/\s+/).filter(Boolean).slice(0, 5);
    for (const w of words) {
      const p = `%${w}%`;
      c.push(or(ilike(jobs.title, p), ilike(jobs.description, p), ilike(categories.name, p), ilike(jobs.location, p)));
    }
  }
  if (f.location) {
    const p = `%${f.location.trim()}%`;
    c.push(or(ilike(jobs.location, p), ilike(jobs.exactLocation, p)));
  }
  if (f.type) c.push(eq(jobs.jobType, f.type));
  if (f.category) c.push(eq(categories.slug, f.category));
  if (f.exp) c.push(eq(jobs.experienceLevel, f.exp));
  if (f.urgent) c.push(eq(jobs.status, "urgent"));
  if (f.verified) c.push(sql`(${users.businessVerified} or ${users.identityVerified})`);
  if (f.today) c.push(sql`${jobs.createdAt} > now() - interval '24 hours'`);
  if (f.immediate) c.push(eq(jobs.immediateStart, true));
  if (f.academic === "none") c.push(inArray(jobs.academicRequirement, ["none", "optional"]));
  if (f.academic === "required") c.push(eq(jobs.academicRequirement, "required"));
  if (f.employerId) c.push(eq(jobs.employerId, f.employerId));
  if (f.ids) c.push(f.ids.length ? inArray(jobs.id, f.ids) : sql`false`);
  if (f.quick) c.push(sql`(${jobs.isQuickGig} or ${jobs.jobType} in ('one_day','casual'))`);
  if (f.when === "today") c.push(sql`(${jobs.startDate} = ${todayStr()} or ${jobs.immediateStart})`);
  if (f.when === "tomorrow") c.push(eq(jobs.startDate, todayStr(1)));
  if (f.when === "weekend") {
    const w = nextWeekend();
    c.push(sql`${jobs.startDate} between ${w.from} and ${w.to}`);
  }
  switch (f.salary) {
    case "unpaid":
      c.push(sql`(${pmax} is null or ${pmax} = 0) and not ${jobs.negotiable}`);
      break;
    case "lt20":
      c.push(sql`${pmax} > 0 and ${pmin} < 20000`);
      break;
    case "20_50":
      c.push(sql`${pmin} <= 50000 and ${pmax} >= 20000`);
      break;
    case "50_100":
      c.push(sql`${pmin} <= 100000 and ${pmax} >= 50000`);
      break;
    case "100_300":
      c.push(sql`${pmin} <= 300000 and ${pmax} >= 100000`);
      break;
    case "300plus":
      c.push(sql`${pmax} >= 300000`);
      break;
    case "negotiable":
      c.push(eq(jobs.negotiable, true));
      break;
  }
  const order: SQL[] = [sql`(case when ${jobs.status} = 'filled' then 1 else 0 end)`];
  if (f.recommend) {
    const { slugs, locs } = f.recommend;
    const catMatch = slugs.length ? inArray(categories.slug, slugs) : sql`false`;
    const locMatch = locs.length
      ? or(...locs.map((l) => ilike(jobs.location, `%${l}%`)))
      : sql`false`;
    c.push(or(catMatch, locMatch));
    order.push(sql`(case when ${catMatch} then 2 else 0 end + case when ${locMatch} then 1 else 0 end) desc`);
  }
  if (f.sort === "closest" && f.near) {
    order.push(sql`(case when ${jobs.location} ilike ${"%" + f.near + "%"} then 0 else 1 end)`);
  } else if (f.sort === "pay") {
    order.push(
      sql`(coalesce(${jobs.payMax}, ${jobs.payMin}, 0) * (case ${jobs.payFrequency} when 'hour' then 200 when 'day' then 26 when 'week' then 4 else 1 end)) desc`,
    );
  } else if (f.sort === "urgent") {
    order.push(sql`(case when ${jobs.status} = 'urgent' then 0 else 1 end)`);
  }
  order.push(desc(jobs.createdAt));

  const limit = f.limit ?? 24;
  const offset = ((f.page ?? 1) - 1) * limit;
  const where = and(...c);
  const base = () =>
    db
      .select(jobCardSelect)
      .from(jobs)
      .innerJoin(users, eq(users.id, jobs.employerId))
      .leftJoin(employers, eq(employers.userId, jobs.employerId))
      .leftJoin(categories, eq(categories.id, jobs.categoryId));
  const rows = await base()
    .where(where)
    .orderBy(...order)
    .limit(limit + 1)
    .offset(offset);
  return { rows: rows.slice(0, limit) as JobCardData[], hasMore: rows.length > limit };
}

export async function getJob(id: number) {
  await expireJobs();
  const rows = await db
    .select({
      job: jobs,
      employerName: sql<string>`coalesce(${employers.businessName}, ${users.name})`,
      employerUser: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
        phoneVerified: users.phoneVerified,
        identityVerified: users.identityVerified,
        businessVerified: users.businessVerified,
        phone: users.phone,
        createdAt: users.createdAt,
      },
      employer: employers,
      categorySlug: categories.slug,
      categoryName: categories.name,
      applicantCount: sql<number>`(select count(*)::int from applications a where a.job_id = ${jobs.id})`,
    })
    .from(jobs)
    .innerJoin(users, eq(users.id, jobs.employerId))
    .leftJoin(employers, eq(employers.userId, jobs.employerId))
    .leftJoin(categories, eq(categories.id, jobs.categoryId))
    .where(eq(jobs.id, id))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  const photos = await db.select().from(jobPhotos).where(eq(jobPhotos.jobId, id)).orderBy(asc(jobPhotos.position));
  return { ...r, photos };
}

export async function categoryCounts() {
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      icon: categories.icon,
      active: categories.active,
      count: sql<number>`(select count(*)::int from jobs j where j.category_id = ${categories.id} and j.status in ('open','urgent') and j.moderation = 'approved')`,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.id));
  return rows;
}

export async function savedJobIds(userId: number | undefined): Promise<Set<number>> {
  if (!userId) return new Set();
  const rows = await db.select({ id: savedJobs.jobId }).from(savedJobs).where(eq(savedJobs.userId, userId));
  return new Set(rows.map((r) => r.id));
}

export async function ratingSummary(workerId: number) {
  const [agg] = await db
    .select({
      count: sql<number>`count(*)::int`,
      avg: sql<number>`coalesce(avg(${reviews.rating}), 0)::float`,
      reliability: sql<number>`coalesce(avg(${reviews.reliability}), 0)::float`,
      punctuality: sql<number>`coalesce(avg(${reviews.punctuality}), 0)::float`,
      quality: sql<number>`coalesce(avg(${reviews.quality}), 0)::float`,
      communication: sql<number>`coalesce(avg(${reviews.communication}), 0)::float`,
    })
    .from(reviews)
    .where(and(eq(reviews.workerId, workerId), eq(reviews.hidden, false)));
  const dist = await db
    .select({ rating: reviews.rating, n: sql<number>`count(*)::int` })
    .from(reviews)
    .where(and(eq(reviews.workerId, workerId), eq(reviews.hidden, false)))
    .groupBy(reviews.rating);
  const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const d of dist) breakdown[d.rating] = d.n;
  return { ...agg, breakdown };
}

export async function unreadNotificationCount(userId: number) {
  const r = await db.execute(sql`select count(*)::int as n from notifications where user_id = ${userId} and read = false`);
  return (r.rows[0] as { n: number }).n;
}

export async function unreadMessageCount(userId: number) {
  const r = await db.execute(
    sql`select count(*)::int as n from messages m join conversations c on c.id = m.conversation_id
        where m.read_at is null and m.sender_id <> ${userId} and (c.user_a = ${userId} or c.user_b = ${userId})`,
  );
  return (r.rows[0] as { n: number }).n;
}

export async function hasApplied(userId: number, jobId: number) {
  const r = await db
    .select({ id: applications.id, status: applications.status })
    .from(applications)
    .where(and(eq(applications.applicantId, userId), eq(applications.jobId, jobId)))
    .limit(1);
  return r[0] ?? null;
}
