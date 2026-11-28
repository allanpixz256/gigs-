"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, jobs, locations, reports, reviews, sessions, users, verificationRecords } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import type { ActionResult } from "@/lib/types";

async function admin() {
  const u = await getCurrentUser();
  return u && u.role === "admin" ? u : null;
}
const done = (): ActionResult => {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return { ok: true };
};
const denied = (): ActionResult => ({ ok: false, error: "err.forbidden" });

export async function adminUserAction(
  id: number,
  action: "suspend" | "restore" | "delete" | "verify_phone" | "verify_identity" | "verify_business" | "unverify_identity" | "unverify_business",
): Promise<ActionResult> {
  const me = await admin();
  if (!me) return denied();
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!u || (u.role === "admin" && action !== "restore")) return { ok: false, error: "err.invalid" };
  switch (action) {
    case "suspend":
      await db.update(users).set({ status: "suspended" }).where(eq(users.id, id));
      await db.delete(sessions).where(eq(sessions.userId, id));
      break;
    case "restore":
      await db.update(users).set({ status: "active" }).where(eq(users.id, id));
      break;
    case "delete":
      await db.delete(users).where(eq(users.id, id));
      break;
    case "verify_phone":
      await db.update(users).set({ phoneVerified: true }).where(eq(users.id, id));
      break;
    case "verify_identity":
      await db.update(users).set({ identityVerified: true }).where(eq(users.id, id));
      await notify(id, "verification", { what: "identity" }, "/settings");
      break;
    case "verify_business":
      await db.update(users).set({ businessVerified: true }).where(eq(users.id, id));
      await notify(id, "verification", { what: "business" }, "/settings");
      break;
    case "unverify_identity":
      await db.update(users).set({ identityVerified: false }).where(eq(users.id, id));
      break;
    case "unverify_business":
      await db.update(users).set({ businessVerified: false }).where(eq(users.id, id));
      break;
  }
  return done();
}

export async function adminJobAction(
  id: number,
  action: "approve" | "suspend" | "remove" | "reviewed" | "delete",
): Promise<ActionResult> {
  const me = await admin();
  if (!me) return denied();
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  if (!job) return { ok: false, error: "err.invalid" };
  if (action === "approve") await db.update(jobs).set({ moderation: "approved", adminReviewed: true }).where(eq(jobs.id, id));
  if (action === "reviewed") await db.update(jobs).set({ adminReviewed: true }).where(eq(jobs.id, id));
  if (action === "suspend") {
    await db.update(jobs).set({ moderation: "suspended", adminReviewed: true }).where(eq(jobs.id, id));
    await notify(job.employerId, "job_suspended", { job: job.title }, "/dashboard/employer/jobs");
  }
  if (action === "remove") {
    await db.update(jobs).set({ moderation: "removed", status: "closed", adminReviewed: true }).where(eq(jobs.id, id));
    await notify(job.employerId, "job_suspended", { job: job.title }, "/dashboard/employer/jobs");
  }
  if (action === "delete") await db.delete(jobs).where(eq(jobs.id, id));
  return done();
}

export async function adminReportAction(
  id: number,
  action: "dismiss" | "resolve" | "suspend_job" | "remove_job" | "suspend_user" | "hide_review",
): Promise<ActionResult> {
  const me = await admin();
  if (!me) return denied();
  const [r] = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!r) return { ok: false, error: "err.invalid" };
  if (action === "suspend_job" && r.targetType === "job") await adminJobAction(r.targetId, "suspend");
  if (action === "remove_job" && r.targetType === "job") await adminJobAction(r.targetId, "remove");
  if (action === "suspend_user" && r.targetType === "user") await adminUserAction(r.targetId, "suspend");
  if (action === "hide_review" && r.targetType === "review") await db.update(reviews).set({ hidden: true }).where(eq(reviews.id, r.targetId));
  await db.update(reports).set({ status: action === "dismiss" ? "dismissed" : "actioned" }).where(eq(reports.id, id));
  return done();
}

export async function adminVerificationAction(id: number, approve: boolean): Promise<ActionResult> {
  const me = await admin();
  if (!me) return denied();
  const [v] = await db.select().from(verificationRecords).where(eq(verificationRecords.id, id)).limit(1);
  if (!v) return { ok: false, error: "err.invalid" };
  await db.update(verificationRecords).set({ status: approve ? "approved" : "rejected" }).where(eq(verificationRecords.id, id));
  if (approve && v.type === "identity") await db.update(users).set({ identityVerified: true }).where(eq(users.id, v.userId));
  if (approve && v.type === "business") await db.update(users).set({ businessVerified: true }).where(eq(users.id, v.userId));
  if (approve) await notify(v.userId, "verification", { what: v.type }, "/settings");
  return done();
}

export async function adminCategoryAction(input: { id?: number; name?: string; icon?: string; active?: boolean }): Promise<ActionResult> {
  const me = await admin();
  if (!me) return denied();
  if (input.id) {
    const set: Partial<typeof categories.$inferInsert> = {};
    if (input.name?.trim()) set.name = input.name.trim();
    if (input.icon?.trim()) set.icon = input.icon.trim();
    if (typeof input.active === "boolean") set.active = input.active;
    await db.update(categories).set(set).where(eq(categories.id, input.id));
  } else if (input.name?.trim()) {
    const slug = input.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    await db.insert(categories).values({ name: input.name.trim(), slug, icon: input.icon?.trim() || "✨", sortOrder: 99 }).onConflictDoNothing();
  }
  return done();
}

export async function adminLocationAction(input: { id?: number; name?: string; kind?: string; active?: boolean }): Promise<ActionResult> {
  const me = await admin();
  if (!me) return denied();
  if (input.id) {
    if (typeof input.active === "boolean") await db.update(locations).set({ active: input.active }).where(eq(locations.id, input.id));
  } else if (input.name?.trim()) {
    await db.insert(locations).values({ name: input.name.trim(), kind: input.kind || "town", region: "Uganda" }).onConflictDoNothing();
  }
  return done();
}
