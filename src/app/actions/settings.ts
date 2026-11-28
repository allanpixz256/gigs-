"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { blocks, employers, users, verificationRecords } from "@/db/schema";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { LANG_COOKIE, isLang } from "@/lib/i18n";
import type { ActionResult } from "@/lib/types";

export async function setLanguageAction(lang: string): Promise<void> {
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  const user = await getCurrentUser();
  if (user) await db.update(users).set({ language: lang }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
}

export async function setViewAction(view: "seeker" | "employer"): Promise<void> {
  (await cookies()).set("gigs_view", view, { path: "/", maxAge: 31536000 });
  revalidatePath("/", "layout");
}

export async function saveSettingsAction(input: {
  mode: string;
  language: string;
  notifyEmail: boolean;
  notifySms: boolean;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const mode = ["seeker", "employer", "both"].includes(input.mode) ? input.mode : user.mode;
  const lang = isLang(input.language) ? input.language : user.language;
  await db
    .update(users)
    .set({ mode, language: lang, notifyEmail: input.notifyEmail, notifySms: input.notifySms })
    .where(eq(users.id, user.id));
  if (mode !== "seeker") {
    await db.insert(employers).values({ userId: user.id, businessName: user.name }).onConflictDoNothing();
  }
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 31536000 });
  if (mode !== "both") (await cookies()).set("gigs_view", mode, { path: "/", maxAge: 31536000 });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function changePasswordAction(current: string, next: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (!verifyPassword(current, user.passwordHash)) return { ok: false, error: "err.badPassword" };
  if (next.length < 6) return { ok: false, error: "err.passwordShort" };
  await db.update(users).set({ passwordHash: hashPassword(next) }).where(eq(users.id, user.id));
  return { ok: true };
}

export async function requestVerificationAction(type: "identity" | "business"): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const pending = await db
    .select({ id: verificationRecords.id })
    .from(verificationRecords)
    .where(and(eq(verificationRecords.userId, user.id), eq(verificationRecords.type, type), eq(verificationRecords.status, "pending")))
    .limit(1);
  if (!pending.length) await db.insert(verificationRecords).values({ userId: user.id, type });
  revalidatePath("/settings");
  return { ok: true };
}

export async function unblockUserAction(blockedId: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  await db.delete(blocks).where(and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, blockedId)));
  revalidatePath("/settings");
  return { ok: true };
}
