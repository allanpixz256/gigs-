import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, educationRecords, profiles, workExperience } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { getActiveCategories } from "@/lib/refdata";
import ProfileForm from "@/components/ProfileForm";
import type { ProfileInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const t = await getT();
  const [p] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  const edu = await db.select().from(educationRecords).where(eq(educationRecords.userId, user.id));
  const exp = await db.select().from(workExperience).where(eq(workExperience.userId, user.id));
  const docs = await db.select().from(documents).where(eq(documents.userId, user.id)).orderBy(asc(documents.id));
  const cats = await getActiveCategories();
  const initial: ProfileInput = {
    name: user.name,
    phone: user.phone ?? "",
    location: p?.location ?? "",
    bio: p?.bio ?? "",
    language: user.language,
    availability: p?.availability ?? [],
    skills: p?.skills ?? [],
    preferredCategories: p?.preferredCategories ?? [],
    preferredLocations: p?.preferredLocations ?? [],
    educationLevel: p?.educationLevel ?? "",
    educationVisible: p?.educationVisible ?? true,
    discoverable: p?.discoverable ?? true,
    showPhone: p?.showPhone ?? false,
    whatsapp: p?.whatsapp ?? "",
    socials: p?.socials ?? {},
    education: edu.map((e) => ({ level: e.level, institution: e.institution ?? "", qualification: e.qualification ?? "", field: e.field ?? "", yearCompleted: e.yearCompleted ? String(e.yearCompleted) : "" })),
    experiences: exp.map((e) => ({ title: e.title, employerName: e.employerName ?? "", location: e.location ?? "", period: e.period ?? "", description: e.description ?? "" })),
  };
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="h2">👤 {t("nav.profile")}</h1>
        <Link href={`/workers/${user.id}`} className="btn btn-outline btn-sm">👁 {t("profile.viewPublic")}</Link>
      </div>
      <ProfileForm initial={initial} avatarUrl={user.avatarUrl} docs={docs.map((d) => ({ id: d.id, title: d.title, kind: d.kind, fileId: d.fileId }))} categories={cats.map((c) => ({ slug: c.slug, name: c.name }))} />
    </div>
  );
}
