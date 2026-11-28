import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applications, profiles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { savedJobIds, searchJobs } from "@/lib/queries";
import { SKILL_CATEGORY } from "@/lib/constants";
import JobCard from "@/components/JobCard";
import { Avatar, Empty } from "@/components/ui";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function SeekerDashboard() {
  const user = await requireUser("/dashboard/seeker");
  const t = await getT();
  const [prof] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  const slugs = Array.from(new Set([...(prof?.preferredCategories ?? []), ...(prof?.skills ?? []).flatMap((s) => SKILL_CATEGORY[s] ?? [])]));
  const locs = Array.from(new Set([...(prof?.preferredLocations ?? []), prof?.location?.split(",")[0].trim() ?? ""].filter(Boolean)));
  const hasPrefs = slugs.length > 0 || locs.length > 0;
  const { rows } = hasPrefs
    ? await searchJobs({ recommend: { slugs, locs }, limit: 12, hideFilled: true })
    : await searchJobs({ limit: 12, hideFilled: true });
  const saved = await savedJobIds(user.id);
  const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(applications).where(eq(applications.applicantId, user.id)));
  const complete = [prof?.location, prof?.bio, prof?.skills?.length, prof?.availability?.length, user.avatarUrl].filter(Boolean).length;
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <Avatar name={user.name} src={user.avatarUrl} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-black text-navy">{t("dash.welcome", { name: user.name.split(" ")[0] })}</h1>
          <p className="text-slate-600">{t("dash.applicationsCount", { n })}</p>
        </div>
        <div className="w-full sm:w-64">
          <div className="flex justify-between text-sm font-semibold text-navy"><span>{t("dash.profileComplete")}</span><span>{complete * 20}%</span></div>
          <div className="mt-1 h-2.5 rounded-full bg-slate-200"><div className="h-full rounded-full bg-leaf" style={{ width: `${complete * 20}%` }} /></div>
          {complete < 5 && <Link href="/profile" className="mt-2 inline-block text-sm font-bold text-leaf-dark underline">{t("dash.completeProfile")}</Link>}
        </div>
      </div>
      <section>
        <h2 className="h2">🎯 {t("dash.recommended")}</h2>
        <p className="mb-4 mt-1 text-slate-600">{hasPrefs ? t("dash.recommendedHint") : t("dash.recommendedEmpty")}</p>
        {rows.length === 0 ? (
          <Empty icon="🎯" title={t("jobs.empty")}><Link href="/jobs" className="btn btn-primary btn-sm mt-2">{t("nav.findJobs")}</Link></Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((j) => <JobCard key={j.id} job={j} saved={saved.has(j.id)} />)}
          </div>
        )}
      </section>
    </div>
  );
}
