import Link from "next/link";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { employers, jobs, users } from "@/db/schema";
import { getT } from "@/lib/i18n/server";
import { JOB_STATUSES } from "@/lib/constants";
import { expireJobs } from "@/lib/queries";
import { fmtDate, payText } from "@/lib/format";
import { JobActions } from "@/components/AdminActions";
import { StatusBadge } from "@/components/JobCard";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function AdminJobs({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const t = await getT();
  await expireJobs();
  const q = one(sp.q), status = one(sp.status), moderation = one(sp.moderation);
  const rows = await db
    .select({ job: jobs, employer: sql<string>`coalesce(${employers.businessName}, ${users.name})`, apps: sql<number>`(select count(*)::int from applications a where a.job_id = ${jobs.id})`, reports: sql<number>`(select count(*)::int from reports r where r.target_type = 'job' and r.target_id = ${jobs.id} and r.status = 'open')` })
    .from(jobs)
    .innerJoin(users, eq(users.id, jobs.employerId))
    .leftJoin(employers, eq(employers.userId, jobs.employerId))
    .where(and(q ? or(ilike(jobs.title, `%${q}%`), ilike(jobs.location, `%${q}%`), ilike(users.name, `%${q}%`)) : undefined, status ? eq(jobs.status, status) : undefined, moderation ? eq(jobs.moderation, moderation) : undefined))
    .orderBy(desc(jobs.createdAt))
    .limit(100);
  return (
    <div>
      <h1 className="h2">💼 {t("admin.jobs")}</h1>
      <form className="card mt-3 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto_auto]">
        <input name="q" defaultValue={q} className="input" placeholder={t("admin.searchJobs")} aria-label={t("admin.searchJobs")} />
        <select name="status" defaultValue={status} className="input" aria-label="Status"><option value="">{t("acad.filter.all")}</option>{JOB_STATUSES.map((s) => <option key={s} value={s}>{t("status." + s)}</option>)}</select>
        <select name="moderation" defaultValue={moderation} className="input" aria-label="Moderation"><option value="">{t("admin.allModeration")}</option>{["approved", "flagged", "suspended", "removed"].map((s) => <option key={s} value={s}>{t("mine.moderation." + s)}</option>)}</select>
        <button className="btn btn-primary">🔍</button>
      </form>
      {rows.length === 0 ? <div className="mt-4"><Empty title={t("admin.none")} /></div> : (
        <ul className="mt-4 space-y-3">
          {rows.map(({ job, employer, apps, reports }) => (
            <li key={job.id} className="card space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Link href={`/jobs/${job.id}`} className="font-extrabold text-navy hover:underline">{job.title}</Link>
                  <p className="text-sm text-slate-600">{employer} · 📍 {job.location} · {payText(job, t)} · {fmtDate(job.createdAt)} · 👥 {apps}</p>
                </div>
                <StatusBadge status={job.status} />
                <span className={`badge ${job.moderation === "approved" ? "bg-leaf-soft text-leaf-dark" : "bg-red-50 text-red-700"}`}>{t("mine.moderation." + job.moderation)}</span>
                {job.adminReviewed && <span className="badge bg-blue-50 text-blue-800">👁 {t("admin.reviewed")}</span>}
                {reports > 0 && <span className="badge bg-red-100 text-red-700">🚩 {reports}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <JobActions id={job.id} moderation={job.moderation} reviewed={job.adminReviewed} />
                <Link href={`/dashboard/employer/jobs/${job.id}/edit`} className="btn btn-outline btn-sm">✏️ {t("mine.edit")}</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
