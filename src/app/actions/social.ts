"use server";
import { revalidatePath } from "next/cache";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  applications,
  blocks,
  conversations,
  jobs,
  messages,
  notifications,
  profiles,
  reports,
  reviews,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { REPORT_REASONS } from "@/lib/constants";
import type { ActionResult } from "@/lib/types";

/* ---------- notifications ---------- */
export async function markNotificationReadAction(id: number): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await db.update(notifications).set({ read: true }).where(and(eq(notifications.id, id), eq(notifications.userId, user.id)));
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await db.update(notifications).set({ read: true }).where(and(eq(notifications.userId, user.id), eq(notifications.read, false)));
}

export async function deleteNotificationAction(id: number): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await db.delete(notifications).where(and(eq(notifications.id, id), eq(notifications.userId, user.id)));
}

/* ---------- messaging ---------- */
async function isBlocked(a: number, b: number) {
  const r = await db
    .select({ id: blocks.id })
    .from(blocks)
    .where(or(and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)), and(eq(blocks.blockerId, b), eq(blocks.blockedId, a))))
    .limit(1);
  return r.length > 0;
}

async function relatedByApplication(a: number, b: number) {
  const r = await db
    .select({ id: applications.id })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(or(and(eq(applications.applicantId, a), eq(jobs.employerId, b)), and(eq(applications.applicantId, b), eq(jobs.employerId, a))))
    .limit(1);
  return r.length > 0;
}

export async function startConversationAction(otherId: number, jobId?: number): Promise<ActionResult<{ id: number }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (otherId === user.id) return { ok: false, error: "err.invalid" };
  const [other] = await db.select().from(users).where(eq(users.id, otherId)).limit(1);
  if (!other || other.status !== "active") return { ok: false, error: "err.invalid" };
  if (await isBlocked(user.id, otherId)) return { ok: false, error: "err.blocked" };

  let jobRef: number | null = null;
  let allowed = await relatedByApplication(user.id, otherId);
  if (jobId) {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
    if (job && (job.employerId === otherId || job.employerId === user.id)) {
      jobRef = job.id;
      if (job.employerId === otherId && job.allowChat) allowed = true;
      if (job.employerId === user.id) allowed = true;
    }
  }
  if (!allowed && ["employer", "both"].includes(user.mode) && ["seeker", "both"].includes(other.mode)) {
    const [p] = await db.select({ d: profiles.discoverable }).from(profiles).where(eq(profiles.userId, otherId)).limit(1);
    if (p?.d !== false) allowed = true;
  }
  if (!allowed) return { ok: false, error: "err.chatNotAllowed" };

  const [a, b] = user.id < otherId ? [user.id, otherId] : [otherId, user.id];
  const existing = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.userA, a), eq(conversations.userB, b), jobRef ? eq(conversations.jobId, jobRef) : sql`${conversations.jobId} is null`))
    .limit(1);
  if (existing.length) return { ok: true, id: existing[0].id };
  const [c] = await db.insert(conversations).values({ userA: a, userB: b, jobId: jobRef }).returning({ id: conversations.id });
  return { ok: true, id: c.id };
}

export async function sendMessageAction(
  conversationId: number,
  body: string,
): Promise<ActionResult<{ message: { id: number; senderId: number; body: string; createdAt: string } }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const text = body.trim().slice(0, 2000);
  if (!text) return { ok: false, error: "err.invalid" };
  const [c] = await db.select().from(conversations).where(eq(conversations.id, conversationId)).limit(1);
  if (!c || (c.userA !== user.id && c.userB !== user.id)) return { ok: false, error: "err.forbidden" };
  const otherId = c.userA === user.id ? c.userB : c.userA;
  if (await isBlocked(user.id, otherId)) return { ok: false, error: "err.blocked" };
  const [m] = await db.insert(messages).values({ conversationId, senderId: user.id, body: text }).returning();
  await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, conversationId));
  const link = `/messages?c=${conversationId}`;
  const pending = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.userId, otherId), eq(notifications.type, "new_message"), eq(notifications.link, link), eq(notifications.read, false)))
    .limit(1);
  if (!pending.length) await notify(otherId, "new_message", { name: user.name }, link);
  return { ok: true, message: { id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() } };
}

export async function blockUserAction(otherId: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (otherId === user.id) return { ok: false, error: "err.invalid" };
  await db.insert(blocks).values({ blockerId: user.id, blockedId: otherId }).onConflictDoNothing();
  revalidatePath("/messages");
  return { ok: true };
}

export async function unblockFromChatAction(otherId: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  await db.delete(blocks).where(and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, otherId)));
  revalidatePath("/messages");
  return { ok: true };
}

/* ---------- reports ---------- */
export async function submitReportAction(input: {
  targetType: "job" | "user" | "review" | "conversation";
  targetId: number;
  reason: string;
  details: string;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (!(REPORT_REASONS as readonly string[]).includes(input.reason)) return { ok: false, error: "err.invalid" };
  if (input.targetType === "conversation") {
    const [c] = await db.select().from(conversations).where(eq(conversations.id, input.targetId)).limit(1);
    if (!c || (c.userA !== user.id && c.userB !== user.id)) return { ok: false, error: "err.forbidden" };
  } else if (input.targetType === "job") {
    const r = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, input.targetId)).limit(1);
    if (!r.length) return { ok: false, error: "err.invalid" };
  } else if (input.targetType === "user") {
    if (input.targetId === user.id) return { ok: false, error: "err.invalid" };
    const r = await db.select({ id: users.id }).from(users).where(eq(users.id, input.targetId)).limit(1);
    if (!r.length) return { ok: false, error: "err.invalid" };
  } else {
    const r = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.id, input.targetId)).limit(1);
    if (!r.length) return { ok: false, error: "err.invalid" };
  }
  const dup = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.reporterId, user.id), eq(reports.targetType, input.targetType), eq(reports.targetId, input.targetId), eq(reports.status, "open")))
    .limit(1);
  if (!dup.length) {
    await db.insert(reports).values({
      reporterId: user.id,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      details: input.details.trim().slice(0, 1000) || null,
    });
  }
  return { ok: true };
}

export async function latestMessageId(conversationId: number) {
  const r = await db.select({ id: messages.id }).from(messages).where(eq(messages.conversationId, conversationId)).orderBy(desc(messages.id)).limit(1);
  return r[0]?.id ?? 0;
}
