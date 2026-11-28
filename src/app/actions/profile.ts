"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  documents,
  educationRecords,
  employers,
  files,
  profiles,
  users,
  workExperience,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { EDU_LEVELS, SOCIAL_FIELDS } from "@/lib/constants";
import { LANG_COOKIE, isLang } from "@/lib/i18n";
import type { ActionResult, EmployerInput, ProfileInput } from "@/lib/types";

const t = (s: string | undefined | null, max = 300) => (s ?? "").trim().slice(0, max) || null;

export async function saveProfileAction(input: ProfileInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "err.nameShort" };
  let phone = user.phone;
  if (input.phone.trim()) {
    phone = normalizePhone(input.phone);
    if (!phone) return { ok: false, error: "err.phoneInvalid" };
    const clash = await db.select({ id: users.id }).from(users).where(and(eq(users.phone, phone), ne(users.id, user.id))).limit(1);
    if (clash.length) return { ok: false, error: "err.accountExists" };
  }
  const lang = isLang(input.language) ? input.language : user.language;
  await db
    .update(users)
    .set({ name, phone, language: lang, phoneVerified: phone === user.phone ? user.phoneVerified : false })
    .where(eq(users.id, user.id));
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 31536000 });

  const socials: Record<string, string> = {};
  for (const k of SOCIAL_FIELDS) if (input.socials[k]?.trim()) socials[k] = input.socials[k].trim().slice(0, 200);
  const edu = (EDU_LEVELS as readonly string[]).includes(input.educationLevel) ? input.educationLevel : null;
  const values = {
    location: t(input.location, 100),
    bio: t(input.bio, 600),
    skills: input.skills.map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 30),
    availability: input.availability.slice(0, 10),
    preferredCategories: input.preferredCategories.slice(0, 20),
    preferredLocations: input.preferredLocations.map((s) => s.trim().slice(0, 60)).filter(Boolean).slice(0, 10),
    educationLevel: edu,
    educationVisible: input.educationVisible,
    discoverable: input.discoverable,
    showPhone: input.showPhone,
    whatsapp: input.whatsapp.trim() ? normalizePhone(input.whatsapp) ?? t(input.whatsapp, 30) : null,
    socials,
    updatedAt: new Date(),
  };
  await db.insert(profiles).values({ userId: user.id, ...values }).onConflictDoUpdate({ target: profiles.userId, set: values });

  await db.delete(educationRecords).where(eq(educationRecords.userId, user.id));
  const eduRows = input.education
    .filter((e) => (EDU_LEVELS as readonly string[]).includes(e.level) && e.level !== "none")
    .slice(0, 10)
    .map((e) => ({
      userId: user.id,
      level: e.level,
      institution: t(e.institution, 150),
      qualification: t(e.qualification, 150),
      field: t(e.field, 150),
      yearCompleted: /^\d{4}$/.test(e.yearCompleted) ? Number(e.yearCompleted) : null,
    }));
  if (eduRows.length) await db.insert(educationRecords).values(eduRows);

  await db.delete(workExperience).where(eq(workExperience.userId, user.id));
  const exp = input.experiences
    .filter((e) => e.title.trim())
    .slice(0, 15)
    .map((e) => ({
      userId: user.id,
      title: e.title.trim().slice(0, 120),
      employerName: t(e.employerName, 120),
      location: t(e.location, 100),
      period: t(e.period, 60),
      description: t(e.description, 500),
    }));
  if (exp.length) await db.insert(workExperience).values(exp);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveEmployerProfileAction(input: EmployerInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (input.name.trim().length < 2) return { ok: false, error: "err.nameShort" };
  await db.update(users).set({ name: input.name.trim().slice(0, 100) }).where(eq(users.id, user.id));
  if (user.mode === "seeker") await db.update(users).set({ mode: "both" }).where(eq(users.id, user.id));
  const phone = input.phone.trim() ? normalizePhone(input.phone) : null;
  const whatsapp = input.whatsapp.trim() ? normalizePhone(input.whatsapp) : null;
  if ((input.phone.trim() && !phone) || (input.whatsapp.trim() && !whatsapp)) return { ok: false, error: "err.phoneInvalid" };
  const values = {
    businessName: t(input.businessName, 120),
    businessLocation: t(input.businessLocation, 150),
    description: t(input.description, 800),
    phone,
    whatsapp,
    email: t(input.email, 150),
    tiktok: t(input.tiktok, 200),
    instagram: t(input.instagram, 200),
    facebook: t(input.facebook, 200),
    linkedin: t(input.linkedin, 200),
    other: t(input.other, 200),
    visibility: {
      phone: !!input.visibility.phone,
      whatsapp: !!input.visibility.whatsapp,
      email: !!input.visibility.email,
      socials: !!input.visibility.socials,
    },
    updatedAt: new Date(),
  };
  await db.insert(employers).values({ userId: user.id, ...values }).onConflictDoUpdate({ target: employers.userId, set: values });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setAvatarAction(url: string | null): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  if (url) {
    const m = url.match(/^\/api\/files\/([0-9a-f-]{36})$/);
    if (!m) return { ok: false, error: "err.invalid" };
    const f = await db.select({ id: files.id }).from(files).where(and(eq(files.id, m[1]), eq(files.ownerId, user.id), eq(files.kind, "avatar"))).limit(1);
    if (!f.length) return { ok: false, error: "err.invalid" };
  }
  const old = user.avatarUrl?.match(/^\/api\/files\/([0-9a-f-]{36})$/);
  await db.update(users).set({ avatarUrl: url }).where(eq(users.id, user.id));
  if (old && old[1] !== url?.split("/").pop()) await db.delete(files).where(and(eq(files.id, old[1]), eq(files.ownerId, user.id)));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteDocumentAction(id: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "err.login" };
  const [d] = await db.select().from(documents).where(and(eq(documents.id, id), eq(documents.userId, user.id))).limit(1);
  if (!d) return { ok: false, error: "err.forbidden" };
  await db.delete(files).where(eq(files.id, d.fileId));
  revalidatePath("/profile");
  return { ok: true };
}
