"use server";
import { cookies } from "next/headers";
import { and, eq, gt, or } from "drizzle-orm";
import { db } from "@/db";
import { employers, otpCodes, profiles, users } from "@/db/schema";
import { createSession, destroySession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { LANG_COOKIE, isLang } from "@/lib/i18n";
import { notify } from "@/lib/notify";
import type { ActionResult } from "@/lib/types";

async function deviceLang() {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(c) ? c : "en";
}

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function issueOtp(userId: number, phone: string) {
  const code = genCode();
  await db.insert(otpCodes).values({ userId, phone, code, expiresAt: new Date(Date.now() + 10 * 60000) });
  // Real SMS delivery requires SMS_API_KEY (e.g. Africa's Talking). Without it, the code is returned for demo use.
  const smsConfigured = Boolean(process.env.SMS_API_KEY);
  return smsConfigured ? undefined : code;
}

export async function signupAction(input: {
  name: string;
  identifier: string;
  password: string;
  mode: string;
  location: string;
}): Promise<ActionResult<{ demoCode?: string; hasPhone: boolean }>> {
  const name = input.name.trim();
  const ident = input.identifier.trim();
  if (name.length < 2) return { ok: false, error: "err.nameShort" };
  if (input.password.length < 6) return { ok: false, error: "err.passwordShort" };
  const mode = ["seeker", "employer", "both"].includes(input.mode) ? input.mode : "seeker";
  let phone: string | null = null;
  let email: string | null = null;
  if (ident.includes("@")) {
    if (!/^\S+@\S+\.\S+$/.test(ident)) return { ok: false, error: "err.emailInvalid" };
    email = ident.toLowerCase();
  } else {
    phone = normalizePhone(ident);
    if (!phone) return { ok: false, error: "err.phoneInvalid" };
  }
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(or(phone ? eq(users.phone, phone) : undefined, email ? eq(users.email, email) : undefined))
    .limit(1);
  if (existing.length) return { ok: false, error: "err.accountExists" };

  const [u] = await db
    .insert(users)
    .values({ name, phone, email, passwordHash: hashPassword(input.password), mode, language: await deviceLang() })
    .returning();
  await db.insert(profiles).values({ userId: u.id, location: input.location.trim().slice(0, 100) || null });
  if (mode !== "seeker") await db.insert(employers).values({ userId: u.id, businessName: name });
  await createSession(u.id);
  const demoCode = phone ? await issueOtp(u.id, phone) : undefined;
  return { ok: true, demoCode, hasPhone: Boolean(phone) };
}

export async function requestOtpAction(): Promise<ActionResult<{ demoCode?: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (!user.phone) return { ok: false, error: "err.noPhone" };
  return { ok: true, demoCode: await issueOtp(user.id, user.phone) };
}

export async function verifyOtpAction(code: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const rows = await db
    .select()
    .from(otpCodes)
    .where(and(eq(otpCodes.userId, user.id), eq(otpCodes.code, code.trim()), gt(otpCodes.expiresAt, new Date())))
    .limit(1);
  if (!rows.length) return { ok: false, error: "err.otpWrong" };
  await db.update(users).set({ phoneVerified: true }).where(eq(users.id, user.id));
  await db.delete(otpCodes).where(eq(otpCodes.userId, user.id));
  await notify(user.id, "verification", { what: "phone" }, "/settings");
  return { ok: true };
}

export async function loginAction(input: {
  identifier: string;
  password: string;
  adminOnly?: boolean;
}): Promise<ActionResult<{ role: string; mode: string }>> {
  const ident = input.identifier.trim();
  const phone = normalizePhone(ident);
  const rows = await db
    .select()
    .from(users)
    .where(or(eq(users.email, ident.toLowerCase()), phone ? eq(users.phone, phone) : undefined))
    .limit(1);
  const u = rows[0];
  if (!u || !verifyPassword(input.password, u.passwordHash)) return { ok: false, error: "err.badLogin" };
  if (u.status !== "active") return { ok: false, error: "err.suspended" };
  if (input.adminOnly && u.role !== "admin") return { ok: false, error: "err.notAdmin" };
  await createSession(u.id);
  const jar = await cookies();
  const device = await deviceLang();
  if (u.language !== "en" && isLang(u.language)) {
    jar.set(LANG_COOKIE, u.language, { path: "/", maxAge: 31536000 });
  } else if (device !== "en") {
    await db.update(users).set({ language: device }).where(eq(users.id, u.id));
  }
  return { ok: true, role: u.role, mode: u.mode };
}

export async function logoutAction() {
  await destroySession();
}
