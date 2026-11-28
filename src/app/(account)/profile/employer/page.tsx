import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employers } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import EmployerProfileForm from "@/components/EmployerProfileForm";

export const dynamic = "force-dynamic";

export default async function EmployerProfilePage() {
  const user = await requireUser("/profile/employer");
  const t = await getT();
  const [e] = await db.select().from(employers).where(eq(employers.userId, user.id)).limit(1);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="h2">🏢 {t("dash.employerProfile")}</h1>
        <Link href={`/employers/${user.id}`} className="btn btn-outline btn-sm">👁 {t("profile.viewPublic")}</Link>
      </div>
      <EmployerProfileForm
        avatarUrl={user.avatarUrl}
        initial={{
          name: user.name, businessName: e?.businessName ?? "", businessLocation: e?.businessLocation ?? "", description: e?.description ?? "",
          phone: e?.phone ?? user.phone ?? "", whatsapp: e?.whatsapp ?? "", email: e?.email ?? user.email ?? "", tiktok: e?.tiktok ?? "",
          instagram: e?.instagram ?? "", facebook: e?.facebook ?? "", linkedin: e?.linkedin ?? "", other: e?.other ?? "",
          visibility: e?.visibility ?? { phone: true, whatsapp: true, email: false, socials: true },
        }}
      />
    </div>
  );
}
